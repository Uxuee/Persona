import http.server
import json
import os
import urllib.parse
import urllib.request
import time
from pathlib import Path

PORT = 8080
DATA_DIR = Path("data")
EXAMPLES_DIR = DATA_DIR / "examples"

# Ensure folders exist
DATA_DIR.mkdir(exist_ok=True)
EXAMPLES_DIR.mkdir(exist_ok=True)

def call_gemini(api_key, model, prompt):
    """
    Calls the Gemini API using urllib.request (zero-dependency).
    """
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    headers = {"Content-Type": "application/json"}
    
    body = {
        "contents": [
            {
                "parts": [
                    {"text": prompt}
                ]
            }
        ]
    }
    
    req = urllib.request.Request(url, data=json.dumps(body).encode('utf-8'), headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req) as response:
            res_data = json.loads(response.read().decode('utf-8'))
            if "candidates" in res_data and len(res_data["candidates"]) > 0:
                text = res_data["candidates"][0]["content"]["parts"][0]["text"]
                return text, None
            return None, "Empty response from Gemini API"
    except Exception as e:
        if hasattr(e, 'read'):
            try:
                err_content = e.read().decode('utf-8')
                return None, f"Gemini API Error: {err_content}"
            except:
                pass
        return None, str(e)

def call_openai(api_key, model, prompt):
    """
    Calls the OpenAI Chat Completions API using urllib.request (zero-dependency).
    """
    url = "https://api.openai.com/v1/chat/completions"
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {api_key}"
    }
    
    body = {
        "model": model,
        "messages": [
            {"role": "user", "content": prompt}
        ]
    }
    
    req = urllib.request.Request(url, data=json.dumps(body).encode('utf-8'), headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req) as response:
            res_data = json.loads(response.read().decode('utf-8'))
            if "choices" in res_data and len(res_data["choices"]) > 0:
                text = res_data["choices"][0]["message"]["content"]
                return text, None
            return None, "Empty response from OpenAI API"
    except Exception as e:
        if hasattr(e, 'read'):
            try:
                err_content = e.read().decode('utf-8')
                return None, f"OpenAI API Error: {err_content}"
            except:
                pass
        return None, str(e)

def call_llm(api_key, provider, model, prompt):
    """
    Dispatches request to either Gemini or OpenAI.
    """
    if provider == "openai":
        return call_openai(api_key, model, prompt)
    else:
        return call_gemini(api_key, model, prompt)

