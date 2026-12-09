export type ChatStatus =
  | "supported"
  | "not_found"
  | "needs_clarification";

export interface Source {
  title: string;
  url: string;
}

export interface AIResponse {
  answer: string;
  sources: Source[];
  status: ChatStatus;
}

export interface RetrievedContext {
  title: string;
  content: string;
  url: string;
  sourceType: "faq" | "document";
}

export interface StudentQuestion {
  question: string;
  chat_id: string | null;
}