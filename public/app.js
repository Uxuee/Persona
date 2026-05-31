// Fallback if Lucide Icons CDN fails to load
if (typeof lucide === 'undefined') {
    window.lucide = {
        createIcons: () => { console.warn('Lucide icons failed to load or offline.'); }
    };
}

// Application State
let state = {
    activeTab: 'dashboard',
    writingSamples: [],
    voiceProfile: null,
    knowledgeBase: {
        personal: { fullName: '', bio: '', location: '', email: '' },
        workHistory: [],
        education: [],
        skills: [],
        documents: []
    },
    settings: { apiKey: '', apiKeyMasked: '', model: 'gemini-1.5-flash' },
    status: {
        settings_configured: false,
        profile_analyzed: false,
        knowledge_configured: false,
        examples_count: 0
    }
};

// DOM Elements & Initializer
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

async function initApp() {
    // Nav Tab bindings
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const tabId = item.getAttribute('data-tab');
            switchTab(tabId);
        });
    });

    // Knowledge Base tab switching bindings
    const kbTabBtns = document.querySelectorAll('.kb-tab-btn');
    kbTabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const sectionId = btn.getAttribute('data-kb-section');
            switchKbSection(sectionId);
        });
    });

    // Skills input binding
    const skillsInput = document.getElementById('skills-input');
    if (skillsInput) {
        skillsInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                addSkillTag();
            }
        });
    }

    // Load initial data
    await fetchStatus();
    await fetchSettings();
    await fetchWritingSamples();
    await fetchKnowledgeBase();
    await fetchVoiceProfile();

    const initialTab = window.location.hash.replace('#', '');
    if (initialTab && document.getElementById(`tab-${initialTab}`)) {
        switchTab(initialTab);
    }
    
    // Refresh Icons
    lucide.createIcons();
}

/*
 * Navigation Controls
 */
function switchTab(tabId) {
    state.activeTab = tabId;
    if (window.location.hash !== `#${tabId}`) {
        history.replaceState(null, '', `#${tabId}`);
    }
    
    // Toggle Nav Buttons
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        if (item.getAttribute('data-tab') === tabId) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });

    // Toggle Content Panes
    const tabPanes = document.querySelectorAll('.tab-pane');
    tabPanes.forEach(pane => {
        if (pane.id === `tab-${tabId}`) {
            pane.classList.add('active');
        } else {
            pane.classList.remove('active');
        }
    });

    // Update Header Title
    const tabTitle = document.getElementById('tab-title');
    if (tabTitle) {
        // Humanized Title
        const names = {
            'dashboard': 'Dashboard',
            'writing-profile': 'Writing Profile & Voice',
            'knowledge-base': 'Professional Knowledge Base',
            'email-assistant': 'Email Reply Assistant',
            'cover-letter': 'Cover Letter Assistant',
            'settings': 'Settings & API Key'
        };
        tabTitle.innerText = names[tabId] || 'Persona';
    }
}

