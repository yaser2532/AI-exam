# 🔐 AI Exam Companion - Secure Setup Guide

## Overview
This application now uses a **secure backend server** to manage API keys. API keys are:
- ✅ **Never exposed** in browser DevTools/Inspect Mode
- ✅ **Only stored** on the secure server (not in localStorage)
- ✅ **Admin-protected** with password authentication
- ✅ **Rate-limited** per user for security
- ✅ **Session-based** tokens that expire on browser close

---

## 🚀 Installation & Setup

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Set Environment Variables
Create a `.env` file in the project root:

```
GEMINI_API_KEY=your-actual-gemini-api-key-here
ADMIN_PASSWORD=your-secure-admin-password-here
ADMIN_TOKEN=your-secret-token-generation-key
PORT=3000
```

**⚠️ IMPORTANT:**
- Replace `your-actual-gemini-api-key-here` with your real Gemini API key
- Set a strong `ADMIN_PASSWORD` (not "admin123")
- Keep `ADMIN_TOKEN` secret

### Step 3: Start the Backend Server
```bash
npm start
```

The server will run on `http://localhost:3000`

---

## 🎯 How It Works

### For Regular Users
1. Open `index.html` in your browser
2. Chat with the AI Assistant - requests go through the **secure backend**
3. Your data is safe, and API keys are **never visible**

### For Admins
1. Click the **🔑 (Key Icon)** in the navigation bar
2. Enter the **Admin Password**
3. You get a secure **session token** (valid for 24 hours)
4. Manage user API keys and rate limits:
   - **View all API keys**
   - **Set custom API keys** per user
   - **Configure rate limits** (requests per 15 minutes)

---

## 🔒 Security Features

### 1. Backend API Proxy
- All requests go through your backend server
- API keys are **never sent** to the browser
- Uses environment variables (not exposed to client)

### 2. Session-Based Admin Auth
- Admin tokens stored in `sessionStorage` (cleared on browser close)
- Tokens expire after 24 hours
- NOT accessible via browser DevTools

### 3. Rate Limiting
- Global: 100 requests per 15 minutes per IP
- API calls: 10 requests per minute (strict)
- Custom limits per user (set by admin)

### 4. CORS Protection
- Only trusted origins can access the API
- Configure in `server.js` if needed

---

## 📋 API Endpoints

### Admin Endpoints (Require Admin Token)

#### Login
```
POST /admin/login
Body: { "password": "admin123" }
Response: { "token": "admin_...", "success": true }
```

#### Set User API Key
```
POST /admin/set-api-key
Headers: { "x-admin-token": "admin_token_here" }
Body: { 
  "userId": "user_123",
  "apiKey": "new-api-key",
  "rateLimit": 100
}
```

#### View All API Keys
```
GET /admin/api-keys
Headers: { "x-admin-token": "admin_token_here" }
```

### Public Endpoint (Rate Limited)

#### Chat API
```
POST /api/chat
Body: {
  "userId": "user_123",
  "message": "user message",
  "context": "system context"
}
Response: {
  "success": true,
  "response": "AI response text",
  "usageRemaining": 87
}
```

---

## 🛡️ Best Practices

1. **Change the Default Admin Password**
   - Edit `.env` file before deploying
   - Use a strong, unique password

2. **Rotate API Keys Regularly**
   - Update `GEMINI_API_KEY` in `.env` periodically
   - Delete old API keys from the server

3. **Monitor Usage**
   - Check request logs for suspicious activity
   - Adjust rate limits if needed

4. **Use HTTPS in Production**
   - Set up SSL/TLS certificates
   - Update CORS origin URLs to use `https://`

5. **Backup Environment Variables**
   - Store `.env` securely (not in Git)
   - Keep a backup in a secure vault

---

## 📊 Production Deployment

### For Production:
1. Use a database (MongoDB/PostgreSQL) instead of in-memory storage
2. Set `NODE_ENV=production`
3. Use reverse proxy (Nginx) with SSL/TLS
4. Deploy on Heroku, AWS, or Azure
5. Update CORS origins to your domain

### Example `.env` for Production:
```
GEMINI_API_KEY=sk-xxx...
ADMIN_PASSWORD=super_secure_password_123!
ADMIN_TOKEN=token_secret_key_here
PORT=3000
NODE_ENV=production
```

---

## 🐛 Troubleshooting

**Q: "Connection error: Is the server running?"**
- A: Make sure `npm start` is running in the terminal
- Check that `http://localhost:3000` is accessible

**Q: "Admin login not working"**
- A: Verify the admin password in `.env` file
- Check server console for errors

**Q: "API key not found" error**
- A: Set the `GEMINI_API_KEY` environment variable
- Restart the server after changing `.env`

**Q: Rate limit exceeded**
- A: Wait 15 minutes or ask admin to increase rate limit
- Admin can set higher limits with `/admin/set-api-key`

---

## 📝 Environment Variables Reference

| Variable | Default | Description |
|----------|---------|-------------|
| `GEMINI_API_KEY` | None | Your Google Gemini API key |
| `ADMIN_PASSWORD` | admin123 | Admin login password (⚠️ Change this!) |
| `ADMIN_TOKEN` | token-secret | Secret for token generation |
| `PORT` | 3000 | Server port |

---

## 🎓 File Structure

```
AI-exam/
├── index.html          # Frontend (never sees API keys)
├── script4.js          # Client script (uses backend)
├── style4.css          # Styling
├── server.js           # 🔐 Secure backend (stores API keys)
├── package.json        # Dependencies
├── .env                # 🔐 Environment variables (never commit!)
└── README.md           # This file
```

---

## ✅ What's Secure Now

- ✅ API keys are NOT in localStorage
- ✅ API keys are NOT visible in browser Inspector
- ✅ API keys are NOT in Network tab when making requests
- ✅ Admin tokens are session-only (cleared on close)
- ✅ Rate limiting prevents abuse
- ✅ Each user can have custom rate limits

---

## 🔗 Resources

- [Gemini API Docs](https://ai.google.dev/docs)
- [Express.js Security](https://expressjs.com/en/advanced/best-practice-security.html)
- [OWASP Security Guidelines](https://owasp.org/)

---

**Happy studying! 🎓**
