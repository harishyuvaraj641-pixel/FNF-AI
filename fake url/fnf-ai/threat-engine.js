// threat-engine.js - FNF AI Security Analysis Engine

class ThreatEngine {
    constructor() {
        this.init();
    }

    init() {
        this.urlInput = document.getElementById('urlInput');
        this.scanBtn = document.getElementById('scanBtn');
        this.loadingIndicator = document.getElementById('loadingIndicator');
        this.resultsSection = document.getElementById('resultsSection');
        this.themeToggle = document.getElementById('themeToggle');
        
        this.scanBtn.addEventListener('click', () => this.scanURL());
        this.urlInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.scanURL();
        });
        
        this.themeToggle.addEventListener('click', () => this.toggleTheme());
        this.applyTheme();
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        this.themeToggle.textContent = newTheme === 'light' ? '🌙' : '☀️';
    }

    applyTheme() {
        const savedTheme = localStorage.getItem('theme') || 'dark';
        document.documentElement.setAttribute('data-theme', savedTheme);
        this.themeToggle.textContent = savedTheme === 'light' ? '🌙' : '☀️';
    }

    async scanURL() {
        const url = this.urlInput.value.trim();
        console.log('Scanning URL:', url);
        
        if (!this.validateURL(url)) {
            this.showError('Please enter a valid URL');
            return;
        }

        this.showLoading();
        
        const domain = this.extractDomain(url);
        const localResult = this.runLocalChecks(url, domain);
        console.log('Local checks:', localResult);
        
        let apiResults = [{status: 'rejected'}, {status: 'rejected'}]; // default
        try {
            apiResults = await Promise.allSettled([
                this.checkDangerousDomains(domain),
                this.checkPhishark(url)
            ]);
            console.log('API results:', apiResults);
        } catch (apiError) {
            console.warn('API scan failed, using local only:', apiError);
        }

        const finalScore = this.calculateFinalScore(localResult, apiResults);
        this.displayResults(url, domain, finalScore, apiResults);
        
        this.hideLoading();
    }

    validateURL(url) {
        try {
            new URL(url);
            return true;
        } catch {
            return false;
        }
    }

    extractDomain(url) {
        try {
            const parsed = new URL(url);
            return parsed.hostname.toLowerCase();
        } catch {
            return '';
        }
    }

    runLocalChecks(url, domain) {
        let score = 100;
        const issues = [];

        // Check HTTPS
        if (!url.startsWith('https://')) {
            score -= 25;
            issues.push('No HTTPS encryption');
        }

        // Check IP address
        if (/^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/.test(domain)) {
            score -= 40;
            issues.push('IP-based URL detected');
        }

        // Check suspicious keywords
        const suspiciousKeywords = ['login', 'verify', 'secure', 'bank', 'free', 'bonus', 'account', 'payment', 'update'];
        const hasSuspiciousKeywords = suspiciousKeywords.some(keyword => 
            domain.includes(keyword) || url.toLowerCase().includes(keyword)
        );
        if (hasSuspiciousKeywords) {
            score -= 30;
            issues.push('Suspicious keywords detected');
        }

        // Check domain length
        if (domain.length > 50) {
            score -= 15;
            issues.push('Extremely long domain');
        }

        // Check hyphen abuse
        const hyphenCount = (domain.match(/-/g) || []).length;
        if (hyphenCount > 3) {
            score -= 20;
            issues.push('Hyphen abuse detected');
        }

        return { score: Math.max(0, score), issues };
    }

    async checkDangerousDomains(domain) {
        try {
            const response = await fetch(`https://dangerous.domains/api/v1/${domain}`, {
                method: 'GET',
                headers: { 'User-Agent': 'FNF-AI-Scanner/1.0' }
            });
            const data = await response.json();
            return data.dangerous || false;
        } catch {
            return false; // API unavailable
        }
    }

    async checkPhishark(url) {
        try {
            const response = await fetch('https://api.phishark.net/api/check-url', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'FNF-AI-Scanner/1.0'
                },
                body: JSON.stringify({ url })
            });
            const data = await response.json();
            return data.is_phishing || false;
        } catch {
            return false; // API unavailable
        }
    }

    calculateFinalScore(localScore, apiResults) {
        let finalScore = localScore.score;

        // API penalties
        const dangerousDomainsResult = apiResults[0];
        const phisharkResult = apiResults[1];

        if (dangerousDomainsResult.status === 'fulfilled' && dangerousDomainsResult.value) {
            finalScore -= 50;
        }

        if (phisharkResult.status === 'fulfilled' && phisharkResult.value) {
            finalScore -= 40;
        }

        return Math.max(0, Math.round(finalScore));
    }

    getStatus(score) {
        if (score >= 80) return { badge: 'status-safe', icon: '✅', label: 'Safe' };
        if (score >= 50) return { badge: 'status-suspicious', icon: '⚠️', label: 'Suspicious' };
        return { badge: 'status-dangerous', icon: '🚫', label: 'Dangerous' };
    }

    displayResults(url, domain, score, apiResults) {
        this.resultsSection.classList.remove('hidden');

        // Status
        const status = this.getStatus(score);
        document.getElementById('safetyStatus').textContent = status.icon + ' ' + status.label;
        document.getElementById('safetyStatus').className = `status-badge ${status.badge}`;
        document.getElementById('statusTitle').textContent = status.label;

        // Score
        const scoreBar = document.getElementById('scoreBar');
        const scoreValue = document.getElementById('scoreValue');
        scoreValue.textContent = score;
        scoreBar.style.width = score + '%';
        scoreBar.className = score < 50 ? 'progress-bar danger' : 'progress-bar';

        // Threats
        const localResult = this.runLocalChecks(url, domain);
        const localIssues = localResult.issues || [];
        const apiIssues = [];
        
        const dangerousDomainsResult = apiResults[0];
        if (dangerousDomainsResult.status === 'fulfilled' && dangerousDomainsResult.value) {
            apiIssues.push('Domain flagged in security database');
        }

        const phisharkResult = apiResults[1];
        if (phisharkResult.status === 'fulfilled' && phisharkResult.value) {
            apiIssues.push('Phishing URL detected');
        }

        const allIssues = [...localIssues, ...apiIssues];
        const threatList = document.getElementById('threatList');
        
        if (allIssues.length === 0) {
            threatList.innerHTML = '<li class="threat-none">No threats detected 🛡️</li>';
        } else {
            threatList.innerHTML = allIssues.map(issue => `<li>${issue}</li>`).join('');
        }

        // Domain Info
        const protocol = url.startsWith('https://') ? 'HTTPS' : 'HTTP';
        const domainLength = domain.length;
        const suspiciousKeywords = localIssues.filter(issue => 
            issue.includes('keywords') || issue.includes('Hyphen')
        );
        
        document.getElementById('domainInfo').innerHTML = `
            <div class="domain-info-item">
                <span>Protocol:</span>
                <span style="color: ${protocol === 'HTTPS' ? 'var(--neon-green)' : 'var(--neon-orange)'}">${protocol}</span>
            </div>
            <div class="domain-info-item">
                <span>Domain:</span>
                <span>${domain}</span>
            </div>
            <div class="domain-info-item">
                <span>Length:</span>
                <span>${domainLength} characters</span>
            </div>
            <div class="domain-info-item">
                <span>Suspicious Keywords:</span>
                <span>${suspiciousKeywords.length > 0 ? suspiciousKeywords.join(', ') : 'None'}</span>
            </div>
        `;

        // Advice
        const adviceList = document.getElementById('adviceList');
        const advice = this.getSafetyAdvice(status.label, allIssues);
        adviceList.innerHTML = advice.map(item => `<li>• ${item}</li>`).join('');
    }

    getSafetyAdvice(status, issues) {
        const adviceMap = {
            'Safe': [
                'Website appears secure',
                'HTTPS encryption detected',
                'No known threats found',
                'Safe to visit'
            ],
            'Suspicious': [
                'Proceed with caution',
                'Verify domain authenticity before entering data',
                'Enable browser phishing protection',
                'Check for spelling mistakes in URL'
            ],
            'Dangerous': [
                'AVOID entering personal data',
                'Potential phishing or malware site',
                'Use official websites only',
                'Report to security services'
            ]
        };

        return adviceMap[status];
    }

    showLoading() {
        this.loadingIndicator.classList.remove('hidden');
        this.resultsSection.classList.add('hidden');
        this.scanBtn.disabled = true;
        this.scanBtn.textContent = 'Scanning...';
    }

    hideLoading() {
        this.loadingIndicator.classList.add('hidden');
        this.scanBtn.disabled = false;
        this.scanBtn.textContent = '🔍 Scan URL';
    }

    showError(message) {
        console.error('Error:', message);
        // Don't block UI with alert - show in console only for better UX
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = 'position:fixed;top:20px;right:20px;background:rgba(255,68,68,0.9);color:white;padding:15px;border-radius:10px;z-index:10000;max-width:300px;';
        errorDiv.textContent = message;
        document.body.appendChild(errorDiv);
        setTimeout(() => errorDiv.remove(), 5000);
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ThreatEngine();
});
