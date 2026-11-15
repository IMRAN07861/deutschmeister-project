# DeutschMeister AI Tutor — Groq free-tier setup

This stage changes the AI provider from the paid OpenAI API to Groq's OpenAI-compatible API.

## Configure
1. Open the project's `.env` file (not `.env.example`).
2. Replace its contents with:
   GROQ_API_KEY=your_groq_secret_key
   GROQ_MODEL=openai/gpt-oss-20b
3. Get a key from https://console.groq.com/keys.
4. Save `.env`, stop the dev server with Ctrl+C, and run `npm run dev` again.

Groq documents a free plan with rate-limited model usage. The `openai/gpt-oss-20b` model is listed in the free-plan rate-limit table. Limits can change and should be checked in the Groq console.
The integration uses Groq's OpenAI-compatible Responses API, which Groq currently documents as beta. If this endpoint is unavailable for your account/model, switch to Groq Chat Completions; do not add a payment method just to test.
API keys must remain server-side and must never be committed to GitHub.

This is still a development integration. Authentication, per-user rate limiting, abuse protection and production deployment controls must be added before public release.
