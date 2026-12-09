import { SYSTEM_PROMPT } from "./prompt.ts";
import { retrieveRelevantContext } from "./rag.ts";

import type {
  AIResponse,
  RetrievedContext,
  Source,
  ChatStatus,
} from "./types.ts";

const GEMINI_MODEL = "gemini-3.8-flash";

const NOT_FOUND_MESSAGE =
  "I could not find verified university information on that topic in our approved knowledge base. Please check the official REVA University website or contact the university administration office.";

function notFoundResponse(): AIResponse {
  return {
    answer: NOT_FOUND_MESSAGE,
    sources: [],
    status: "not_found",
  };
}

export async function generateGroundedAnswer(
  question: string,
  contexts: RetrievedContext[],
): Promise<AIResponse> {
  const approvedContexts = (contexts ?? []).filter(
    (item) =>
      item.title?.trim() &&
      item.content?.trim() &&
      item.url?.trim(),
  );

  if (approvedContexts.length === 0) {
    return notFoundResponse();
  }

  const apiKey = Deno.env.get("GEMINI_API_KEY");

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const contextText = approvedContexts
    .map(
      (item, index) => `
SOURCE ${index + 1}
Title: ${item.title}
Type: ${item.sourceType}
Content: ${item.content}
`,
    )
    .join("\n");

  const requestBody = {
    system_instruction: {
      parts: [{ text: SYSTEM_PROMPT }],
    },
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `
STUDENT QUESTION:
${question}

APPROVED UNIVERSITY CONTEXT:
${contextText}

Answer only using the approved context.
Do not invent university information.

Return:
- supported if the context answers the question.
- not_found if the context does not answer it.
- needs_clarification if the question is ambiguous.

For not_found or needs_clarification, sources must be [].
`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 800,
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          answer: { type: "STRING" },
          status: {
            type: "STRING",
            enum: [
              "supported",
              "not_found",
              "needs_clarification",
            ],
          },
        },
        required: ["answer", "status"],
      },
    },
  };

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(requestBody),
    },
  );

  if (!response.ok) {
    const errorDetails = await response.text();
    console.error("Gemini API error:", errorDetails);

    throw new Error(
      `Gemini API request failed: ${response.status}`,
    );
  }

  const result = await response.json();

  const responseText = result.candidates?.[0]?.content?.parts
    ?.map((part: { text?: string }) => part.text ?? "")
    .join("")
    .trim();

  if (!responseText) {
    throw new Error("Gemini returned an empty response.");
  }

  let parsed: {
    answer: string;
    status: ChatStatus;
  };

  try {
    parsed = JSON.parse(responseText);
  } catch {
    throw new Error("Gemini returned invalid JSON.");
  }

  if (
    typeof parsed.answer !== "string" ||
    !parsed.answer.trim() ||
    !["supported", "not_found", "needs_clarification"].includes(
      parsed.status,
    )
  ) {
    throw new Error("Gemini returned an invalid response structure.");
  }

  if (parsed.status !== "supported") {
    return {
      answer: parsed.answer,
      sources: [],
      status: parsed.status,
    };
  }

  const uniqueSources = new Map<string, Source>();

  for (const item of approvedContexts) {
    uniqueSources.set(item.url, {
      title: item.title,
      url: item.url,
    });
  }

  return {
    answer: parsed.answer,
    sources: Array.from(uniqueSources.values()),
    status: "supported",
  };
}

export async function answerFromKnowledgeRecords(
  question: string,
  records: import("./rag.ts").KnowledgeRecord[],
): Promise<AIResponse> {
  const contexts = retrieveRelevantContext(question, records);

  return await generateGroundedAnswer(question, contexts);
}