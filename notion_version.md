# 📝 Persona: Personal Writing Assistant

| Property | Value |
| :--- | :--- |
| **Status** | 🟢 Active |
| **Category** | 🛠️ Personal Tool / productivity |
| **Created** | May 31, 2026 |
| **Author** | Antigravity AI |
| **Stack** | 🐍 Python / 🌐 Vanilla HTML, CSS, JS |
| **AI Engine** | ♊ Gemini 1.5/2.5 Flash |

---

> 💡 **Overview**
> Persona is a local, privacy-first assistant that builds a digital clone of your writing style and couples it with a complete knowledge base of your experiences. It enables you to draft email replies and write customized cover letters that sound like *you*, rather than generic AI output.

---

## 🚀 Quick Start Guide

### 1. Initialize the Server
Run the local backend server from your project folder:
```bash
python server.py
```
*The server will start listening at `http://localhost:8080`.*

### 2. Configure Settings
1. Navigate to the **Settings** tab.
2. Enter your **Gemini API Key** (get a free key at [Google AI Studio](https://aistudio.google.com/)).
3. Select your preferred model (e.g., `gemini-1.5-flash`).

### 3. Create your Writing Persona
1. Go to the **Writing Profile** tab.
2. Add at least 3 samples of writing you've done in the past (emails, blog posts, messages).
3. Click **Analyze Writing Style**.

### 4. Input Knowledge Base
1. Go to the **Knowledge Base** tab.
2. Fill out your work history, projects, bio, and other relevant facts.

---

## 🛠️ Main Features

<details>
<summary><b>🔍 Style Analyzer</b></summary>

The style analyzer processes your text samples to build a multi-dimensional profile covering:
- **Tone & Warmth**: How casual, professional, or friendly you are.
- **Structural Patterns**: Average sentence lengths, punctuation style (e.g., exclamation usage), and formatting habits.
- **Greetings & Sign-offs**: How you start and end your letters.
- **Signature Vocabulary**: Specific phrases or words you use frequently.
</details>

<details>
<summary><b>💼 Cover Letter Builder</b></summary>

Combines your CV data with the target job details:
- Paste in a job description and company name.
- Select specific experience areas to highlight.
- Persona scans your knowledge base, identifies matching achievements, and drafts a letter in your voice.
</details>

<details>
<summary><b>📧 Email Reply Assistant</b></summary>

Drafts context-aware email replies:
- Paste the incoming email.
- Give a brief command (e.g., *"Say I cannot make it but propose Thursday afternoon"*).
- Persona constructs the draft incorporating your custom style profile and any required schedule information.
</details>

---

## 🔒 Privacy & Data Storage

> 🛡️ **Local-First Architecture**
> All files, writing samples, resume data, and API keys are stored directly on your computer inside the `/data` directory:
> - `data/settings.json` — API configuration (ignored by Git).
> - `data/knowledge.json` — Professional CV history & bio data.
> - `data/profile.json` — Your analyzed style attributes.
> - `data/examples/` — Raw text samples uploaded by you.
