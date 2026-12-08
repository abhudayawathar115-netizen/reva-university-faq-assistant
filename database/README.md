
# REVA University FAQ Assistant – Database

## 1. Overview
The project uses Supabase PostgreSQL as its database and Supabase Authentication for user management.

## 2. Database Tables

| Table | Purpose |
|---|---|
| profiles | Stores student and admin profiles |
| categories | Organizes university FAQs |
| faqs | Stores questions and verified answers |
| documents | Stores official university document references |
| chats | Stores student chat sessions |
| messages | Stores user questions and AI responses |
| feedback | Stores ratings and comments |

## 3. Relationships
- auth.users → profiles (one-to-one)
- categories → faqs (one-to-many)
- profiles → chats (one-to-many)
- chats → messages (one-to-many)
- messages → feedback (one-to-many)
- profiles → feedback (one-to-many)

## 4. Security
Row Level Security (RLS) is enabled on all seven tables.

Students can access their own chat history and approved knowledge-base information.

Admins can manage categories, FAQs and documents.

## 5. AI Knowledge Approval
Only FAQs and documents with approval_status = 'approved' are eligible for AI retrieval.

Pending and rejected information must never be included in chatbot responses.

## 6. Migration
Initial database migration:

supabase/migrations/001_initial_schema.sql

## 7. Technology
- Supabase PostgreSQL
- Supabase Authentication
- Row Level Security (RLS)
- PostgreSQL Functions and Triggers
