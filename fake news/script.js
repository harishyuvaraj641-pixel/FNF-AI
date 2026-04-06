// script.js - FNF AI Functionality (IMPROVED SMART ANALYSIS)
// Handles login, analysis, theming, Google News API integration

// DOM Elements
const loginPage = document.getElementById('loginPage');
const analyzerPage = document.getElementById('analyzerPage');
const loginForm = document.getElementById('loginForm');
const newsInput = document.getElementById('newsInput');
const analyzeBtn = document.getElementById('analyzeBtn');
const resultsSection = document.getElementById('resultsSection');
const loadingOverlay = document.getElementById('loadingOverlay');
const themeToggle = document.getElementById('themeToggle');
const analyzeAgainBtn = document.getElementById('analyzeAgainBtn');

// Result elements
const verdictIcon = document.getElementById('verdictIcon');
const verdictText = document.getElementById('verdictText');
const verdictSubtext = document.getElementById('verdictSubtext');
const confidenceFill = document.getElementById('confidenceFill');
const confidencePercent = document.getElementById('confidencePercent');
const indicatorsList = document.getElementById('indicatorsList');
const relatedNews = document.getElementById('relatedNews');
const adviceList = document.getElementById('adviceList');

// Google News API Key (provided)
const NEWS_API_KEY = '0b7104ebd7604c1b8d5cae40f4024ca4';

// 1️⃣ SMART FAKE NEWS DETECTION SYSTEM - Analyzes 50+ Indian fake news patterns
const FAKE_KEYWORDS = {
    urgent: ['urgent', 'breaking', 'alert', 'immediately', 'before midnight', 'last chance', 'limited time', 'hurry up'],
    money: ['free money', '₹5000', '₹10000', '₹20000', 'lakhs', 'crores', 'prize money', 'lottery won', 'bank account'],
    govt_scam: ['pm kisan', 'ayushman bharat', 'pm awas yojana', 'free ration card', 'pension scheme', 'mudra loan', 'gas subsidy', 'free electricity'],
    emotional: ['shocking', 'unbelievable', 'you wont believe', 'horror story', 'tragedy', 'crisis alert', 'emergency'],
    authority_fake: ['government announced', 'pm declared', 'modi ji said', 'official notice', 'court order', 'high court'],
    whatsapp: ['forward this', '99% true', 'verified information', 'whatsapp forward', 'trusted source', 'must share']
};

const REAL_KEYWORDS = [
    'reuters', 'bbc news', 'ndtv', 'times of india', 'hindustan times', 
    'the hindu', 'indian express', 'pti news', 'ani news', 'press trust'
];

// 🧠 CORE AI ANALYSIS FUNCTION
const analyzeText = (text) => {
    const lowerText = text.toLowerCase();
    let fakeScore = 0;
    let detectedIssues = [];
    let detectedTopics = [];
    
    // DETECT FAKE PATTERNS & CALCULATE SCORE (0-100)
    if (FAKE_KEYWORDS.urgent.some(kw => lowerText.includes(kw))) {
        fakeScore += 25;
        detectedIssues.push('🚨 Creates artificial urgency');
        detectedTopics.push('scam');
    }
    
    if (FAKE_KEYWORDS.money.some(kw => lowerText.includes(kw))) {
        fakeScore += 30;
        detectedIssues.push('💰 Unrealistic financial promises');
        detectedTopics.push('financial_scam');
    }
    
    if (FAKE_KEYWORDS.govt_scam.some(kw => lowerText.includes(kw))) {
        fakeScore += 35;
        detectedIssues.push('🏛️ Fake government scheme');
        detectedTopics.push('govt_scheme');
    }
    
    if (FAKE_KEYWORDS.emotional.some(kw => lowerText.includes(kw))) {
        fakeScore += 15;
        detectedIssues.push('😱 Emotional manipulation');
    }
    
    if (FAKE_KEYWORDS.authority_fake.some(kw => lowerText.includes(kw))) {
        fakeScore += 15;
        detectedIssues.push('👮 Impersonates authority');
    }
    
    if (FAKE_KEYWORDS.whatsapp.some(kw => lowerText.includes(kw))) {
        fakeScore += 10;
        detectedIssues.push('📱 WhatsApp forward patterns');
    }
    
    // ✅ REAL NEWS BOOSTERS (reduce fake score)
    REAL_KEYWORDS.forEach(source => {
        if (lowerText.includes(source)) {
            fakeScore = Math.max(0, fakeScore - 30);
            detectedIssues.push('✅ Mentions credible source');
        }
    });
    
    fakeScore = Math.min(100, Math.max(0, fakeScore));
    
    // 🧠 INTELLIGENT VERDICT SYSTEM
    let verdict, confidence;
    if (fakeScore < 20) {
        verdict = 'real';
        confidence = Math.min(97, 90 + (20 - fakeScore));  // Max 97%
    } else if (fakeScore < 55) {
        verdict = 'misleading';
        confidence = Math.min(94, 80 - (fakeScore - 20) * 0.3);
    } else {
        verdict = 'fake';
        confidence = Math.min(96, 85 + (fakeScore - 55) * 0.2);
    }
    
    return {
        verdict,
        confidence: Math.round(confidence),
        fakeScore: Math.round(fakeScore),
        detectedIssues,
        detectedTopics: detectedTopics[0] || 'general_news'
    };
};

