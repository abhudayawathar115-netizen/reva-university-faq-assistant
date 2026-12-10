import type { RetrievedContext } from "./types.ts";

export interface KnowledgeRecord {
  title: string;
  content: string;
  url: string;
  sourceType: "faq" | "document";
  approval_status: "pending" | "approved" | "rejected";
}

const STOP_WORDS = new Set([
  "the", "is", "are", "was", "were",
  "a", "an", "and", "or", "to", "of",
  "in", "on", "for", "what", "where",
  "when", "how", "who", "can", "do",
  "does", "i", "me", "my", "you",
  "your", "about", "please", "tell",
]);

const GENERIC_BRAND_WORDS = new Set(["reva", "university"]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(
      (word) => word.length > 1 && !STOP_WORDS.has(word),
    );
}

function calculateScore(
  question: string,
  record: KnowledgeRecord,
): number {
  const allQuestionWords = tokenize(question);
  const specificWords = allQuestionWords.filter(
    (word) => !GENERIC_BRAND_WORDS.has(word),
  );
  // Ignore generic brand terms when specific topic words are present
  // so off-topic queries mentioning "REVA University" do not match random FAQs.
  const questionWords = new Set(
    specificWords.length > 0 ? specificWords : allQuestionWords,
  );

  const recordWords = new Set(
    tokenize(`${record.title} ${record.content}`),
  );

  if (questionWords.size === 0) return 0;

  let matches = 0;

  for (const word of questionWords) {
    if (recordWords.has(word)) {
      matches++;
    }
  }

  return matches / questionWords.size;
}

export function retrieveRelevantContext(
  question: string,
  records: KnowledgeRecord[],
  limit = 5,
): RetrievedContext[] {

  if (!question.trim() || !records?.length) {
    return [];
  }

  const results = records
    // Never retrieve pending or rejected information.
    .filter(
      (record) =>
        record.approval_status === "approved" &&
        record.title.trim() !== "" &&
        record.content.trim() !== "" &&
        record.url.trim() !== "",
    )
    .map((record) => ({
      record,
      score: calculateScore(question, record),
    }))
    .filter((item) => item.score >= 0.3)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return results.map(({ record }) => ({
    title: record.title,
    content: record.content,
    url: record.url,
    sourceType: record.sourceType,
  }));
}