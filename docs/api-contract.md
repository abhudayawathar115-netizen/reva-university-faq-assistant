# API Contract Specification

This document is the **single source of truth** for the backend API and shared frontend service interface of the **REVA University FAQ Assistant**.

> **Team Contract Rule:** All four team members (Frontend, Knowledge Base, AI, and Backend/Integration) **must follow this contract strictly**. No member may independently rename tables, columns, endpoints, service functions, status strings, or JSON request/response properties without team-wide agreement and simultaneous updates to `docs/database-schema.md` and `docs/api-contract.md`.

---

## 1. Technology Context

- **Frontend:** React + Vite (deployed on Vercel)
- **Backend / API:** Supabase Edge Functions + Supabase PostgreSQL + Supabase Authentication
- **AI Model:** Google Gemini API (called **strictly server-side** inside Supabase Edge Functions)

---

## 2. Chatbot Endpoint

### `POST /functions/v1/ask`

Accepts a student's question and optional `chat_id`, retrieves **only approved** university information (`faqs` and `documents` with `approval_status = 'approved'`), generates a grounded response using the Google Gemini API on the server, persists the conversation turn to `chats` and `messages`, and returns a structured response.

#### Request Headers

```http
Content-Type: application/json
Authorization: Bearer <supabase_access_token>
apikey: <supabase_anon_key>
```

#### Request Body

```json
{
  "question": "string",
  "chat_id": "string or null"
}
```

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `question` | `string` | Yes | The student's question (trimmed, non-empty string). |
| `chat_id` | `string \| null` | Yes | Existing `chats.id` UUID owned by the authenticated user, or `null` to create a new chat thread. |

#### Response Body (`200 OK`)

```json
{
  "answer": "string",
  "sources": [
    {
      "title": "string",
      "url": "string"
    }
  ],
  "status": "supported | not_found | needs_clarification"
}
```

| Field | Type | Description |
| :--- | :--- | :--- |
| `answer` | `string` | Assistant reply rendered to the student and stored in `messages.content`. |
| `sources` | `Array<{ title: string, url: string }>` | Verified citations from approved `faqs` or `documents`, also stored in `messages.sources`. Empty array `[]` when `status` is `not_found` or `needs_clarification`. |
| `status` | `string` | Grounding outcome: `supported`, `not_found`, or `needs_clarification`. Also stored in `messages.status`. |

---

## 3. Response `status` Definitions

| Status | Meaning | Expected Behavior |
| :--- | :--- | :--- |
| `supported` | The answer is based on verified university information found in approved `faqs` and/or approved `documents`. | `answer` provides the grounded response; `sources` contains one or more `{ "title", "url" }` citations pointing to the approved records used. |
| `not_found` | No reliable approved information was found in the database to answer the question. | `answer` clearly states that verified university information is not available and advises checking official REVA University channels. `sources` is `[]`. Gemini must **never** guess or fill gaps. |
| `needs_clarification` | The student's question is too vague, ambiguous, or missing required context (e.g., program, school, semester, or hosteller vs. day scholar). | `answer` asks a concise clarifying question so the student can narrow down their request. `sources` is `[]`. |

---

## 4. Request & Response Examples

> **Note:** All sample questions, answers, titles, and URLs below are **illustrative format examples only**, not verified REVA University policies.

### Example 1: `supported`

**Request**
```json
{
  "question": "Where can I check the academic calendar for this semester?",
  "chat_id": null
}
```

**Response (`200 OK`)**
```json
{
  "answer": "You can view the official semester schedule and key academic dates in the approved Academic Calendar document linked below.",
  "sources": [
    {
      "title": "REVA University Academic Calendar (Approved)",
      "url": "https://www.reva.edu.in/example-academic-calendar"
    }
  ],
  "status": "supported"
}
```

### Example 2: `not_found`

**Request**
```json
{
  "question": "What will the exact hostel fee be for the 2028-2029 academic year?",
  "chat_id": "a3f1c2d4-5678-4abc-9def-1234567890ab"
}
```

**Response (`200 OK`)**
```json
{
  "answer": "I could not find verified university information on that topic in our approved knowledge base. Please check the official REVA University website or contact the university administration office directly.",
  "sources": [],
  "status": "not_found"
}
```

### Example 3: `needs_clarification`

**Request**
```json
{
  "question": "What are the eligibility rules?",
  "chat_id": "a3f1c2d4-5678-4abc-9def-1234567890ab"
}
```

**Response (`200 OK`)**
```json
{
  "answer": "Could you clarify which program or process you are asking about (for example, undergraduate admissions, postgraduate admissions, scholarships, or semester examinations)?",
  "sources": [],
  "status": "needs_clarification"
}
```

---

## 5. Shared Frontend Service Functions

All frontend components must call these shared service functions rather than duplicating raw `fetch` or Supabase queries in UI components. Function names and parameter contracts are fixed:

### 5.1 `askQuestion(question, chatId)`
- **Purpose:** Sends a student question to `POST /functions/v1/ask`.
- **Parameters:**
  - `question` (`string`): Non-empty student question.
  - `chatId` (`string | null`): Existing `chats.id` UUID, or `null` to start a new chat.