function switchKbSection(sectionId) {
    // Toggle active tab buttons
    const kbTabBtns = document.querySelectorAll('.kb-tab-btn');
    kbTabBtns.forEach(btn => {
        if (btn.getAttribute('data-kb-section') === sectionId) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // Toggle active sections
    const kbSections = document.querySelectorAll('.kb-section');
    kbSections.forEach(section => {
        if (section.id === `kb-sec-${sectionId}`) {
            section.classList.add('active');
        } else {
            section.classList.remove('active');
        }
    });
}

/*
 * Status & Progress Checklist
 */
async function fetchStatus() {
    try {
        const res = await fetch('/api/status');
        const data = await res.json();
        state.status = data;
        updateStatusUI();
    } catch (e) {
        console.error("fetchStatus failed:", e);
        showToast('Error loading server status: ' + e.message, 'error');
    }
}

function updateStatusUI() {
    const apiDot = document.getElementById('status-api-dot');
    const apiText = document.getElementById('status-api-text');
    const profileTag = document.getElementById('status-profile-tag');
    const examplesBadge = document.getElementById('examples-count-badge');

    // Dashboard Checklist elements
    const chkApi = document.getElementById('chk-api');
    const chkExamples = document.getElementById('chk-examples');
    const chkAnalysis = document.getElementById('chk-analysis');
    const chkKb = document.getElementById('chk-kb');

    // API Key status
    if (state.status.settings_configured) {
        apiDot.className = 'status-dot green';
        apiText.innerText = 'API Connected';
        markChecklistItem(chkApi, true);
    } else {
        apiDot.className = 'status-dot red';
        apiText.innerText = 'API Key Disconnected';
        markChecklistItem(chkApi, false);
    }

    // Examples Badge
    if (examplesBadge) {
        examplesBadge.innerText = state.status.examples_count;
    }
    if (state.status.examples_count >= 3) {
        markChecklistItem(chkExamples, true);
    } else {
        markChecklistItem(chkExamples, false);
    }

    // Profile Analysis Status
    if (state.status.profile_analyzed) {
        profileTag.className = 'tag success';
        profileTag.innerText = 'Voice Analyzed';
        markChecklistItem(chkAnalysis, true);
    } else {
        profileTag.className = 'tag';
        profileTag.innerText = 'Voice Unanalyzed';
        markChecklistItem(chkAnalysis, false);
    }

    // Knowledge base configuration status
    if (state.status.knowledge_configured) {
        markChecklistItem(chkKb, true);
    } else {
        markChecklistItem(chkKb, false);
    }
}

function markChecklistItem(element, checked) {
    if (!element) return;
    const iconName = checked ? 'check-circle-2' : 'circle';
    const existingIcon = element.querySelector('i, svg');

    if (checked) {
        element.className = 'checked';
    } else {
        element.className = 'unchecked';
    }

    if (existingIcon) {
        existingIcon.outerHTML = `<i data-lucide="${iconName}"></i>`;
    }
    lucide.createIcons();
}

/*
 * Settings Form
 */
async function fetchSettings() {
    try {
        const res = await fetch('/api/settings');
        state.settings = await res.json();
        
        // Populate settings inputs
        const providerSelect = document.getElementById('settings-provider');
        if (providerSelect) {
            providerSelect.value = state.settings.provider || 'gemini';
        }

        const keyInput = document.getElementById('settings-apikey');
        if (keyInput) {
            keyInput.value = state.settings.apiKeyMasked || '';
        }
        
        const modelSelect = document.getElementById('settings-model');
        if (modelSelect) {
            modelSelect.value = state.settings.model || 'gemini-1.5-flash';
        }
    } catch (e) {
        console.error("fetchSettings failed:", e);
        showToast('Error loading API settings: ' + e.message, 'error');
    }
}

async function saveSettings(event) {
    event.preventDefault();
    const btn = document.getElementById('btn-save-settings');
    btn.disabled = true;
    btn.classList.add('glowing-progress');

    const provider = document.getElementById('settings-provider').value;
    const apiKey = document.getElementById('settings-apikey').value.strip ? document.getElementById('settings-apikey').value.strip() : document.getElementById('settings-apikey').value.trim();
    const model = document.getElementById('settings-model').value;

    try {
        const res = await fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ apiKey, provider, model })
        });
        const data = await res.json();
        
        if (data.success) {
            showToast('Settings saved successfully', 'success');
            await fetchStatus();
            await fetchSettings();
        } else {
            showToast(data.error || 'Failed to save settings', 'error');
        }
    } catch (e) {
        console.error("saveSettings failed:", e);
        showToast('Connection error occurred while saving settings: ' + e.message, 'error');
    } finally {
        btn.disabled = false;
        btn.classList.remove('glowing-progress');
    }
}

