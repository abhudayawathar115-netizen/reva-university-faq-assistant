# Database Schema Specification

This document is the **single source of truth** for the Supabase PostgreSQL database schema of the **REVA University FAQ Assistant**. All four team modules (Frontend, Knowledge Base, AI, and Backend/Integration) must follow the exact table names, column names, data types, and security rules defined here.

---

## 1. Technology Context

- **Frontend:** React + Vite (hosted on Vercel)
- **Database & Auth:** Supabase PostgreSQL + Supabase Authentication
- **Backend / AI Orchestration:** Supabase Edge Functions calling the Google Gemini API server-side
- **Version Control:** GitHub

---

## 2. Entity Relationships

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 (id)"
    PROFILES ||--o{ CHATS : "1:N (user_id)"
    PROFILES ||--o{ FEEDBACK : "1:N (user_id)"
    CATEGORIES ||--o{ FAQS : "1:N (category_id)"
    CHATS ||--o{ MESSAGES : "1:N (chat_id)"
    MESSAGES ||--o{ FEEDBACK : "1:N (message_id)"
    DOCUMENTS }o..o{ MESSAGES : "cited in sources JSONB"
    FAQS }o..o{ MESSAGES : "cited in sources JSONB"
```

### Relationship Summary

- `auth.users (id)` → `profiles (id)`: **One-to-one**. Every authenticated Supabase user has a corresponding profile row storing their display name and role (`student` or `admin`).
- `categories (id)` → `faqs (category_id)`: **One-to-many**. Each FAQ belongs to a single category.
- `profiles (id)` → `chats (user_id)`: **One-to-many**. Each chat session belongs to one user profile.
- `chats (id)` → `messages (chat_id)`: **One-to-many**. Each chat contains an ordered sequence of `user` and `assistant` messages.
- `messages (id)` → `feedback (message_id)`: **One-to-many**. Users can rate assistant responses in `feedback`.
- `profiles (id)` → `feedback (user_id)`: **One-to-many**. Each feedback entry tracks the user who submitted it.
- `documents`: Independent knowledge base table for approved university PDFs/files referenced by the AI retrieval layer and cited in `messages.sources` and `/functions/v1/ask` responses.

---

## 3. Tables Specification

### 3.1 `profiles`

Stores application-level user metadata and authorization roles linked to Supabase Auth.

| Column | Type | Constraints / Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `REFERENCES auth.users(id) ON DELETE CASCADE` | Matches the Supabase Auth user ID |
| `full_name` | `TEXT` | `NOT NULL DEFAULT ''` | User's display name |
| `role` | `TEXT` | `NOT NULL DEFAULT 'student'`, `CHECK (role IN ('student', 'admin'))` | Authorization role (`student` or `admin`) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Profile creation timestamp |

---

### 3.2 `categories`

Groups FAQs into logical university topics (e.g., Admissions, Examinations, Hostels, Scholarships).

| Column | Type | Constraints / Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique category identifier |
| `name` | `TEXT` | `NOT NULL UNIQUE` | Category name |
| `description` | `TEXT` | `NOT NULL DEFAULT ''` | Short summary of the category |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Record creation timestamp |

---

### 3.3 `faqs`

Stores structured question-and-answer entries managed by admins. Only rows with `approval_status = 'approved'` are visible to students and used by the AI chatbot.

| Column | Type | Constraints / Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique FAQ identifier |
| `question` | `TEXT` | `NOT NULL` | Student-facing question |
| `answer` | `TEXT` | `NOT NULL` | Verified answer text |
| `category_id` | `UUID` | `NOT NULL REFERENCES categories(id) ON DELETE RESTRICT` | Parent category |
| `source_url` | `TEXT` | `NULL` | Official REVA University reference URL, if available |
| `approval_status` | `TEXT` | `NOT NULL DEFAULT 'pending'`, `CHECK (approval_status IN ('pending', 'approved', 'rejected'))` | Content approval state |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Record creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Last modification timestamp |

---

### 3.4 `documents`

Tracks official university documents (circulars, handbooks, fee schedules, academic calendars) used as approved reference material. Only rows with `approval_status = 'approved'` may be used by the AI chatbot.

| Column | Type | Constraints / Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique document identifier |
| `title` | `TEXT` | `NOT NULL` | Human-readable document title (used in source citations) |
| `file_url` | `TEXT` | `NOT NULL` | URL to the stored or official document |
| `description` | `TEXT` | `NULL` | Optional summary or scope of the document |
| `approval_status` | `TEXT` | `NOT NULL DEFAULT 'pending'`, `CHECK (approval_status IN ('pending', 'approved', 'rejected'))` | Content approval state |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Record creation timestamp |

---

### 3.5 `chats`

Represents a conversation thread belonging to a single user.

| Column | Type | Constraints / Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique chat session identifier |
| `user_id` | `UUID` | `NOT NULL REFERENCES profiles(id) ON DELETE CASCADE` | Owner of the chat |
| `title` | `TEXT` | `NOT NULL` | Short title for chat history display |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Chat creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Timestamp of latest activity |

---

### 3.6 `messages`

Stores individual turns inside a chat thread (`user` questions and `assistant` replies).

| Column | Type | Constraints / Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique message identifier |
| `chat_id` | `UUID` | `NOT NULL REFERENCES chats(id) ON DELETE CASCADE` | Parent chat thread |
| `role` | `TEXT` | `NOT NULL`, `CHECK (role IN ('user', 'assistant'))` | Message author (`user` or `assistant`) |
| `content` | `TEXT` | `NOT NULL` | Question text or assistant response text |
| `sources` | `JSONB` | `NULL` | Array of cited sources `[{"title": "string", "url": "string"}]` matching `docs/api-contract.md` |
| `status` | `TEXT` | `CHECK (status IN ('supported', 'not_found', 'needs_clarification'))` | Grounding status (`supported`, `not_found`, or `needs_clarification`; required for `assistant` messages) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Message creation timestamp |

> **Note on `messages.status` and `messages.sources`:**
> - For `assistant` messages, `status` must always be one of `supported`, `not_found`, or `needs_clarification`, matching the `status` field returned by `POST /functions/v1/ask`.
> - When `sources` is present, it must use the exact JSON shape defined in `docs/api-contract.md`: an array of `{ "title": "string", "url": "string" }` objects.

---

### 3.7 `feedback`

Captures student ratings and optional comments on assistant messages.

| Column | Type | Constraints / Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique feedback identifier |
| `message_id` | `UUID` | `NOT NULL REFERENCES messages(id) ON DELETE CASCADE` | Target message being rated |
| `user_id` | `UUID` | `NOT NULL REFERENCES profiles(id) ON DELETE CASCADE` | User submitting the feedback |
| `rating` | `INTEGER` | `NOT NULL`, `CHECK (rating BETWEEN 1 AND 5)` | Numeric rating from `1` to `5` |
| `comment` | `TEXT` | `NULL` | Optional written feedback |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Feedback submission timestamp |

---

## 4. Reference SQL & Suggested Indexes

### 4.1 Timestamp Defaults and `updated_at` Maintenance

- Every table defines `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- Tables with `updated_at` (`faqs` and `chats`) default to `now()` on insert and should use a PostgreSQL `BEFORE UPDATE` trigger function to automatically set `NEW.updated_at = now()` on every update.

### 4.2 Suggested Indexes

Create indexes for all foreign keys and common query paths:

```sql
-- Knowledge base lookups and approval filtering
CREATE INDEX idx_faqs_category_id ON faqs (category_id);
CREATE INDEX idx_faqs_approval_status ON faqs (approval_status);
CREATE INDEX idx_faqs_approved_category ON faqs (category_id) WHERE approval_status = 'approved';

CREATE INDEX idx_documents_approval_status ON documents (approval_status);

-- Chat history and message retrieval
CREATE INDEX idx_chats_user_id_updated_at ON chats (user_id, updated_at DESC);
CREATE INDEX idx_messages_chat_id_created_at ON messages (chat_id, created_at ASC);

-- Feedback lookup and duplicate prevention per user/message
CREATE INDEX idx_feedback_message_id ON feedback (message_id);
CREATE INDEX idx_feedback_user_id ON feedback (user_id);
CREATE UNIQUE INDEX idx_feedback_unique_user_message ON feedback (message_id, user_id);
```

---

## 5. Row Level Security (RLS) & Authorization Rules

**RLS must be enabled on all seven tables (`profiles`, `categories`, `faqs`, `documents`, `chats`, `messages`, `feedback`).**

### 5.1 Table-by-Table RLS Policies

| Table | Student Access (`role = 'student'`) | Admin Access (`role = 'admin'`) |
| :--- | :--- | :--- |
| `profiles` | `SELECT` and `UPDATE` own row only (`id = auth.uid()`). Must **not** be allowed to change their own `role`. | `SELECT` profiles as needed for administration. Role changes only via trusted backend/SQL. |
| `categories` | `SELECT` all categories. No `INSERT`, `UPDATE`, or `DELETE`. | Full `SELECT`, `INSERT`, `UPDATE`, `DELETE`. |
| `faqs` | `SELECT` **only** rows where `approval_status = 'approved'`. Cannot create, modify, approve, reject, or delete any FAQs. | Full `SELECT` (including `pending` and `rejected`), `INSERT`, `UPDATE`, and `DELETE`, including changing `approval_status`. |
| `documents` | `SELECT` **only** rows where `approval_status = 'approved'`. Cannot create, modify, approve, reject, or delete any documents. | Full `SELECT` (including `pending` and `rejected`), `INSERT`, `UPDATE`, and `DELETE`, including changing `approval_status`. |
| `chats` | `SELECT`, `INSERT`, `UPDATE`, and `DELETE` **only** own rows (`user_id = auth.uid()`). | Access own chats (`user_id = auth.uid()`); no unrestricted reading of private student chats unless explicitly required and audited. |
| `messages` | `SELECT` and `INSERT` **only** for messages belonging to chats they own (`EXISTS (SELECT 1 FROM chats WHERE chats.id = messages.chat_id AND chats.user_id = auth.uid())`). | Same ownership check via `chats.user_id = auth.uid()` for personal chats; assistant messages are written server-side by the Edge Function. |
| `feedback` | `SELECT` and `INSERT` **only** own feedback (`user_id = auth.uid()`) for messages inside chats they own. | `SELECT` all feedback for quality review; `INSERT` own feedback. |

### 5.2 AI Knowledge Grounding Rule

- **Only approved content is eligible for AI retrieval:** Queries executed by the AI chatbot (inside `POST /functions/v1/ask`) must filter strictly on `approval_status = 'approved'` for both `faqs` and `documents`.
- `pending` and `rejected` FAQs or documents must **never** be included in prompt context or returned in `sources`.

### 5.3 Critical Security Requirements

1. **Enforce admin permissions on the backend and database, never just in the UI:**
   - Hiding admin buttons, routes, or forms in React is **not** a security control.
   - All admin operations (creating, editing, approving, or rejecting `faqs`, `documents`, and `categories`) must be enforced by PostgreSQL RLS policies (checking `EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')`) and/or server-side authorization inside Supabase Edge Functions.
   - Similarly, `profiles.role` must be protected against self-escalation in `profiles` `UPDATE` policies (`WITH CHECK` ensuring `role` cannot be changed by a non-admin user).
2. **Never expose the Supabase `service_role` key in frontend code:**
   - The React + Vite client may only use the public `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` environment variables.
   - `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` must remain strictly in server-side Supabase Edge Function secrets.
3. **Never commit secrets to GitHub:**
   - Local `.env` files are excluded via `.gitignore` and must never be pushed to version control.
