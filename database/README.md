# REVA University FAQ Assistant – Database

## 1. Overview

The project uses **Supabase PostgreSQL** as its database and **Supabase Authentication** for user management.

The database stores university FAQs, categories, student profiles, chat sessions, messages, feedback, and official document references.

## 2. Database Tables

| Table | Purpose |
|---|---|
| profiles | Stores student and admin profiles |
| categories | Organizes university FAQs |
| faqs | Stores university questions and answers |
| documents | Stores official university document references |
| chats | Stores student chat sessions |
| messages | Stores user questions and AI responses |
| feedback | Stores ratings and comments |

## 3. Database Relationships

- `auth.users` → `profiles` (one-to-one)
- `categories` → `faqs` (one-to-many)
- `profiles` → `chats` (one-to-many)
- `chats` → `messages` (one-to-many)
- `messages` → `feedback` (one-to-many)
- `profiles` → `feedback` (one-to-many)

## 4. FAQ Categories and Data

The database contains 13 FAQ categories:

1. General
2. Academics
3. Admissions
4. Campus Facilities
5. Examinations
6. Fees
7. Scholarships
8. Student Services
9. Programmes
10. Placements
11. International Admissions
12. Hostel
13. Academic Structure

A total of **60 REVA University FAQs** have been imported into the `faqs` table.

Current approval status at the time of documentation:

- Total FAQs: 60
- Approved FAQs: 1
- Pending FAQs: 59
- Rejected FAQs: 0

These counts may change as administrators review FAQs.

## 5. Security and Row Level Security (RLS)

Row Level Security is enabled on the database tables.

The `faqs` table has the following policies:

### Admins manage FAQs
- Applies to authenticated users.
- Allows administrators identified by `is_admin()` to manage FAQ records.

### Read approved FAQs or admin access
- Allows authenticated users to read approved FAQs.
- Administrators can also access FAQs with other approval statuses.

**Important:** Supabase service-role requests bypass RLS. Therefore, the trusted backend must explicitly filter records using `approval_status = 'approved'` before retrieving information for chatbot responses. The service-role key must never be exposed in frontend code.

## 6. AI Knowledge Approval Workflow

FAQs follow an approval workflow:

- `pending`: Waiting for administrator review.
- `approved`: Verified and eligible for chatbot retrieval.
- `rejected`: Not approved for chatbot retrieval.

Only approved FAQs and documents should be included in chatbot responses.

Pending and rejected information must not be used as chatbot knowledge.

## 7. Database Migration

Initial database migration:

`supabase/migrations/001_initial_schema.sql`

This migration creates the initial database schema, tables, relationships, and security configuration.

## 8. Technology Stack

- Supabase PostgreSQL
- Supabase Authentication
- Row Level Security (RLS)
- PostgreSQL Functions
- PostgreSQL Triggers

## 9. Database Developer Responsibilities

- Database schema creation and maintenance.
- FAQ category management.
- FAQ data import and verification.
- Row Level Security configuration.
- FAQ approval workflow.
- Database security testing.
- Backend database integration support.