function onProviderChange() {
    const provider = document.getElementById('settings-provider').value;
    const modelSelect = document.getElementById('settings-model');
    if (provider === 'openai') {
        modelSelect.value = 'gpt-4o-mini';
    } else {
        modelSelect.value = 'gemini-1.5-flash';
    }
}

function togglePasswordVisibility(inputId) {
    const input = document.getElementById(inputId);
    const eyeIcon = document.getElementById('toggle-eye-icon');
    if (input) {
        if (input.type === 'password') {
            input.type = 'text';
            eyeIcon.setAttribute('data-lucide', 'eye-off');
        } else {
            input.type = 'password';
            eyeIcon.setAttribute('data-lucide', 'eye');
        }
        lucide.createIcons();
    }
}

/*
 * Writing Samples
 */
async function fetchWritingSamples() {
    try {
        const res = await fetch('/api/examples');
        state.writingSamples = await res.json();
        renderWritingSamples();
    } catch (e) {
        showToast('Error fetching writing samples', 'error');
    }
}

function renderWritingSamples() {
    const container = document.getElementById('samples-container');
    if (!container) return;

    if (state.writingSamples.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i data-lucide="file-warning"></i>
                <p>No writing samples added yet. Click 'Add Sample' above.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    container.innerHTML = state.writingSamples.map(sample => `
        <div class="sample-item">
            <div class="sample-item-text">${escapeHtml(sample.content)}</div>
            <div class="sample-actions">
                <button class="btn-icon" onclick="deleteWritingSample('${sample.id}')">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    lucide.createIcons();
}

function showAddSampleModal() {
    document.getElementById('sample-edit-id').value = '';
    document.getElementById('sample-content').value = '';
    document.getElementById('add-sample-modal').classList.add('active');
}

function hideAddSampleModal() {
    document.getElementById('add-sample-modal').classList.remove('active');
}

async function saveWritingSample() {
    const content = document.getElementById('sample-content').value.trim();
    if (!content) {
        showToast('Writing sample content cannot be empty', 'warning');
        return;
    }

    try {
        const res = await fetch('/api/examples', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content })
        });
        const data = await res.json();
        if (data.success) {
            showToast('Writing sample saved successfully', 'success');
            hideAddSampleModal();
            await fetchStatus();
            await fetchWritingSamples();
        } else {
            showToast(data.error || 'Failed to save sample', 'error');
        }
    } catch (e) {
        showToast('Error saving writing sample', 'error');
    }
}

async function deleteWritingSample(id) {
    if (!confirm('Are you sure you want to delete this sample?')) return;
    
    try {
        const res = await fetch(`/api/examples?id=${id}`, { method: 'DELETE' });
        const data = await res.json();
        if (data.success) {
            showToast('Sample deleted successfully', 'success');
            await fetchStatus();
            await fetchWritingSamples();
        } else {
            showToast(data.error || 'Failed to delete sample', 'error');
        }
    } catch (e) {
        showToast('Error deleting writing sample', 'error');
    }
}

/*
 * Style Analyzer
 */
async function fetchVoiceProfile() {
    try {
        const res = await fetch('/api/profile');
        if (res.status === 404) {
            state.voiceProfile = null;
            renderVoiceProfile();
            return;
        }
        state.voiceProfile = await res.json();
        renderVoiceProfile();
    } catch (e) {
        state.voiceProfile = null;
        renderVoiceProfile();
    }
}

function renderVoiceProfile() {
    const container = document.getElementById('analysis-output');
    if (!container) return;

    if (!state.voiceProfile) {
        container.innerHTML = `
            <div class="empty-state">
                <i data-lucide="activity"></i>
                <p>Add samples and run the style analysis to generate your voice profile.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    const greetingsTags = state.voiceProfile.greetings.map(g => `<span class="profile-tag">${escapeHtml(g)}</span>`).join('');
    const signoffsTags = state.voiceProfile.signoffs.map(s => `<span class="profile-tag">${escapeHtml(s)}</span>`).join('');
    const phrasesTags = state.voiceProfile.signaturePhrases.map(p => `<span class="profile-tag">${escapeHtml(p)}</span>`).join('');

    container.innerHTML = `
        <div class="profile-field">
            <h4>Tone & Formality</h4>
            <p>${escapeHtml(state.voiceProfile.toneAndWarmth)}</p>
        </div>
        <div class="profile-field">
            <h4>Greetings</h4>
            <div class="profile-tags">${greetingsTags}</div>
        </div>
        <div class="profile-field">
            <h4>Sign-offs</h4>
            <div class="profile-tags">${signoffsTags}</div>
        </div>
        <div class="profile-field">
            <h4>Signature Phrases</h4>
            <div class="profile-tags">${phrasesTags}</div>
        </div>
        <div class="profile-field">
            <h4>Punctuation Style</h4>
            <p>${escapeHtml(state.voiceProfile.punctuationStyle)}</p>
        </div>
        <div class="profile-field">
            <h4>Formatting Habits</h4>
            <p>${escapeHtml(state.voiceProfile.formattingHabits)}</p>
        </div>
        <div class="profile-field">
            <h4>Overall Style Summary</h4>
            <p><em>${escapeHtml(state.voiceProfile.overallSummary)}</em></p>
        </div>
    `;
}

async function analyzeWritingStyle() {
    const btn = document.getElementById('btn-analyze-style');
    btn.disabled = true;
    btn.classList.add('glowing-progress');
    btn.innerHTML = `<i data-lucide="loader"></i> Analyzing voice...`;
    lucide.createIcons();

    try {
        const res = await fetch('/api/analyze-style', { method: 'POST' });
        const data = await res.json();
        
        if (data.error) {
            showToast(data.error, 'error');
        } else {
            showToast('Voice style analysis complete!', 'success');
            state.voiceProfile = data;
            renderVoiceProfile();
            await fetchStatus();
        }
    } catch (e) {
        showToast('Connection error occurred during analysis', 'error');
    } finally {
        btn.disabled = false;
        btn.classList.remove('glowing-progress');
        btn.innerHTML = `<i data-lucide="sparkles"></i> Analyze Voice`;
        lucide.createIcons();
    }
}

/*
 * Knowledge Base (Forms Logic)
 */
async function fetchKnowledgeBase() {
    try {
        const res = await fetch('/api/knowledge');
        state.knowledgeBase = await res.json();
        populateKnowledgeBaseUI();
    } catch (e) {
        showToast('Error loading Knowledge Base', 'error');
    }
}

function populateKnowledgeBaseUI() {
    const kb = state.knowledgeBase;
    
    // Personal Info inputs
    document.getElementById('kb-fullname').value = kb.personal.fullName || '';
    document.getElementById('kb-email').value = kb.personal.email || '';
    document.getElementById('kb-location').value = kb.personal.location || '';
    document.getElementById('kb-bio').value = kb.personal.bio || '';

    // Render list sections
    renderWorkHistoryList();
    renderEducationList();
    renderSkillsTags();
    renderDocumentsList();
}

function renderWorkHistoryList() {
    const list = document.getElementById('work-history-list');
    if (!list) return;

    if (state.knowledgeBase.workHistory.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <i data-lucide="briefcase"></i>
                <p>No work history added. Click 'Add Job' to begin.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    list.innerHTML = state.knowledgeBase.workHistory.map((job, idx) => `
        <div class="sub-item-card" data-index="${idx}">
            <button type="button" class="btn-icon btn-remove-item" onclick="removeWorkHistoryItem(${idx})">
                <i data-lucide="trash-2"></i>
            </button>
            <div class="form-row">
                <div class="form-group flex-1">
                    <label>Role Title</label>
                    <input type="text" class="work-role" value="${escapeHtml(job.role || '')}" placeholder="e.g. Senior Software Engineer" onchange="updateWorkField(${idx}, 'role', this.value)">
                </div>
                <div class="form-group flex-1">
                    <label>Company</label>
                    <input type="text" class="work-company" value="${escapeHtml(job.company || '')}" placeholder="e.g. Google" onchange="updateWorkField(${idx}, 'company', this.value)">
                </div>
            </div>
            <div class="form-group">
                <label>Period (Date range)</label>
                <input type="text" class="work-period" value="${escapeHtml(job.period || '')}" placeholder="e.g. Jan 2022 - Present" onchange="updateWorkField(${idx}, 'period', this.value)">
            </div>
            <div class="form-group">
                <label>Responsibilities & Achievements</label>
                <textarea rows="3" class="work-description" placeholder="List key technical details and projects..." onchange="updateWorkField(${idx}, 'description', this.value)">${escapeHtml(job.description || '')}</textarea>
            </div>
        </div>
    `).join('');
    
    lucide.createIcons();
}

function addWorkHistoryItem() {
    state.knowledgeBase.workHistory.push({ role: '', company: '', period: '', description: '' });
    renderWorkHistoryList();
}

function updateWorkField(idx, field, value) {
    state.knowledgeBase.workHistory[idx][field] = value;
}

function removeWorkHistoryItem(idx) {
    state.knowledgeBase.workHistory.splice(idx, 1);
    renderWorkHistoryList();
}

function renderEducationList() {
    const list = document.getElementById('education-list');
    if (!list) return;

    if (state.knowledgeBase.education.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <i data-lucide="graduation-cap"></i>
                <p>No education details added. Click 'Add Education' to begin.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    list.innerHTML = state.knowledgeBase.education.map((edu, idx) => `
        <div class="sub-item-card" data-index="${idx}">
            <button type="button" class="btn-icon btn-remove-item" onclick="removeEducationItem(${idx})">
                <i data-lucide="trash-2"></i>
            </button>
            <div class="form-row">
                <div class="form-group flex-1">
                    <label>Degree / Certification</label>
                    <input type="text" class="edu-degree" value="${escapeHtml(edu.degree || '')}" placeholder="e.g. B.S. in Computer Science" onchange="updateEduField(${idx}, 'degree', this.value)">
                </div>
                <div class="form-group flex-1">
                    <label>School / Institution</label>
                    <input type="text" class="edu-school" value="${escapeHtml(edu.school || '')}" placeholder="e.g. Stanford University" onchange="updateEduField(${idx}, 'school', this.value)">
                </div>
            </div>
            <div class="form-group">
                <label>Year of Graduation</label>
                <input type="text" class="edu-year" value="${escapeHtml(edu.year || '')}" placeholder="e.g. 2020" onchange="updateEduField(${idx}, 'year', this.value)">
            </div>
        </div>
    `).join('');
    
    lucide.createIcons();
}

function addEducationItem() {
    state.knowledgeBase.education.push({ degree: '', school: '', year: '' });
    renderEducationList();
}

function updateEduField(idx, field, value) {
    state.knowledgeBase.education[idx][field] = value;
}

function removeEducationItem(idx) {
    state.knowledgeBase.education.splice(idx, 1);
    renderEducationList();
}

function renderSkillsTags() {
    const container = document.getElementById('skills-tags');
    if (!container) return;

    if (state.knowledgeBase.skills.length === 0) {
        container.innerHTML = `<span style="color: var(--text-muted); font-size:12px; margin-bottom:6px;">No skills added yet.</span>`;
        return;
    }

    container.innerHTML = state.knowledgeBase.skills.map((skill, idx) => `
        <span class="skill-tag">
            ${escapeHtml(skill)}
            <button type="button" onclick="removeSkillTag(${idx})"><i data-lucide="x" style="width:12px; height:12px;"></i></button>
        </span>
    `).join('');
    
    lucide.createIcons();
}

function addSkillTag() {
    const input = document.getElementById('skills-input');
    const value = input.value.trim();
    if (value && !state.knowledgeBase.skills.includes(value)) {
        state.knowledgeBase.skills.push(value);
        input.value = '';
        renderSkillsTags();
    }
}

function removeSkillTag(idx) {
    state.knowledgeBase.skills.splice(idx, 1);
    renderSkillsTags();
}

function renderDocumentsList() {
    const list = document.getElementById('documents-list');
    if (!list) return;

    if (state.knowledgeBase.documents.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <i data-lucide="file"></i>
                <p>No custom documents added. Click 'Add Document' to begin.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    list.innerHTML = state.knowledgeBase.documents.map((doc, idx) => `
        <div class="sub-item-card" data-index="${idx}">
            <button type="button" class="btn-icon btn-remove-item" onclick="removeDocumentItem(${idx})">
                <i data-lucide="trash-2"></i>
            </button>
            <div class="form-group">
                <label>Document Title</label>
                <input type="text" value="${escapeHtml(doc.title || '')}" placeholder="e.g. Project Apollo Details" onchange="updateDocField(${idx}, 'title', this.value)">
            </div>
            <div class="form-group">
                <label>Document Content</label>
                <textarea rows="4" placeholder="Paste custom technical facts, portfolio details, or descriptions..." onchange="updateDocField(${idx}, 'content', this.value)">${escapeHtml(doc.content || '')}</textarea>
            </div>
        </div>
    `).join('');
    
    lucide.createIcons();
}

function addCustomDocItem() {
    state.knowledgeBase.documents.push({ title: '', content: '' });
    renderDocumentsList();
}

function updateDocField(idx, field, value) {
    state.knowledgeBase.documents[idx][field] = value;
}

function removeDocumentItem(idx) {
    state.knowledgeBase.documents.splice(idx, 1);
    renderDocumentsList();
}

async function saveKnowledgeBase(event) {
    event.preventDefault();
    const btn = document.getElementById('btn-save-kb');
    btn.disabled = true;
    btn.classList.add('glowing-progress');

    // Read basic info directly
    state.knowledgeBase.personal.fullName = document.getElementById('kb-fullname').value.trim();
    state.knowledgeBase.personal.email = document.getElementById('kb-email').value.trim();
    state.knowledgeBase.personal.location = document.getElementById('kb-location').value.trim();
    state.knowledgeBase.personal.bio = document.getElementById('kb-bio').value.trim();

    try {
        const res = await fetch('/api/knowledge', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(state.knowledgeBase)
        });
        const data = await res.json();
        
        if (data.success) {
            showToast('Knowledge Base updated successfully', 'success');
            await fetchStatus();
        } else {
            showToast(data.error || 'Failed to save Knowledge Base', 'error');
        }
    } catch (e) {
        showToast('Connection error occurred while saving', 'error');
    } finally {
        btn.disabled = false;
        btn.classList.remove('glowing-progress');
    }
}

/*
 * Email Reply Assistant
 */
async function generateEmailReply() {
    const incomingEmail = document.getElementById('email-incoming').value.trim();
    const instructions = document.getElementById('email-instructions').value.trim();
    const toneOverride = document.getElementById('email-tone').value;
    const outputArea = document.getElementById('email-output');
    
    if (!incomingEmail) {
        showToast('Please paste the incoming email first', 'warning');
        return;
    }
    if (!instructions) {
        showToast('Please provide instructions for the reply', 'warning');
        return;
    }

    if (!state.status.settings_configured) {
        showToast('API Key is not configured. Configure it in Settings first.', 'error');
        return;
    }
    if (!state.status.profile_analyzed) {
        showToast('Writing profile not analyzed. Complete that first in Voice Profile.', 'warning');
    }

    const btn = document.getElementById('btn-generate-email');
    btn.disabled = true;
    btn.classList.add('glowing-progress');
    btn.innerHTML = `<i data-lucide="loader"></i> Drafting reply...`;
    lucide.createIcons();
    outputArea.value = 'Thinking and writing in your voice...';

    try {
        const res = await fetch('/api/generate-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ incomingEmail, instructions, toneOverride })
        });
        const data = await res.json();
        
        if (data.error) {
            showToast(data.error, 'error');
            outputArea.value = `Failed to generate draft:\n${data.error}`;
        } else {
            showToast('Email reply drafted successfully!', 'success');
            outputArea.value = data.draft;
        }
    } catch (e) {
        showToast('Error connecting to local server', 'error');
        outputArea.value = 'Connection error.';
    } finally {
        btn.disabled = false;
        btn.classList.remove('glowing-progress');
        btn.innerHTML = `<i data-lucide="sparkles"></i> Draft Email Reply`;
        lucide.createIcons();
    }
}

/*
 * Cover Letter Assistant
 */
async function generateCoverLetter() {
    const company = document.getElementById('cl-company').value.trim();
    const position = document.getElementById('cl-position').value.trim();
    const jobDescription = document.getElementById('cl-jobdesc').value.trim();
    const highlightDetails = document.getElementById('cl-highlight').value.trim();
    const outputArea = document.getElementById('cl-output');

    if (!company || !position) {
        showToast('Please fill in Company Name and Job Title', 'warning');
        return;
    }
    if (!jobDescription) {
        showToast('Please paste the Job Description', 'warning');
        return;
    }

    if (!state.status.settings_configured) {
        showToast('API Key is not configured. Configure it in Settings first.', 'error');
        return;
    }
    if (!state.status.profile_analyzed) {
        showToast('Writing profile not analyzed. Complete that first in Voice Profile.', 'warning');
    }

    const btn = document.getElementById('btn-generate-cl');
    btn.disabled = true;
    btn.classList.add('glowing-progress');
    btn.innerHTML = `<i data-lucide="loader"></i> Writing letter...`;
    lucide.createIcons();
    outputArea.value = 'Scanning your resume background and drafting letter in your voice...';

    try {
        const res = await fetch('/api/generate-cover-letter', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ company, position, jobDescription, highlightDetails })
        });
        const data = await res.json();
        
        if (data.error) {
            showToast(data.error, 'error');
            outputArea.value = `Failed to generate cover letter:\n${data.error}`;
        } else {
            showToast('Cover letter generated successfully!', 'success');
            outputArea.value = data.draft;
        }
    } catch (e) {
        showToast('Connection error to server', 'error');
        outputArea.value = 'Connection error.';
    } finally {
        btn.disabled = false;
        btn.classList.remove('glowing-progress');
        btn.innerHTML = `<i data-lucide="sparkles"></i> Write Cover Letter`;
        lucide.createIcons();
    }
}

/*
 * Utility Utilities
 */
function copyToClipboard(elementId) {
    const textarea = document.getElementById(elementId);
    if (!textarea || !textarea.value) {
        showToast('Nothing to copy', 'warning');
        return;
    }
    
    navigator.clipboard.writeText(textarea.value).then(() => {
        showToast('Copied to clipboard!', 'info');
    }).catch(err => {
        showToast('Failed to copy text', 'error');
    });
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    // Choose icon
    let iconName = 'info';
    if (type === 'success') iconName = 'check-circle-2';
    if (type === 'error') iconName = 'alert-triangle';
    if (type === 'warning') iconName = 'alert-circle';

    toast.innerHTML = `
        <i data-lucide="${iconName}"></i>
        <div class="toast-content">${escapeHtml(message)}</div>
    `;

    container.appendChild(toast);
    lucide.createIcons();

    // Auto remove
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease-out reverse forwards';
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 4000);
}

function escapeHtml(text) {
    if (!text) return '';
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, function(m) { return map[m]; });
}
