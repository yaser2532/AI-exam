// Secure Backend Server for API Key Management
// Run with: node server.js

const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

const app = express();
const PORT = process.env.PORT || 3000;

// ===== CONFIGURATION =====
const DEFAULT_API_KEY = process.env.GEMINI_API_KEY || 'your-default-api-key-here';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123'; // Change this!
const ADMIN_TOKEN_SECRET = process.env.ADMIN_TOKEN || 'your-secret-token-key';

app.use(express.json());
app.use(cors({
    origin: ['http://localhost:3000', 'http://localhost:5000', 'http://127.0.0.1:3000'],
    credentials: true
}));

// ===== RATE LIMITING =====
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.'
});

const strictLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 10, // limit to 10 requests per minute for API calls
    message: 'API rate limit exceeded. Please wait before making another request.'
});

app.use('/api/', limiter);

// ===== AUTHENTICATION =====
let adminTokens = new Set(); // In-memory token store (use Redis for production)
let userApiKeys = new Map(); // Store user custom API keys with usage tracking

function generateToken() {
    return 'admin_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
}

// Login endpoint (admin only)
app.post('/admin/login', (req, res) => {
    const { password } = req.body;
    
    if (password === ADMIN_PASSWORD) {
        const token = generateToken();
        adminTokens.add(token);
        
        // Token expires in 24 hours (stored client-side only, never in localStorage inspect)
        setTimeout(() => adminTokens.delete(token), 24 * 60 * 60 * 1000);
        
        res.json({ 
            success: true, 
            token, 
            message: 'Admin logged in successfully',
            expiresIn: '24 hours'
        });
    } else {
        res.status(401).json({ success: false, message: 'Invalid password' });
    }
});

// Middleware to check admin token
function requireAdmin(req, res, next) {
    const token = req.headers['x-admin-token'] || req.query.adminToken;
    
    if (!token || !adminTokens.has(token)) {
        return res.status(401).json({ success: false, message: 'Unauthorized: Admin access required' });
    }
    next();
}

// Set custom API key (admin only)
app.post('/admin/set-api-key', requireAdmin, (req, res) => {
    const { userId, apiKey, rateLimit: userRateLimit } = req.body;
    
    if (!userId || !apiKey) {
        return res.status(400).json({ success: false, message: 'Missing userId or apiKey' });
    }
    
    userApiKeys.set(userId, {
        key: apiKey,
        rateLimit: userRateLimit || 100,
        usageCount: 0,
        createdAt: new Date()
    });
    
    res.json({ 
        success: true, 
        message: `API key set for user ${userId}`,
        rateLimit: userRateLimit || 100
    });
});

// Get API key info (admin only)
app.get('/admin/api-keys', requireAdmin, (req, res) => {
    const keys = Array.from(userApiKeys.entries()).map(([userId, data]) => ({
        userId,
        createdAt: data.createdAt,
        usageCount: data.usageCount,
        rateLimit: data.rateLimit
    }));
    
    res.json({ success: true, keys });
});

// ===== CHAT API (Proxied through backend) =====
app.post('/api/chat', strictLimiter, async (req, res) => {
    const { userId, message, context } = req.body;
    
    if (!userId || !message) {
        return res.status(400).json({ success: false, message: 'Missing userId or message' });
    }

    // Get API key (use custom key if set, otherwise use default)
    let apiKey = DEFAULT_API_KEY;
    let userKeyData = null;
    
    if (userApiKeys.has(userId)) {
        userKeyData = userApiKeys.get(userId);
        apiKey = userKeyData.key;
        
        // Check rate limit
        if (userKeyData.usageCount >= userKeyData.rateLimit) {
            return res.status(429).json({ 
                success: false, 
                message: `Rate limit exceeded. Limit: ${userKeyData.rateLimit}` 
            });
        }
        
        // Increment usage count
        userKeyData.usageCount++;
        userApiKeys.set(userId, userKeyData);
    }

    if (!apiKey || apiKey === 'your-default-api-key-here') {
        return res.status(500).json({ 
            success: false, 
            message: 'Server not configured with API key. Contact admin.' 
        });
    }

    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{
                        parts: [{ 
                            text: `${context}\n\nUser Query: ${message}` 
                        }]
                    }]
                })
            }
        );

        const data = await response.json();
        
        if (data.error) {
            res.status(400).json({ 
                success: false, 
                message: data.error.message 
            });
        } else {
            res.json({ 
                success: true, 
                response: data.candidates[0].content.parts[0].text,
                usageRemaining: userKeyData ? userKeyData.rateLimit - userKeyData.usageCount : 'unlimited'
            });
        }

    } catch (error) {
        console.error('API Error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error communicating with Gemini API' 
        });
    }
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date() });
});

// Start server
app.listen(PORT, () => {
    console.log(`🔐 Secure API Server running on http://localhost:${PORT}`);
    console.log('⚠️  IMPORTANT: Set environment variables:');
    console.log('   - GEMINI_API_KEY (your default Gemini API key)');
    console.log('   - ADMIN_PASSWORD (change from default)');
    console.log('   - ADMIN_TOKEN (secret key for token generation)');
});
