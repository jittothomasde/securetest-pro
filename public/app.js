class FuzzTestingApp {
    constructor() {
        this.baseUrl = window.location.origin;
        this.initEventListeners();
    }

    initEventListeners() {
        // Login form
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        // Submit form
        document.getElementById('submitForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleSubmit();
        });

        // Fuzz test button
        document.getElementById('runFuzzTest').addEventListener('click', () => {
            this.runFuzzTest();
        });
    }

    async handleLogin() {
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const resultDiv = document.getElementById('loginResult');

        try {
            const response = await fetch(`${this.baseUrl}/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (data.success) {
                resultDiv.innerHTML = this.createAlert('Login successful!', 'success');
            } else {
                resultDiv.innerHTML = this.createAlert(data.message || 'Login failed!', 'danger');
            }
        } catch (error) {
            resultDiv.innerHTML = this.createAlert('Error during login: ' + error.message, 'danger');
        }
    }

    async handleSubmit() {
        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;
        const message = document.getElementById('message').value;
        const resultDiv = document.getElementById('submitResult');

        try {
            const response = await fetch(`${this.baseUrl}/submit`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name, email, message })
            });

            const data = await response.json();

            if (data.success) {
                resultDiv.innerHTML = this.createAlert('Form submitted successfully!', 'success');
            } else {
                resultDiv.innerHTML = this.createAlert(data.message || 'Submission failed!', 'danger');
            }
        } catch (error) {
            resultDiv.innerHTML = this.createAlert('Error during submission: ' + error.message, 'danger');
        }
    }

    async runFuzzTest() {
        const resultsDiv = document.getElementById('fuzzResults');
        resultsDiv.innerHTML = `
            <div class="loading-container">
                <div class="spinner-custom"></div>
                <h5 class="text-primary">Running Security Analysis...</h5>
                <p class="text-muted">Performing comprehensive vulnerability assessment on your endpoints</p>
                <div class="progress mt-3" style="height: 8px;">
                    <div class="progress-bar progress-bar-striped progress-bar-animated bg-primary" 
                         role="progressbar" style="width: 100%"></div>
                </div>
            </div>
        `;

        try {
            const response = await fetch(`${this.baseUrl}/fuzz-test`);
            const data = await response.json();
            this.displayFuzzResults(data);
        } catch (error) {
            resultsDiv.innerHTML = this.createAlert('Error running security analysis: ' + error.message, 'danger');
        }
    }

    displayFuzzResults(results) {
        const resultsDiv = document.getElementById('fuzzResults');
        
        let html = `
            <div class="row">
                <!-- Summary Card -->
                <div class="col-md-12 mb-4">
                    <div class="summary-card">
                        <div class="card-header-custom">
                            <h5><i class="fas fa-chart-bar"></i> Security Assessment Summary</h5>
                        </div>
                        <div class="card-body-custom">
                            <div class="row g-3">
                                <div class="col-md-3 col-6">
                                    <div class="stat-card" style="background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); color: white;">
                                        <div class="stat-number">${results.summary.totalTests}</div>
                                        <div class="stat-label">Total Tests</div>
                                    </div>
                                </div>
                                <div class="col-md-3 col-6">
                                    <div class="stat-card" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white;">
                                        <div class="stat-number">${results.summary.passed}</div>
                                        <div class="stat-label">Passed</div>
                                    </div>
                                </div>
                                <div class="col-md-3 col-6">
                                    <div class="stat-card" style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white;">
                                        <div class="stat-number">${results.summary.failed}</div>
                                        <div class="stat-label">Failed</div>
                                    </div>
                                </div>
                                <div class="col-md-3 col-6">
                                    <div class="stat-card" style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: white;">
                                        <div class="stat-number">${results.summary.vulnerabilitiesFound}</div>
                                        <div class="stat-label">Vulnerabilities</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Vulnerabilities Section
        if (results.vulnerabilities.length > 0) {
            html += `
                <div class="row mb-4">
                    <div class="col-12">
                        <div class="vulnerability-card">
                            <div class="card-header-custom" style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white;">
                                <h5><i class="fas fa-exclamation-triangle"></i> Critical Security Vulnerabilities Detected</h5>
                            </div>
                            <div class="card-body-custom">
            `;

            results.vulnerabilities.forEach((vuln, index) => {
                html += `
                    <div class="alert alert-danger border-0 shadow-sm mb-3">
                        <div class="d-flex align-items-start">
                            <div class="flex-shrink-0">
                                <i class="fas fa-exclamation-triangle text-danger fs-4"></i>
                            </div>
                            <div class="flex-grow-1 ms-3">
                                <h6 class="alert-heading mb-2">${vuln.type} - ${vuln.severity} Severity</h6>
                                <p class="mb-2"><strong>Endpoint:</strong> <code class="bg-dark text-light px-2 py-1 rounded">${vuln.endpoint}</code></p>
                                <p class="mb-2"><strong>Malicious Input:</strong> <code class="bg-warning text-dark px-2 py-1 rounded">${this.escapeHtml(vuln.input)}</code></p>
                                <div class="mt-3 p-3 bg-light rounded">
                                    <i class="fas fa-lightbulb text-warning me-2"></i>
                                    <strong>Recommendation:</strong> ${vuln.suggestion}
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            });

            html += `
                            </div>
                        </div>
                    </div>
                </div>
            `;
        } else {
            html += `
                <div class="alert alert-success border-0 shadow-sm mb-4">
                    <div class="d-flex align-items-center">
                        <i class="fas fa-check-circle text-success fs-4 me-3"></i>
                        <div>
                            <h6 class="alert-heading mb-1">Security Assessment Complete</h6>
                            <p class="mb-0">No critical vulnerabilities detected. Your application appears to be secure against common attack vectors.</p>
                        </div>
                    </div>
                </div>
            `;
        }

        // Detailed Results
        html += `
            <div class="row">
                <div class="col-md-6 mb-4">
                    <div class="section-card">
                        <div class="card-header-custom">
                            <h5><i class="fas fa-sign-in-alt"></i> Authentication Endpoint Analysis</h5>
                        </div>
                        <div class="card-body-custom">
        `;

        results.loginTests.forEach(test => {
            const testClass = test.vulnerable ? 'vulnerable' : 'safe';
            const badgeClass = test.vulnerable ? 'danger' : 'success';
            const iconClass = test.vulnerable ? 'fas fa-exclamation-triangle' : 'fas fa-check-circle';
            
            html += `
                <div class="test-result ${testClass}">
                    <div class="d-flex justify-content-between align-items-start mb-2">
                        <strong class="text-primary">${test.category}</strong>
                        <span class="badge bg-${badgeClass}">
                            <i class="${iconClass}"></i>
                            ${test.vulnerable ? 'VULNERABLE' : 'SECURE'}
                        </span>
                    </div>
                    <p class="mb-2 text-muted">${this.escapeHtml(test.input.substring(0, 80))}${test.input.length > 80 ? '...' : ''}</p>
                    <small class="text-secondary">
                        <i class="fas fa-info-circle"></i> Status: ${test.status || 'Error'}
                    </small>
                </div>
            `;
        });

        html += `
                        </div>
                    </div>
                </div>
                <div class="col-md-6 mb-4">
                    <div class="section-card">
                        <div class="card-header-custom">
                            <h5><i class="fas fa-envelope"></i> Contact Form Analysis</h5>
                        </div>
                        <div class="card-body-custom">
        `;

        results.submitTests.forEach(test => {
            const testClass = test.vulnerable ? 'vulnerable' : 'safe';
            const badgeClass = test.vulnerable ? 'danger' : 'success';
            const iconClass = test.vulnerable ? 'fas fa-exclamation-triangle' : 'fas fa-check-circle';
            
            html += `
                <div class="test-result ${testClass}">
                    <div class="d-flex justify-content-between align-items-start mb-2">
                        <strong class="text-primary">${test.category}</strong>
                        <span class="badge bg-${badgeClass}">
                            <i class="${iconClass}"></i>
                            ${test.vulnerable ? 'VULNERABLE' : 'SECURE'}
                        </span>
                    </div>
                    <p class="mb-2 text-muted">${this.escapeHtml(test.input.substring(0, 80))}${test.input.length > 80 ? '...' : ''}</p>
                    <small class="text-secondary">
                        <i class="fas fa-info-circle"></i> Status: ${test.status || 'Error'}
                    </small>
                </div>
            `;
        });

        html += `
                        </div>
                    </div>
                </div>
            </div>
        `;

        resultsDiv.innerHTML = html;
    }

    createAlert(message, type) {
        const iconMap = {
            success: 'fas fa-check-circle',
            danger: 'fas fa-exclamation-triangle',
            warning: 'fas fa-exclamation-circle',
            info: 'fas fa-info-circle'
        };
        
        const icon = iconMap[type] || 'fas fa-info-circle';
        
        return `
            <div class="alert alert-${type} alert-dismissible fade show border-0 shadow-sm" role="alert">
                <div class="d-flex align-items-center">
                    <i class="${icon} me-3 fs-5"></i>
                    <div class="flex-grow-1">${message}</div>
                    <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
                </div>
            </div>
        `;
    }

    escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
}

// Initialize the application when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new FuzzTestingApp();
});