// 1. LOGIN FUNCTIONALITY
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    loginPage.classList.remove('active');
    analyzerPage.style.display = 'block';
    document.body.style.overflow = 'auto';
    setTimeout(() => newsInput.focus(), 300);
});

// 2. THEME TOGGLE
themeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
});

// Load saved theme
document.addEventListener('DOMContentLoaded', () => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);

    // Initialize sign-in helper AI
    initSigninChat();
});

// OFFLINE SIGNIN AI HELP
const LM_CHAT_API_BASE = 'http://127.0.0.1:1234';
const LM_CHAT_OPENAI_ENDPOINT = `${LM_CHAT_API_BASE}/v1/chat/completions`;
const LM_CHAT_LEGACY_ENDPOINT = `${LM_CHAT_API_BASE}/api/v1/chat`;
const LM_CHAT_MODELS_ENDPOINT = `${LM_CHAT_API_BASE}/v1/models`;
let lmChatModelId = 'deepseek/deepseek-r1-0528-qwen3-8b';

async function initSigninChat() {
    // No inline send box in signin helper, but the app window can still be toggled.

    const isOnline = await verifyChatbotConnection();

    const openAppButton = document.getElementById('openSmallAiApp');
    const closeAppButton = document.getElementById('closeAiWindow');
    const signinAiWindow = document.getElementById('signinAiWindow');

    if (openAppButton && signinAiWindow) {
        openAppButton.addEventListener('click', () => {
            signinAiWindow.classList.toggle('hidden');
        });
    }

    if (closeAppButton && signinAiWindow) {
        closeAppButton.addEventListener('click', () => {
            signinAiWindow.classList.add('hidden');
        });
    }
}

async function verifyChatbotConnection() {
    try {
        const res = await fetch(LM_CHAT_MODELS_ENDPOINT, {
            method: 'GET',
            cache: 'no-store'
        });
        if (!res.ok) throw new Error(`status ${res.status}`);

        const data = await res.json();
        if (Array.isArray(data?.data) && data.data.length > 0) {
            lmChatModelId = data.data[0].id || lmChatModelId;
        }
        return true;
    } catch (err) {
        console.warn('verifyChatbotConnection error', err);
        return false;
    }
}

async function sendSigninChat() {
    // Signin input removed; this function is triggered from the app window.
    const question = prompt('Enter question for fake news AI (Streamlit window will also handle):');
    if (!question) return;

    appendSigninChatMessage('user', question);


    const payload = {
        model: lmChatModelId,
        messages: [
            { role: 'system', content: 'You are a helpful assistant that always responds in English. Focus on fake news detection, prevention, and security tips. Keep answers concise and to the point.' },
            { role: 'user', content: question },
        ],
        max_tokens: 300,
        temperature: 0.2,
        top_p: 0.95,
        frequency_penalty: 0,
        presence_penalty: 0
    };

    try {
        const answer = await requestOpenAICompletion(payload);
        appendSigninChatMessage('bot', answer);
        return;
    } catch (openAIError) {
        console.warn('OpenAI endpoint failed:', openAIError);
    }

    try {
        const answer = await requestLegacyCompletion(question);
        appendSigninChatMessage('bot', answer);
    } catch (legacyError) {
        console.error('Legacy endpoint failed:', legacyError);
        appendSigninChatMessage('bot', `Offline AI help unavailable. Start LM Studio and ensure API is active.`);
    }
}

function appendSigninChatMessage(role, message) {
    const messages = document.getElementById('signinChatMessages');
    if (!messages) return;

    const MAX_DISPLAY_LENGTH = 1200;
    if (typeof message === 'string' && message.length > MAX_DISPLAY_LENGTH) {
        message = message.slice(0, MAX_DISPLAY_LENGTH) + '... (truncated)';
    }

    const el = document.createElement('div');
    el.className = `signin-chat-${role}`;
    el.textContent = message;
    messages.appendChild(el);
    messages.scrollTop = messages.scrollHeight;
}



async function requestOpenAICompletion(body) {
    const res = await fetch(LM_CHAT_OPENAI_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error(`OpenAI status ${res.status}`);
    const data = await res.json();
    return data?.choices?.[0]?.message?.content || data?.choices?.[0]?.text || 'No answer.';
}

async function requestLegacyCompletion(question) {
    const res = await fetch(LM_CHAT_LEGACY_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: lmChatModelId, input: question })
    });
    if (!res.ok) throw new Error(`Legacy status ${res.status}`);
    const data = await res.json();
    return data?.response || data?.output || data?.message || 'No answer.';
}

// 3. ANALYZE FUNCTIONALITY
analyzeBtn.addEventListener('click', performAnalysis);
analyzeAgainBtn.addEventListener('click', resetAnalysis);

