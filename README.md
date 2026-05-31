# Persona: Personal Writing Clone & Assistant

Persona is a local web application designed to act as your writing clone and assistant. By uploading a few examples of your past emails or cover letters, Persona analyzes your writing style (tone, sentence structure, greetings, and vocabulary) to build a **Writing Persona**. 

Combined with a structured **Knowledge Base** (containing your work history, education, biography, and custom documents), Persona lets you draft email replies and job cover letters that sound *exactly like you*, while automatically incorporating all correct facts and figures.

---

## Key Features

1. **Style Analyzer**: Analyzes 3+ text samples to generate a multidimensional writing style profile.
2. **Dynamic Knowledge Base**: A structured interface to manage your resume, professional facts, and custom notes.
3. **Email Assistant**: Generate tailored, contextual email replies by pasting incoming messages and entering simple reply notes (e.g., *"Accept, suggest meeting next Tuesday at 3 PM"*).
4. **Cover Letter Builder**: Input a job description and company name, and the assistant will automatically pull matching skills/achievements from your knowledge base to write a custom cover letter in your voice.
5. **Local First & Privacy Friendly**: All your personal examples, resume data, and API keys are stored locally on your machine in `data/`.

---

## Tech Stack

- **Backend**: Python 3 (using standard library `http.server` for zero external dependencies).
- **Frontend**: Single-Page Application (HTML, CSS, JS) styled with a premium, responsive HSL-based dark glassmorphic design.
- **AI Engine**: Google Gemini API via lightweight HTTP calls (requires a Gemini API key).

---

## Setup & Running Locally

### 1. Pre-requisites
- **Python 3.x** installed.
- A **Gemini API Key**. You can get a free key from [Google AI Studio](https://aistudio.google.com/).

### 2. Run the Application
Start the local server by running:
```bash
python server.py
```

Open your browser and navigate to:
```
http://localhost:8080
```

### 3. Usage Steps
1. Navigate to the **Settings** tab and paste your Gemini API Key. Click **Save**.
2. Go to the **Writing Profile** tab, add 3 or more writing examples (emails you've sent, cover letters you've written), and click **Analyze Writing Style**.
3. Go to the **Knowledge Base** tab and fill out your work history, biography, and education.
4. Start drafting using the **Email Assistant** or **Cover Letter Assistant** tabs!

---

## File Structure

```
persona-writing-assistant/
├── public/
│   ├── index.html        # Front-end structure
│   ├── style.css         # UI Styling (glassmorphism theme)
│   └── app.js            # Frontend logic & API calls
├── data/                 # Data directory (created on startup)
│   ├── examples/         # Text files containing writing samples
│   ├── knowledge.json    # Structured resume data
│   ├── profile.json      # Analyzed style profile
│   └── settings.json     # User settings (API key, model configuration)
├── server.py             # Python HTTP server
├── notion_version.md     # Notion-styled documentation
└── .gitignore            # Git exclusion rules
```