- **Auth:** Requires an active Supabase user session (passes the user's JWT in `Authorization: Bearer <token>`).
- **Returns:** Resolves to `{ answer, sources, status }` matching the `/functions/v1/ask` response contract.

### 5.2 `getChatHistory()`
- **Purpose:** Fetches the authenticated user's chat threads and associated messages for display in the student chat UI.
- **Parameters:** None (uses the authenticated user from Supabase Auth; RLS restricts `chats` and `messages` to `chats.user_id = auth.uid()`).
- **Database Mapping:** Reads from `chats` (ordered by `updated_at DESC`) and `messages` (`id`, `chat_id`, `role`, `content`, `sources`, `status`, `created_at` ordered by `created_at ASC`).
- **Returns:** Resolves to the list of the user's chats with their messages.

### 5.3 `submitFeedback(messageId, rating)`
- **Purpose:** Submits a student rating for an assistant message.
- **Parameters:**
  - `messageId` (`string`): Target `messages.id` UUID.
  - `rating` (`number`): Integer from `1` to `5` (enforced by `feedback.rating CHECK (rating BETWEEN 1 AND 5)`).
  - *(Optional extension compatible with schema)*: `comment` (`string | null`, nullable in `feedback.comment`) may be accepted as an optional third parameter if UI supports written comments, while preserving `(messageId, rating)` as the primary signature.
- **Database Mapping:** Inserts/upserts into `feedback` (`message_id`, `user_id`, `rating`, `comment`).
- **Auth:** Requires an authenticated user; RLS verifies `user_id = auth.uid()` and that `message_id` belongs to a chat owned by that user.

### 5.4 `getFAQs(categoryId)`
- **Purpose:** Retrieves approved FAQs for browsing or category filtering in the frontend.
- **Parameters:**
  - `categoryId` (`string | null | undefined`): A `categories.id` UUID to filter by category, or `null`/`undefined` to fetch all approved FAQs.
- **Database Mapping:** Queries `faqs` (`id`, `question`, `answer`, `category_id`, `source_url`, `approval_status`, `created_at`, `updated_at`) with `approval_status = 'approved'` (enforced by both query filter and RLS).
- **Returns:** Resolves to an array of approved FAQ records.

---

## 6. Authentication & Authorization Expectations

1. **Authenticated Requests:**
   - `POST /functions/v1/ask`, `getChatHistory()`, and `submitFeedback(messageId, rating)` require a valid Supabase Auth session (`Authorization: Bearer <access_token>`).
   - The `ask` Edge Function must verify the JWT via Supabase Auth and derive `user_id` (`profiles.id`) on the server—never trust a `user_id` sent in the request body.
   - If `chat_id` is provided, the Edge Function must verify that the chat exists and belongs to the authenticated `user_id` before reading or writing messages.
2. **Backend/Database Enforcement for Admin Actions:**
   - Admin privileges (creating, editing, approving, or rejecting `faqs`, `documents`, and `categories`) must be enforced via PostgreSQL RLS policies and/or server-side role verification (`profiles.role = 'admin'`), **never** by UI visibility alone.
3. **Key Management:**
   - **Keep Gemini API keys (`GEMINI_API_KEY`) strictly on the server side** (Supabase Edge Function secrets).
   - **Never expose `SUPABASE_SERVICE_ROLE_KEY` in frontend code** (`src/` or `VITE_*` variables). Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` may exist in frontend configuration.

---

## 7. Error Handling

### 7.1 Standard Error Payload

When `POST /functions/v1/ask` fails, it must return an appropriate HTTP status code and a structured JSON error body:

```json
{
  "error": {
    "code": "string",
    "message": "string"
  }
}
```

### 7.2 Expected HTTP Status Codes

| Status Code | Error Code Example | When It Occurs |
| :--- | :--- | :--- |
| `400 Bad Request` | `INVALID_REQUEST` | Missing/empty `question`, invalid JSON body, or malformed `chat_id` UUID. |
| `401 Unauthorized` | `UNAUTHORIZED` | Missing, expired, or invalid Supabase Auth bearer token. |
| `403 Forbidden` | `FORBIDDEN` | Authenticated user attempts to access a `chat_id` they do not own or perform an admin-only action. |
| `404 Not Found` | `CHAT_NOT_FOUND` | Supplied `chat_id` does not exist. |
| `405 Method Not Allowed` | `METHOD_NOT_ALLOWED` | HTTP method other than `POST` (or `OPTIONS` for CORS preflight). |
| `429 Too Many Requests` | `RATE_LIMITED` | Request rate limit or upstream AI quota exceeded. |
| `500 Internal Server Error` | `INTERNAL_ERROR` | Unexpected server, database persistence, or upstream Gemini failure. |

### 7.3 Frontend Service Error Expectations

- All four frontend service functions (`askQuestion`, `getChatHistory`, `submitFeedback`, `getFAQs`) must throw descriptive errors (or return a consistent rejected promise) when network, auth, RLS, or validation errors occur so the UI can display clear user-facing feedback without crashing.

---

## 8. Source Citation & AI Grounding Rules

1. **Approved Sources Only:**
   - The retrieval pipeline inside `POST /functions/v1/ask` may **only** query `faqs` and `documents` where `approval_status = 'approved'`.
   - `pending` and `rejected` records must never be sent to Gemini or cited in `sources`.
2. **Strict Non-Hallucination Rule:**
   - Google Gemini **must not invent** university policies, admission dates, fee amounts, exam schedules, rules, URLs, or contact information.
   - If the approved context does not contain enough information to answer confidently, the Edge Function must return `status: "not_found"` (or `status: "needs_clarification"` if the question is ambiguous) with `sources: []`.
3. **Citation Mapping:**
   - Every response with `status: "supported"` must include at least one source object `{ "title": "string", "url": "string" }` in `sources`:
     - From `faqs`: `title` maps to the FAQ topic/question (`faqs.question`), and `url` maps to `faqs.source_url` (when `faqs.source_url` is `null`, either pair with the corresponding approved document URL or only cite records that have a valid URL so `url` is always a string).
     - From `documents`: `title` maps to `documents.title`, and `url` maps to `documents.file_url`.
   - The returned `sources` array must be saved verbatim in `messages.sources` (`JSONB`) so historical chats preserve exact citations.