async function performAnalysis() {
    const text = newsInput.value.trim();
    
    if (!text) {
        alert('Please paste some news content to analyze!');
        return;
    }
    
    showLoading();
    await new Promise(resolve => setTimeout(resolve, 2500));
    
    const analysis = analyzeText(text);
    await fetchRelatedNews(text, analysis.detectedTopics);
    
    hideLoading();
    displaySmartResults(analysis);
}

function showLoading() {
    loadingOverlay.classList.remove('hidden');
    resultsSection.classList.add('hidden');
    analyzeBtn.disabled = true;
}

function hideLoading() {
    loadingOverlay.classList.add('hidden');
    resultsSection.classList.remove('hidden');
    analyzeBtn.disabled = false;
}

// 🧠 SMART RESULTS DISPLAY
function displaySmartResults(analysis) {
    const verdictConfig = {
        real: { icon: '✅', title: '✅ Real & Legitimate', subtitle: `Low risk (${analysis.fakeScore}% fake score)`, color: '#00d4aa' },
        fake: { icon: '❌', title: '🚨 FAKE NEWS DETECTED', subtitle: `High risk (${analysis.fakeScore}% fake score)`, color: '#ff4757' },
        misleading: { icon: '⚠️', title: '⚠️ Misleading Content', subtitle: `Medium risk (${analysis.fakeScore}% fake score)`, color: '#ffa726' }
    };
    
    const data = verdictConfig[analysis.verdict];
    
    verdictIcon.textContent = data.icon;
    verdictIcon.className = `verdict-icon ${analysis.verdict}`;
    verdictText.textContent = data.title;
    verdictSubtext.textContent = data.subtitle;
    
    confidencePercent.textContent = `${analysis.confidence}% Confidence`;
    confidenceFill.style.width = '0%';
    confidenceFill.style.background = `linear-gradient(90deg, ${data.color}, ${data.color.replace('#00d4aa', '#00b894').replace('#ff4757', '#ff6b6b').replace('#ffa726', '#ffb74d')})`;
    
    setTimeout(() => {
        confidenceFill.style.width = `${analysis.confidence}%`;
    }, 100);
    
    indicatorsList.innerHTML = analysis.detectedIssues.length 
        ? analysis.detectedIssues.map(issue => `<li>${issue}</li>`).join('')
        : '<li>✅ No major red flags detected</li>';
    
    const advice = {
        real: ['✅ Safe to share', '📅 Verify date & source', '🔗 Check all links'],
        fake: [`🚫 ${(analysis.fakeScore)}% fake probability`, '🔍 Cross-check official sites', '📞 Report as spam', '⚠️ Block sender'],
        misleading: ['🤔 Read full context', '🔍 Verify with multiple sources', '⚖️ Consider all angles', '📝 Note what\'s missing']
    }[analysis.verdict];
    
    adviceList.innerHTML = advice.map(item => `<li>${item}</li>`).join('');
}

// 4. GOOGLE NEWS API - TOPIC OPTIMIZED
async function fetchRelatedNews(query, topic) {
    try {
        const topicBoost = {
            'govt_scheme': '+official site:gov.in OR "press release"',
            'financial_scam': 'financial fraud OR cybercrime OR "scam alert"',
            'scam': 'scam alert OR fraud warning India',
            'general_news': query.slice(0, 50)
        };
        
        const searchQuery = (topicBoost[topic] || query.replace(/[^\w\s]/gi, '')).slice(0, 80);
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&apiKey=${NEWS_API_KEY}&language=en&sortBy=relevancy&pageSize=3`;
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.articles?.length > 0) {
            relatedNews.innerHTML = data.articles.map(article => `
                <a href="${article.url}" target="_blank" class="news-link" rel="noopener">
                    <strong>${article.title}</strong>
                    <br><small>${article.source.name} • ${new Date(article.publishedAt).toLocaleDateString()}</small>
                </a>
            `).join('');
        } else {
            relatedNews.innerHTML = '<p style="color: var(--text-muted);">🔍 No verified news found. Try trusted sources like gov.in</p>';
        }
    } catch (error) {
        console.error('News API error:', error);
        relatedNews.innerHTML = '<p style="color: var(--accent-secondary);">🌐 News lookup unavailable - check connection</p>';
    }
}

function resetAnalysis() {
    newsInput.value = '';
    resultsSection.classList.add('hidden');
    newsInput.focus();
    confidenceFill.style.width = '0%';
}

// 5. KEYBOARD SHORTCUTS
document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'Enter') performAnalysis();
    if (e.key === 'Escape') resetAnalysis();
});

// 6. AUTO-RESIZE TEXTAREA
newsInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = Math.min(this.scrollHeight, 400) + 'px';
});

// 🎯 INITIALIZE APP
document.addEventListener('DOMContentLoaded', () => {
    newsInput.focus();
    newsInput.placeholder = `📄 Paste WhatsApp forward, news, or govt scheme message...\n\n💡 Test these:\n"URGENT: PM Kisan ₹10,000 direct bank! Apply now!"\n"NDTV: India GDP grows 8.2% this quarter"`;
    
    console.log('🚀 FNF AI Ready! Smart fake news detection active.');
});
