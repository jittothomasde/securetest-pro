const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Initialize SQLite database
const db = new sqlite3.Database(':memory:');

db.serialize(() => {
  db.run("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT, password TEXT)");
  db.run("CREATE TABLE IF NOT EXISTS submissions (id INTEGER PRIMARY KEY, name TEXT, email TEXT, message TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");
  
  // Insert sample user
  db.run("INSERT INTO users (username, password) VALUES (?, ?)", ["admin", "password123"]);
});

// Fuzzing test data generators
const fuzzingData = {
  sqlInjection: [
    "' OR '1'='1",
    "' OR 1=1--",
    "'; DROP TABLE users;--",
    "' UNION SELECT username, password FROM users--",
    "admin'--"
  ],
  xss: [
    "<script>alert('XSS')</script>",
    "<img src=x onerror=alert('XSS')>",
    "<svg onload=alert('XSS')>",
    "javascript:alert('XSS')",
    "<body onload=alert('XSS')>"
  ],
  bufferOverflow: [
    "A".repeat(10000),
    "B".repeat(50000),
    "C".repeat(100000)
  ],
  specialChars: [
    "!@#$%^&*()",
    "null\0byte",
    "../../etc/passwd",
    "<>\"'&"
  ],
  randomStrings: [
    "random123",
    "test@test.com",
    "verylongstringverylongstring",
    "1234567890"
  ]
};

// API Routes

// Login endpoint
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  
  // Basic validation
  if (!username || !password) {
    return res.status(400).json({ 
      success: false, 
      message: 'Username and password are required' 
    });
  }
  
  // Check credentials (vulnerable implementation for testing)
  const query = `SELECT * FROM users WHERE username = '${username}' AND password = '${password}'`;
  
  db.get(query, (err, row) => {
    if (err) {
      return res.status(500).json({ 
        success: false, 
        message: 'Database error',
        error: err.message 
      });
    }
    
    if (row) {
      res.json({ 
        success: true, 
        message: 'Login successful',
        user: { username: row.username }
      });
    } else {
      res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }
  });
});

// Submit form endpoint
app.post('/submit', (req, res) => {
  const { name, email, message } = req.body;
  
  // Basic validation
  if (!name || !email || !message) {
    return res.status(400).json({ 
      success: false, 
      message: 'All fields are required' 
    });
  }
  
  // Store submission (vulnerable to XSS for testing)
  const query = `INSERT INTO submissions (name, email, message) VALUES (?, ?, ?)`;
  
  db.run(query, [name, email, message], function(err) {
    if (err) {
      return res.status(500).json({ 
        success: false, 
        message: 'Failed to save submission',
        error: err.message 
      });
    }
    
    res.json({ 
      success: true, 
      message: 'Form submitted successfully',
      submissionId: this.lastID 
    });
  });
});

// Fuzz testing endpoint
app.get('/fuzz-test', async (req, res) => {
  const results = {
    loginTests: [],
    submitTests: [],
    vulnerabilities: [],
    summary: {
      totalTests: 0,
      passed: 0,
      failed: 0,
      vulnerabilitiesFound: 0
    }
  };

  // Test login endpoint
  for (const category in fuzzingData) {
    for (const testInput of fuzzingData[category]) {
      try {
        const response = await fetch(`http://localhost:${PORT}/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            username: testInput,
            password: testInput
          })
        });
        
        const data = await response.json();
        
        const testResult = {
          category,
          input: testInput,
          status: response.status,
          response: data,
          vulnerable: false
        };
        
        // Check for vulnerabilities
        if (category === 'sqlInjection' && data.success) {
          testResult.vulnerable = true;
          results.vulnerabilities.push({
            type: 'SQL Injection',
            endpoint: '/login',
            input: testInput,
            severity: 'High',
            suggestion: 'Use parameterized queries and input validation'
          });
        }
        
        if (category === 'xss' && (JSON.stringify(data).includes('<script>') || data.message?.includes('<script>'))) {
          testResult.vulnerable = true;
          results.vulnerabilities.push({
            type: 'XSS',
            endpoint: '/login',
            input: testInput,
            severity: 'Medium',
            suggestion: 'Sanitize user inputs and implement Content Security Policy'
          });
        }
        
        results.loginTests.push(testResult);
        results.summary.totalTests++;
        
        if (testResult.vulnerable) {
          results.summary.failed++;
          results.summary.vulnerabilitiesFound++;
        } else {
          results.summary.passed++;
        }
        
      } catch (error) {
        results.loginTests.push({
          category,
          input: testInput,
          error: error.message,
          vulnerable: true
        });
        results.summary.totalTests++;
        results.summary.failed++;
        results.summary.vulnerabilitiesFound++;
      }
    }
  }

  // Test submit endpoint
  for (const category in fuzzingData) {
    for (const testInput of fuzzingData[category]) {
      try {
        const response = await fetch(`http://localhost:${PORT}/submit`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: testInput,
            email: testInput + '@test.com',
            message: testInput
          })
        });
        
        const data = await response.json();
        
        const testResult = {
          category,
          input: testInput,
          status: response.status,
          response: data,
          vulnerable: false
        };
        
        // Check for XSS vulnerabilities in response
        if (category === 'xss' && (JSON.stringify(data).includes('<script>') || data.message?.includes('<script>'))) {
          testResult.vulnerable = true;
          results.vulnerabilities.push({
            type: 'XSS',
            endpoint: '/submit',
            input: testInput,
            severity: 'Medium',
            suggestion: 'Sanitize user inputs and implement output encoding'
          });
        }
        
        results.submitTests.push(testResult);
        results.summary.totalTests++;
        
        if (testResult.vulnerable) {
          results.summary.failed++;
          results.summary.vulnerabilitiesFound++;
        } else {
          results.summary.passed++;
        }
        
      } catch (error) {
        results.submitTests.push({
          category,
          input: testInput,
          error: error.message,
          vulnerable: true
        });
        results.summary.totalTests++;
        results.summary.failed++;
        results.summary.vulnerabilitiesFound++;
      }
    }
  }

  res.json(results);
});

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});