import { withSupabase } from "npm:@supabase/server@1";

import { answerFromKnowledgeRecords } from "./ai.ts";

import type { KnowledgeRecord } from "./rag.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(
  data: unknown,
  status = 200,
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function errorResponse(
  code: string,
  message: string,
  status: number,
): Response {
  return jsonResponse(
    {
      error: {
        code,
        message,
      },
    },
    status,
  );
}

function isValidUUID(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export default {
  fetch: withSupabase(
    { auth: "user" },
    async (req, ctx) => {
      try {
        if (req.method !== "POST") {
          return errorResponse(
            "METHOD_NOT_ALLOWED",
            "Only POST requests are allowed.",
            405,
          );
        }

        const userId = ctx.userClaims?.id;

        if (!userId) {
          return errorResponse(
            "UNAUTHORIZED",
            "Authentication required.",
            401,
          );
        }

        let body: unknown;

        try {
          body = await req.json();
        } catch {
          return errorResponse(
            "INVALID_REQUEST",
            "Invalid JSON request body.",
            400,
          );
        }

        if (
          typeof body !== "object" ||
          body === null ||
          !("question" in body) ||
          !("chat_id" in body)
        ) {
          return errorResponse(
            "INVALID_REQUEST",
            "Question and chat_id are required.",
            400,
          );
        }

        const requestBody = body as {
          question: unknown;
          chat_id: unknown;
        };

        if (
          typeof requestBody.question !== "string" ||
          !requestBody.question.trim()
        ) {
          return errorResponse(
            "INVALID_REQUEST",
            "Question must be a non-empty string.",
            400,
          );
        }

        const question = requestBody.question.trim();

        if (question.length > 2000) {
          return errorResponse(
            "INVALID_REQUEST",
            "Question must not exceed 2000 characters.",
            400,
          );
        }

        const chatId = requestBody.chat_id;

        if (
          chatId !== null &&
          (typeof chatId !== "string" || !isValidUUID(chatId))
        ) {
          return errorResponse(
            "INVALID_REQUEST",
            "Invalid chat_id UUID.",
            400,
          );
        }

        const supabase = ctx.supabaseAdmin;

        // Verify that the authenticated user has a profile.
        const { data: profile, error: profileError } =
          await supabase
            .from("profiles")
            .select("id")
            .eq("id", userId)
            .maybeSingle();

        if (profileError) {
          throw profileError;
        }

        if (!profile) {
          return errorResponse(
            "UNAUTHORIZED",
            "User profile was not found.",
            401,
          );
        }

        let activeChatId: string;

        // Create a new chat when chat_id is null.
        if (chatId === null) {
          const { data: newChat, error: chatError } =
            await supabase
              .from("chats")
              .insert({
                user_id: userId,
                title: question.slice(0, 80),
              })
              .select("id")
              .single();

          if (chatError) {
            throw chatError;
          }

          activeChatId = newChat.id;
        } else {
          // Verify chat ownership before accessing an existing chat.
          const { data: existingChat, error: existingError } =
            await supabase
              .from("chats")
              .select("id, user_id")
              .eq("id", chatId)
              .maybeSingle();

          if (existingError) {
            throw existingError;
          }

          if (!existingChat) {
            return errorResponse(
              "CHAT_NOT_FOUND",
              "Chat does not exist.",
              404,
            );
          }

          if (existingChat.user_id !== userId) {
            return errorResponse(
              "FORBIDDEN",
              "You cannot access this chat.",
              403,
            );
          }

          activeChatId = existingChat.id;
        }

        // Save the student's question.
        const { error: userMessageError } =
          await supabase
            .from("messages")
            .insert({
              chat_id: activeChatId,
              role: "user",
              content: question,
              sources: null,
              status: null,
            });

        if (userMessageError) {
          throw userMessageError;
        }

        // Retrieve only approved FAQs.
        const { data: faqRows, error: faqError } =
          await supabase
            .from("faqs")
            .select(
              "question, answer, source_url, approval_status",
            )
            .eq("approval_status", "approved")
            .not("source_url", "is", null);

        if (faqError) {
          throw faqError;
        }

        // Retrieve approved documents with descriptions.
        const { data: documentRows, error: documentError } =
          await supabase
            .from("documents")
            .select(
              "title, file_url, description, approval_status",
            )
            .eq("approval_status", "approved")
            .not("description", "is", null);

        if (documentError) {
          throw documentError;
        }

        // Convert database records into the RAG format.
        const knowledgeRecords: KnowledgeRecord[] = [
          ...(faqRows ?? []).map((faq) => ({
            title: faq.question,
            content: faq.answer,
            url: faq.source_url ?? "",
            sourceType: "faq" as const,
            approval_status: faq.approval_status as
              | "pending"
              | "approved"
              | "rejected",
          })),

          ...(documentRows ?? []).map((document) => ({
            title: document.title,
            content: document.description ?? "",
            url: document.file_url,
            sourceType: "document" as const,
            approval_status: document.approval_status as
              | "pending"
              | "approved"
              | "rejected",
          })),
        ];

        // Retrieve relevant context and generate the AI answer.
        const aiResponse = await answerFromKnowledgeRecords(
          question,
          knowledgeRecords,
        );

        // Save the assistant response and its citations.
        const { error: assistantMessageError } =
          await supabase
            .from("messages")
            .insert({
              chat_id: activeChatId,
              role: "assistant",
              content: aiResponse.answer,
              sources: aiResponse.sources,
              status: aiResponse.status,
            });

        if (assistantMessageError) {
          throw assistantMessageError;
        }

               return jsonResponse({
          chat_id: activeChatId,
          answer: aiResponse.answer,
          sources: aiResponse.sources,
          status: aiResponse.status,
        }); 
      } catch (error) {
        console.error("Ask function error:", error);

        return errorResponse(
          "INTERNAL_ERROR",
          "Unable to process your question right now. Please try again.",
          500,
        );
      }
    },
  ),
};