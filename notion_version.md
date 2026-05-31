# Persona Manual

| Property | Value |
| :--- | :--- |
| Status | Active |
| Category | Personal productivity tool |
| Created | May 31, 2026 |
| Stack | Python, HTML, CSS, JavaScript |
| AI Providers | Google Gemini, OpenAI |
| Storage | Local files in `data/` |

## Overview

Persona is a local assistant for writing email replies and cover letters in your own style. It learns from your writing samples, combines that voice profile with your personal knowledge base, and drafts text using the AI provider you configure.

The goal is not to send messages automatically. The goal is to create strong drafts that you can review, edit, and approve.

![Persona dashboard](docs/images/dashboard.png)

## Quick Start

1. Start the server:

```bash
python server.py
```

2. Open the app:

```text
http://localhost:8080
```

3. Go to Settings.
4. Choose Gemini or OpenAI.
5. Paste your API key.
6. Save the settings.
7. Add writing samples.
8. Fill out the Knowledge Base.
9. Draft emails or cover letters.

## Settings

Use Settings to choose the model provider and model.

![Persona settings](docs/images/settings.png)

Provider options:

- Google Gemini
- OpenAI

The API key is stored locally in `data/settings.json`. That file is ignored by Git.

## Writing Profile

The Writing Profile tab stores examples of your previous writing. These can be past emails, cover letters, messages, or other text that sounds like you.

After you add samples, run the analyzer. Persona creates a style profile that describes:

- Tone
- Warmth
- Formality
- Sentence rhythm
- Greeting style
- Sign-off style
- Common phrases
- Formatting habits

## Knowledge Base

The Knowledge Base stores the facts Persona should use when writing:

- Personal bio
- Work history
- Education
- Skills
- Projects
- Custom notes and documents

This helps the assistant write with accurate details instead of inventing background information.

## Email Replier

Use Email Replier when you receive an email and want a draft response.

Typical workflow:

1. Paste the incoming email.
2. Add brief instructions, such as "politely decline and suggest next week."
3. Generate a draft.
4. Review and edit before sending from your normal email client.

## Cover Letter Assistant

Use Cover Letter Assistant for job applications.

Typical workflow:

1. Paste the job description.
2. Add company or role details.
3. Generate a cover letter.
4. Review the facts and tune the final wording.

## Privacy

Persona is local-first. These private files are ignored by Git:

- `data/settings.json`
- `data/knowledge.json`
- `data/profile.json`
- `data/examples/*.txt`

Only code, docs, and placeholder files should be pushed to GitHub.

## Current Roadmap

- Add Gmail draft integration with explicit approval before sending.
- Add local document upload and search.
- Improve writing style calibration.
- Add export to text, Markdown, or PDF.
- Add tests for server API routes and provider dispatch.
