# Persona: Personal Writing Assistant

Persona is a local web app for drafting emails and cover letters in a voice that feels closer to your own. It combines writing samples, a structured personal knowledge base, and an AI provider such as Google Gemini or OpenAI.

The project is intentionally local-first: your writing samples, resume details, API keys, and generated writing profile stay on your computer inside the `data/` folder and are ignored by Git.

![Persona dashboard](docs/images/dashboard.png)

## What Persona Does

- Analyzes examples of your past writing to build a reusable style profile.
- Stores personal facts, work history, education, skills, and custom notes in a local knowledge base.
- Drafts email replies from pasted incoming messages and short instructions.
- Drafts customized cover letters from a job description and company context.
- Lets you choose between Gemini and OpenAI-compatible chat models from the Settings tab.

## Interface

Persona is organized into six tabs:

- Dashboard: setup progress and quick actions.
- Writing Profile: add writing samples and analyze your voice.
- Knowledge Base: store resume facts, work history, education, skills, and documents.
- Email Replier: paste an email and tell Persona what kind of reply you want.
- Cover Letter: paste job details and generate a tailored letter.
- Settings: choose your AI provider, API key, and model.

![Persona settings screen](docs/images/settings.png)

## Tech Stack

- Backend: Python 3 standard library HTTP server.
- Frontend: Vanilla HTML, CSS, and JavaScript.
- AI providers: Google Gemini API and OpenAI Chat Completions API.
- Storage: local JSON and text files in `data/`.

No Python package installation is required for the current version.

## Run Locally

From the project folder:

```bash
cd D:\persona-writing-assistant
python server.py
```

Then open:

```text
http://localhost:8080
```

You can also deep-link to a specific tab:

```text
http://localhost:8080/#settings
http://localhost:8080/#writing-profile
http://localhost:8080/#knowledge-base
```

## Setup Steps

1. Open the Settings tab.
2. Choose Google Gemini or OpenAI.
3. Paste the matching API key.
4. Select a model and save settings.
5. Add at least three writing samples in Writing Profile.
6. Run the style analyzer.
7. Fill out the Knowledge Base.
8. Use Email Replier or Cover Letter to draft text.

## API Providers

For Gemini:

- Get an API key from Google AI Studio.
- Use a Gemini model such as `gemini-1.5-flash`, `gemini-1.5-pro`, or another model supported by your account.

For OpenAI:

- Get an API key from the OpenAI platform.
- Use a chat model listed in the Settings tab, such as `gpt-4o-mini` or `gpt-4o`.

## Privacy Model

These files are ignored by Git and should remain local:

- `data/settings.json`: API key, selected provider, and selected model.
- `data/knowledge.json`: personal facts, resume data, and notes.
- `data/profile.json`: analyzed writing style profile.
- `data/examples/*.txt`: writing samples.

The repository includes only the app code, docs, and empty directory placeholders. Do not manually commit private files from `data/`.

## Project Structure

```text
persona-writing-assistant/
|-- public/
|   |-- index.html
|   |-- style.css
|   `-- app.js
|-- data/
|   `-- examples/
|       `-- .gitkeep
|-- docs/
|   `-- images/
|       |-- dashboard.png
|       `-- settings.png
|-- server.py
|-- notion_version.md
|-- README.md
`-- .gitignore
```

## Development Notes

Current checkpoint:

- Local web app works at `http://localhost:8080`.
- Gemini and OpenAI provider selection is available in Settings.
- The GitHub repository tracks code and documentation only.
- Private user data is excluded through `.gitignore`.

Useful next features:

- Gmail integration with explicit draft review before sending.
- Document upload and retrieval over local files.
- Better voice profile editing and calibration.
- Export options for cover letters and email drafts.
- Tests for provider dispatch and local data handling.
