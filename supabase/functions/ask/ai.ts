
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

// Terms that indicate an actual REVA University topic.
// Generic words such as "student", "university", and "REVA"
// are deliberately excluded.
const REVA_TOPIC_TERMS = [
  "campus",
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
  "undergraduate",
  "postgraduate",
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
  "club",
  "clubs",
  "events",
  "fest",
];

// These terms indicate that the student has provided
// enough detail to avoid a generic clarification.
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
  /\beligibility\b/i,
  /\bdeadlines?\b/i,
  /\blast dates?\b/i,
  /\bschedules?\b/i,
  /\btimetables?\b/i,
  /\bfees?\b/i,
  /\brules?\b/i,
  /\bdocuments?\b/i,
  /\bhow do i apply\b/i,
  /\bhow to apply\b/i,
  /\badmission\b/i,
  /\badmissions\b/i,
];

function getGeminiApiKey(): string | undefined {
  const runtime = globalThis as typeof globalThis & {
    Deno?: {
      env?: {
        get?: (key: string) => string | undefined;
      };
    };
    process?: {
      env?: Record<string, string | undefined>;
    };
  };

  return (
    runtime.Deno?.env?.get?.("GEMINI_API_KEY") ??
    runtime.process?.env?.GEMINI_API_KEY
  );
}
function containsTerm(question: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  return new RegExp(
    `(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`,
    "i",
  ).test(question);
}

function isRevaRelatedQuestion(question: string): boolean {
  return REVA_TOPIC_TERMS.some((term) =>
    containsTerm(question, term),
  );
}

function isAmbiguousUniversityQuestion(question: string): boolean {
  const normalized = question.toLowerCase().trim();

  const hasQualifier = SPECIFIC_QUALIFIER_TERMS.some((term) =>
    containsTerm(normalized, term),
  );

  if (hasQualifier) {
    return false;
  }

  const wordCount = normalized.split(/\s+/).filter(Boolean).length;

  const matchesAmbiguousTopic = AMBIGUOUS_PATTERNS.some(
    (pattern) => pattern.test(normalized),
  );

  return matchesAmbiguousTopic && wordCount <= 10;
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

  // Never call Gemini when verified context is unavailable.
  if (approvedContexts.length === 0) {
    // Check ambiguity first so short questions like
    // "How do I apply?" can request clarification.
    if (isAmbiguousUniversityQuestion(question)) {
      return needsClarificationResponse();
    }

    // Do not treat the words "REVA", "university",
    // or "student" alone as proof of relevance.
    if (!isRevaRelatedQuestion(question)) {
      return notFoundResponse(OUT_OF_SCOPE_MESSAGE);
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


  const maxAttempts = 3;
  let response: Response | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    response = await fetch(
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

    if (response.ok) {
      break;
    }

    const errorDetails = await response.text();
    console.error("Gemini API error:", errorDetails);

    const retryableStatuses = [429, 500, 502, 503, 504];

    if (!retryableStatuses.includes(response.status) || attempt === maxAttempts) {
      throw new Error(
        `Gemini API request failed: ${response.status}`,
      );
    }

    const delay = attempt * 1500;
    console.log(`Gemini retry ${attempt}/${maxAttempts - 1} after ${delay}ms`);

    await new Promise((resolve) => setTimeout(resolve, delay));
  }

  if (!response || !response.ok) {
    throw new Error("Gemini API unavailable after retries.");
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
