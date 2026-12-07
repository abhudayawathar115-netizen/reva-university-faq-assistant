# REVA University FAQ Assistant

An AI-powered assistant that answers student questions using approved REVA University information.

## Project status
Project setup and shared contracts are being established. No university policy or FAQ content is considered verified until it is checked against an official university source.

## Agreed technology
- Frontend: React + Vite
- Styling: Tailwind CSS
- Backend and database: Supabase (PostgreSQL, Auth, Edge Functions)
- AI: Google Gemini API, called server-side
- Version control: GitHub
- Deployment: Vercel

## Team modules
1. Frontend: student experience and admin interface
2. Knowledge base: approved FAQs, documents, schema and database security
3. AI: retrieval and grounded answer generation
4. Backend/integration: Edge Functions, authentication integration, API contracts and deployment

## Development rules
- Work in this shared repository; do not create separate project repositories.
- Read `docs/architecture.md` and `docs/api-contract.md` before coding.
- Do not change shared table names or API formats without team agreement.
- Keep secrets out of source control. Never expose Gemini or Supabase service-role keys in browser code.
- Only verified university information may be used as an authoritative answer source.
- Use feature branches and pull requests; do not push directly to `main`.

## Local setup
The application scaffold will be added after the team confirms the shared contracts.