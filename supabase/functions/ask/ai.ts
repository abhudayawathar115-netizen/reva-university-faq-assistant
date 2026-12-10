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

const OUT_OF_SCOPE_MESSAGE =
  "I can only assist with questions related to REVA University, such as admissions, academics, campus facilities, fees, scholarships, and examinations. Please feel free to ask a REVA University-related question.";

const CLARIFICATION_MESSAGE =
  "Could you please clarify which REVA University program or process you are asking about (for example, undergraduate admissions, postgraduate admissions, scholarships, fees, or semester examinations)?";

const REVA_DOMAIN_TERMS = [
  "reva",
  "university",
  "campus",
  "college",
  "student",
  "students",
  "faculty",
  "dean",
  "registrar",
  "admission",
  "admissions",
  "eligibility",
  "cutoff",
  "kcet",
  "comedk",
  "pgcet",
  "btech",
  "b.tech",
  "mtech",
  "m.tech",
  "mba",
  "mca",
  "bba",
  "bca",
  "bcom",
  "b.com",
  "llb",
  "phd",
  "ug",
  "pg",
  "program",
  "programs",
  "programme",
  "programmes",
  "course",
  "courses",
  "department",
  "school",
  "fee",
  "fees",
  "tuition",
  "scholarship",
  "scholarships",
  "exam",
  "exams",
  "examination",
  "examinations",
  "backlog",
  "revaluation",
  "hall ticket",
  "admit card",
  "marks",
  "cgpa",
  "sgpa",
  "result",
  "results",
  "transcript",
  "convocation",
  "bonafide",
  "syllabus",
  "semester",
  "academic",
  "calendar",
  "timetable",
  "schedule",
  "attendance",
  "deadline",
  "deadlines",
  "hostel",
  "hostels",
  "mess",
  "library",
  "wifi",
  "wi-fi",
  "portal",
  "erp",
  "id card",
  "bus",
  "shuttle",
  "transport",
  "canteen",
  "placement",
  "placements",
  "internship",
  "internships",
  "lab",
  "labs",
  "yelahanka",
  "kattigenahalli",
];

const SPECIFIC_QUALIFIER_TERMS = [
  "btech",
  "b.tech",
  "mtech",
  "m.tech",
  "mba",
  "mca",
  "bba",
  "bca",
  "bcom",
  "b.com",
  "llb",
  "phd",
  "ug",
  "pg",
  "undergraduate",
  "postgraduate",
  "hostel",
  "library",
  "wifi",
  "wi-fi",
  "scholarship",
  "transport",
  "shuttle",
  "bus",
  "canteen",
  "placement",
  "hall ticket",
  "revaluation",
  "transcript",
  "convocation",
  "bonafide",
];

const AMBIGUOUS_PATTERNS = [
  /\beligibility\b/,
  /\bdeadlines?\b/,
  /\blast dates?\b/,
  /\bschedules?\b/,
  /\btimetables?\b/,
  /\bfees?\b/,
  /\brules?\b/,
  /\bdocuments?\b/,
  /\bhow do i apply\b/,
  /\bhow to apply\b/,
  /\badmission\b/,
  /\badmissions\b/,
];

function getGeminiApiKey(): string | undefined {
  const denoGet = (
    globalThis as {
      Deno?: { env?: { get?: (key: string) => string | undefined } };
    }
  ).Deno?.env?.get;
  if (typeof denoGet === "function") {
    return denoGet("GEMINI_API_KEY");
  }
  if (typeof process !== "undefined" && process.env) {
    return process.env.GEMINI_API_KEY;
  }
  return undefined;
}

function isRevaRelatedQuestion(question: string): boolean {
  const normalized = question.toLowerCase();
  return REVA_DOMAIN_TERMS.some((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(
      normalized,
    );
  });
}

function isAmbiguousUniversityQuestion(question: string): boolean {
  const normalized = question.toLowerCase().trim();
  const hasQualifier = SPECIFIC_QUALIFIER_TERMS.some((term) =>
    normalized.includes(term),
  );
  if (hasQualifier) {
    return false;
  }

  const wordCount = normalized.split(/\s+/).filter(Boolean).length;
  const matchesAmbiguousTopic = AMBIGUOUS_PATTERNS.some((pattern) =>
    pattern.test(normalized),
  );

  return matchesAmbiguousTopic && wordCount <= 8;
}

function notFoundResponse(answer = NOT_FOUND_MESSAGE): AIResponse {
  return {
    answer,
    sources: [],
    status: "not_found",
  };
}

function needsClarificationResponse(
  answer = CLARIFICATION_MESSAGE,
): AIResponse {
  return {
    answer,
    sources: [],
    status: "needs_clarification",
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
    if (!isRevaRelatedQuestion(question)) {
      return notFoundResponse(OUT_OF_SCOPE_MESSAGE);
    }
    if (isAmbiguousUniversityQuestion(question)) {
      return needsClarificationResponse();
    }
    return notFoundResponse(NOT_FOUND_MESSAGE);
  }

  const apiKey = getGeminiApiKey();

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
Do not invent university information or answer from general knowledge.

Return:
- supported if the context answers the question.
- not_found if the context does not answer it or if the question is unrelated to REVA University (politely explain that you only assist with REVA University-related queries).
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