class PersonaHTTPHandler(http.server.BaseHTTPRequestHandler):
    def end_headers(self):
        # Disable caching for API responses
        if self.path.startswith('/api/'):
            self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        super().end_headers()

    def do_GET(self):
        parsed_url = urllib.parse.urlparse(self.path)
        path = parsed_url.path

        if path == "/":
            self.serve_file(Path("public/index.html"), "text/html; charset=utf-8")
        elif path.startswith("/api/"):
            self.handle_api_get(path, parsed_url.query)
        else:
            # Serve static files from public/
            relative_path = path.lstrip('/')
            file_path = Path("public") / relative_path
            
            # Prevent directory traversal attacks
            try:
                resolved_path = file_path.resolve()
                public_resolved = Path("public").resolve()
                if not str(resolved_path).startswith(str(public_resolved)):
                    self.send_error(403, "Access Denied")
                    return
            except Exception:
                self.send_error(404, "Not Found")
                return

            if file_path.is_file():
                content_type = self.get_content_type(file_path)
                self.serve_file(file_path, content_type)
            else:
                # Redirect fallback to root for clean client routing, or simple 404
                self.send_error(404, "Not Found")

    def do_POST(self):
        parsed_url = urllib.parse.urlparse(self.path)
        path = parsed_url.path

        if path.startswith("/api/"):
            content_length = int(self.headers.get('Content-Length', 0))
            post_data = self.rfile.read(content_length).decode('utf-8')
            try:
                data = json.loads(post_data) if post_data else {}
            except json.JSONDecodeError:
                self.send_json({"error": "Invalid JSON body"}, 400)
                return
            
            self.handle_api_post(path, data)
        else:
            self.send_error(404, "Not Found")

    def do_DELETE(self):
        parsed_url = urllib.parse.urlparse(self.path)
        path = parsed_url.path

        if path.startswith("/api/"):
            self.handle_api_delete(path, parsed_url.query)
        else:
            self.send_error(404, "Not Found")

    def handle_api_get(self, path, query):
        if path == "/api/status":
            settings_exist = (DATA_DIR / "settings.json").exists()
            profile_exist = (DATA_DIR / "profile.json").exists()
            knowledge_exist = (DATA_DIR / "knowledge.json").exists()
            examples = list(EXAMPLES_DIR.glob("*.txt"))
            self.send_json({
                "settings_configured": settings_exist,
                "profile_analyzed": profile_exist,
                "knowledge_configured": knowledge_exist,
                "examples_count": len(examples)
            })
            
        elif path == "/api/settings":
            settings_path = DATA_DIR / "settings.json"
            if settings_path.exists():
                try:
                    with open(settings_path, 'r', encoding='utf-8') as f:
                        settings = json.load(f)
                    # Mask API Key for frontend safety
                    if settings.get('apiKey'):
                        key = settings['apiKey']
                        settings['apiKey'] = ""
                        settings['apiKeyMasked'] = "•" * 12 + key[-4:] if len(key) >= 4 else "••••"
                    else:
                        settings['apiKey'] = ""
                        settings['apiKeyMasked'] = ""
                    if 'provider' not in settings:
                        settings['provider'] = 'gemini'
                    self.send_json(settings)
                except Exception as e:
                    self.send_json({"error": str(e)}, 500)
            else:
                self.send_json({"apiKey": "", "apiKeyMasked": "", "model": "gemini-1.5-flash", "provider": "gemini"})
                
        elif path == "/api/examples":
            examples = []
            for f in EXAMPLES_DIR.glob("*.txt"):
                if f.name == ".gitkeep":
                    continue
                try:
                    with open(f, 'r', encoding='utf-8') as file:
                        content = file.read()
                    examples.append({
                        "id": f.stem,
                        "filename": f.name,
                        "content": content
                    })
                except Exception:
                    pass
            self.send_json(examples)
            
        elif path == "/api/knowledge":
            k_path = DATA_DIR / "knowledge.json"
            if k_path.exists():
                try:
                    with open(k_path, 'r', encoding='utf-8') as f:
                        self.send_json(json.load(f))
                except Exception as e:
                    self.send_json({"error": str(e)}, 500)
            else:
                # Default empty structure
                self.send_json({
                    "personal": {"fullName": "", "bio": "", "location": "", "email": ""},
                    "workHistory": [],
                    "education": [],
                    "skills": [],
                    "documents": []
                })
                
        elif path == "/api/profile":
            p_path = DATA_DIR / "profile.json"
            if p_path.exists():
                try:
                    with open(p_path, 'r', encoding='utf-8') as f:
                        self.send_json(json.load(f))
                except Exception as e:
                    self.send_json({"error": str(e)}, 500)
            else:
                self.send_json({"error": "Profile not analyzed yet"}, 404)
        else:
            self.send_error(404, "API Endpoint Not Found")

    def handle_api_post(self, path, data):
        if path == "/api/settings":
            settings_path = DATA_DIR / "settings.json"
            current_settings = {}
            if settings_path.exists():
                try:
                    with open(settings_path, 'r', encoding='utf-8') as f:
                        current_settings = json.load(f)
                except Exception:
                    pass
            
            new_key = data.get('apiKey', '').strip()
            # If new_key is empty/masked, keep the current key
            if (not new_key or new_key.startswith("•")) and 'apiKey' in current_settings:
                new_key = current_settings['apiKey']
                
            current_settings['apiKey'] = new_key
            current_settings['provider'] = data.get('provider', 'gemini').strip()
            current_settings['model'] = data.get('model', 'gemini-1.5-flash').strip()
            
            try:
                with open(settings_path, 'w', encoding='utf-8') as f:
                    json.dump(current_settings, f, indent=2, ensure_ascii=False)
                self.send_json({"success": True})
            except Exception as e:
                self.send_json({"error": str(e)}, 500)
                
        elif path == "/api/examples":
            content = data.get('content', '').strip()
            example_id = data.get('id', '').strip()
            
            if not content:
                self.send_json({"error": "Content cannot be empty"}, 400)
                return
                
            if not example_id:
                example_id = f"sample_{int(time.time())}"
                
            file_path = EXAMPLES_DIR / f"{example_id}.txt"
            try:
                with open(file_path, 'w', encoding='utf-8') as f:
                    f.write(content)
                self.send_json({"success": True, "id": example_id})
            except Exception as e:
                self.send_json({"error": str(e)}, 500)
                
        elif path == "/api/knowledge":
            k_path = DATA_DIR / "knowledge.json"
            try:
                with open(k_path, 'w', encoding='utf-8') as f:
                    json.dump(data, f, indent=2, ensure_ascii=False)
                self.send_json({"success": True})
            except Exception as e:
                self.send_json({"error": str(e)}, 500)
                
        elif path == "/api/profile":
            p_path = DATA_DIR / "profile.json"
            try:
                with open(p_path, 'w', encoding='utf-8') as f:
                    json.dump(data, f, indent=2, ensure_ascii=False)
                self.send_json({"success": True})
            except Exception as e:
                self.send_json({"error": str(e)}, 500)
                
        elif path == "/api/analyze-style":
            # 1. Load API Key
            settings_path = DATA_DIR / "settings.json"
            if not settings_path.exists():
                self.send_json({"error": "API Settings not configured. Go to Settings first."}, 400)
                return
                
            try:
                with open(settings_path, 'r', encoding='utf-8') as f:
                    settings = json.load(f)
            except Exception as e:
                self.send_json({"error": f"Failed to read settings: {str(e)}"}, 500)
                return
                
            api_key = settings.get('apiKey', '').strip()
            provider = settings.get('provider', 'gemini').strip()
            model = settings.get('model', 'gemini-1.5-flash').strip()
            if not api_key:
                self.send_json({"error": "API Key is missing. Configure it in Settings tab."}, 400)
                return
                
            # 2. Gather Examples
            examples_text = ""
            count = 0
            for f in EXAMPLES_DIR.glob("*.txt"):
                if f.name == ".gitkeep":
                    continue
                try:
                    with open(f, 'r', encoding='utf-8') as file:
                        examples_text += f"\n--- WRITING SAMPLE #{count+1} ---\n{file.read().strip()}\n"
                        count += 1
                except Exception:
                    pass
                    
            if count == 0:
                self.send_json({"error": "Please add at least one writing sample in the Writing Profile tab."}, 400)
                return
                
            # 3. Request Style Analysis
            prompt = f"""
You are an expert linguist and communication coach. Analyze the following writing samples from the user to construct their writing style profile.

WRITING SAMPLES:
{examples_text}

Extract their style details and output EXACTLY a JSON object with this schema:
{{
  "toneAndWarmth": "Provide a description of their tone (e.g. professional but casual, formal, direct, warm, usage of emoji etc.)",
  "greetings": ["list common greetings they use in emails, e.g. 'Hey', 'Hi [Name]', 'Dear [Name]'"],
  "signoffs": ["list common sign-offs they use, e.g. 'Thanks', 'Best', 'Sincerely'"],
  "signaturePhrases": ["list typical words, transitions, or phrases they use. E.g. 'Let me know if', 'Does that work?', 'Sounds good'"],
  "punctuationStyle": "Describe punctuation habits (e.g. lots of exclamation marks, standard periods, parentheses, ellipsis)",
  "formattingHabits": "Describe layout style (e.g. short 1-2 sentence paragraphs, list-based details, double-newlines)",
  "overallSummary": "A unified direct instruction to another LLM explaining how to copy the user's voice (e.g. 'Write briefly and politely. End with...')"
}}

Do not wrap the output in markdown block like ```json. Output raw JSON only.
"""
            res, err = call_llm(api_key, provider, model, prompt)
            if err:
                self.send_json({"error": err}, 500)
                return
                
            try:
                # Clean markdown blocks if LLM outputs them anyway
                clean_res = res.strip()
                if clean_res.startswith("```json"):
                    clean_res = clean_res[7:]
                if clean_res.endswith("```"):
                    clean_res = clean_res[:-3]
                clean_res = clean_res.strip()
                
                profile = json.loads(clean_res)
                
                # Save analyzed profile
                p_path = DATA_DIR / "profile.json"
                with open(p_path, 'w', encoding='utf-8') as f:
                    json.dump(profile, f, indent=2, ensure_ascii=False)
                    
                self.send_json(profile)
            except Exception as e:
                self.send_json({"error": f"Failed to parse style response. Raw response: {res}. Exception: {str(e)}"}, 500)
                
        elif path == "/api/generate-email":
            # Load config
            settings_path = DATA_DIR / "settings.json"
            if not settings_path.exists():
                self.send_json({"error": "API Key is missing. Configure it in Settings tab."}, 400)
                return
            with open(settings_path, 'r', encoding='utf-8') as f:
                settings = json.load(f)
            api_key = settings.get('apiKey', '').strip()
            provider = settings.get('provider', 'gemini').strip()
            model = settings.get('model', 'gemini-1.5-flash').strip()
            
            p_path = DATA_DIR / "profile.json"
            profile = {}
            if p_path.exists():
                with open(p_path, 'r', encoding='utf-8') as f:
                    profile = json.load(f)
                    
            k_path = DATA_DIR / "knowledge.json"
            knowledge = {}
            if k_path.exists():
                with open(k_path, 'r', encoding='utf-8') as f:
                    knowledge = json.load(f)
            
            personal = knowledge.get('personal', {})
            
            incoming_email = data.get('incomingEmail', '').strip()
            instructions = data.get('instructions', '').strip()
            tone_override = data.get('toneOverride', 'Default (My Voice)').strip()
            
            # Format prompt
            prompt = f"""
You are writing a reply to an email as the user. Write in the user's exact writing voice and style.

USER INFORMATION:
- Name: {personal.get('fullName', 'User')}
- Location/Context: {personal.get('location', '')}
- Brief Bio: {personal.get('bio', '')}

USER'S WRITING PROFILE:
- Tone: {profile.get('toneAndWarmth', 'Casual but professional')}
- Greetings: {", ".join(profile.get('greetings', ['Hi']))}
- Signoffs: {", ".join(profile.get('signoffs', ['Best']))}
- Punctuation habits: {profile.get('punctuationStyle', '')}
- Formatting habits: {profile.get('formattingHabits', '')}
- Signature Phrases: {", ".join(profile.get('signaturePhrases', []))}
- Overall style rule: {profile.get('overallSummary', '')}

INCOMING EMAIL:
\"\"\"
{incoming_email}
\"\"\"

REPLY INSTRUCTIONS (WHAT TO SAY):
\"\"\"
{instructions}
\"\"\"

Additional Tone Directive: {tone_override if tone_override != 'Default (My Voice)' else 'None'}

Compose the response. Make sure to:
1. Write the final email draft directly.
2. Resolve any placeholder references (e.g. sign it with the candidate name: {personal.get('fullName', 'User')}, use real scheduling data if provided).
3. Do not include markdown email wrapper blocks (like 'Subject:' or 'Dear receiver'), just the email content itself.
4. No meta-explanations. Just output the final draft.
"""
            res, err = call_llm(api_key, provider, model, prompt)
            if err:
                self.send_json({"error": err}, 500)
            else:
                self.send_json({"draft": res.strip()})
                
        elif path == "/api/generate-cover-letter":
            # Load configs
            settings_path = DATA_DIR / "settings.json"
            if not settings_path.exists():
                self.send_json({"error": "API Key is missing. Configure it in Settings tab."}, 400)
                return
            with open(settings_path, 'r', encoding='utf-8') as f:
                settings = json.load(f)
            api_key = settings.get('apiKey', '').strip()
            provider = settings.get('provider', 'gemini').strip()
            model = settings.get('model', 'gemini-1.5-flash').strip()
            
            p_path = DATA_DIR / "profile.json"
            profile = {}
            if p_path.exists():
                with open(p_path, 'r', encoding='utf-8') as f:
                    profile = json.load(f)
                    
            k_path = DATA_DIR / "knowledge.json"
            knowledge = {}
            if k_path.exists():
                with open(k_path, 'r', encoding='utf-8') as f:
                    knowledge = json.load(f)
                    
            personal = knowledge.get('personal', {})
            
            # Format Resume Data Context
            kb_text = f"Candidate Name: {personal.get('fullName', 'User')}\n"
            kb_text += f"Location: {personal.get('location', '')}\n"
            kb_text += f"Bio: {personal.get('bio', '')}\n\n"
            
            kb_text += "WORK HISTORY:\n"
            for job in knowledge.get('workHistory', []):
                kb_text += f"- {job.get('role')} at {job.get('company')} ({job.get('period')})\n"
                kb_text += f"  Responsibilities & Achievements: {job.get('description')}\n"
                
            kb_text += "\nEDUCATION:\n"
            for edu in knowledge.get('education', []):
                kb_text += f"- {edu.get('degree')} at {edu.get('school')} ({edu.get('year')})\n"
                
            kb_text += "\nSKILLS:\n"
            kb_text += ", ".join(knowledge.get('skills', [])) + "\n"
            
            for doc in knowledge.get('documents', []):
                kb_text += f"\nADDITIONAL DOC ({doc.get('title')}):\n{doc.get('content')}\n"
                
            company = data.get('company', '').strip()
            position = data.get('position', '').strip()
            job_description = data.get('jobDescription', '').strip()
            highlight_details = data.get('highlightDetails', '').strip()
            
            # Format prompt
            prompt = f"""
You are writing a professional job cover letter on behalf of the user. You must write it in the user's exact writing style and voice.

USER PROFESSIONAL BACKGROUND (KNOWLEDGE BASE):
{kb_text}

USER'S WRITING PROFILE:
- Tone: {profile.get('toneAndWarmth', 'Professional and confident')}
- Greetings: {", ".join(profile.get('greetings', ['Dear hiring manager']))}
- Signoffs: {", ".join(profile.get('signoffs', ['Sincerely']))}
- Punctuation habits: {profile.get('punctuationStyle', '')}
- Formatting habits: {profile.get('formattingHabits', '')}
- Signature Phrases: {", ".join(profile.get('signaturePhrases', []))}
- Overall style rule: {profile.get('overallSummary', '')}

TARGET JOB DETAILS:
- Company: {company}
- Position: {position}
- Job Description:
\"\"\"
{job_description}
\"\"\"

ADDITIONAL FOCUS / SPECIFIC INSTRUCTIONS:
\"\"\"
{highlight_details}
\"\"\"

Write a customized cover letter that connects the candidate's actual achievements (from their professional background) directly to the target job requirements.
1. Sound like the user wrote it, matching their style profile.
2. Incorporate factual details from their work history and skills.
3. Be completely written out with no placeholders like [Company Name], [Job Title], or [My Name]. Resolve all details.
4. Keep it concise, engaging, and professional.
5. Return the final cover letter text directly. Do not output subject lines unless standard, do not output explanations.
"""
            res, err = call_llm(api_key, provider, model, prompt)
            if err:
                self.send_json({"error": err}, 500)
            else:
                self.send_json({"draft": res.strip()})
        else:
            self.send_error(404, "API Endpoint Not Found")

    def handle_api_delete(self, path, query):
        if path == "/api/examples":
            params = urllib.parse.parse_qs(query)
            example_ids = params.get('id', [])
            if not example_ids:
                self.send_json({"error": "Missing id parameter"}, 400)
                return
                
            example_id = example_ids[0]
            file_path = EXAMPLES_DIR / f"{example_id}.txt"
            if file_path.exists():
                try:
                    file_path.unlink()
                    self.send_json({"success": True})
                except Exception as e:
                    self.send_json({"error": str(e)}, 500)
            else:
                self.send_json({"error": "Example not found"}, 404)
        else:
            self.send_error(404, "API Endpoint Not Found")

    def serve_file(self, filepath, content_type):
        try:
            with open(filepath, 'rb') as f:
                content = f.read()
            self.send_response(200)
            self.send_header('Content-Type', content_type)
            self.send_header('Content-Length', len(content))
            self.end_headers()
            self.wfile.write(content)
        except Exception as e:
            self.send_error(500, f"Error reading file: {str(e)}")

    def send_json(self, data, status_code=200):
        try:
            response_content = json.dumps(data, ensure_ascii=False).encode('utf-8')
            self.send_response(status_code)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', len(response_content))
            self.end_headers()
            self.wfile.write(response_content)
        except Exception as e:
            self.send_response(500)
            self.end_headers()
            self.wfile.write(f"JSON error: {str(e)}".encode('utf-8'))

    def get_content_type(self, filepath):
        ext = filepath.suffix.lower()
        if ext == '.html':
            return 'text/html; charset=utf-8'
        elif ext == '.css':
            return 'text/css; charset=utf-8'
        elif ext == '.js':
            return 'application/javascript; charset=utf-8'
        elif ext == '.json':
            return 'application/json; charset=utf-8'
        elif ext == '.png':
            return 'image/png'
        elif ext == '.jpg' or ext == '.jpeg':
            return 'image/jpeg'
        elif ext == '.svg':
            return 'image/svg+xml'
        return 'application/octet-stream'

def run():
    server_address = ('', PORT)
    httpd = http.server.HTTPServer(server_address, PersonaHTTPHandler)
    print(f"Persona Server running on http://localhost:{PORT}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server...")
        httpd.server_close()

if __name__ == '__main__':
    run()
