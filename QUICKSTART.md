# 🚀 Quick Start Guide

## Step 1: Install Dependencies
```bash
npm install
```

## Step 2: Setup Environment Variables
1. Copy `.env.example` to `.env`:
   ```bash
   copy .env.example .env
   ```
   
2. Edit `.env` and add your details:
   ```
   GEMINI_API_KEY=your-actual-key-from-https://ai.google.dev/
   ADMIN_PASSWORD=create-a-strong-password
   ADMIN_TOKEN=any-random-secret-string
   PORT=3000
   ```

## Step 3: Start the Secure Server
```bash
npm start
```

You should see:
```
🔐 Secure API Server running on http://localhost:3000
```

## Step 4: Open the Frontend
Open `index.html` in your web browser (or use Live Server)

## Step 5: Test It Out

### As a Regular User:
1. The chat works automatically with the default API key
2. Your data stays safe (API key never shown)
3. Try asking the AI a question!

### As an Admin:
1. Click the 🔑 (Key) icon in the top navigation
2. Enter your admin password (from `.env`)
3. Manage user API keys and rate limits

---

## 🔒 What's Protected?

When you open DevTools (F12):
- ❌ No API keys in Network tab
- ❌ No API keys in localStorage
- ❌ No API keys in sessionStorage
- ✅ Admin token only in sessionStorage (cleared on close)

---

## ⚡ Common Tasks

### Add API Key for a Specific User
Use the browser:
1. Click 🔑 → Enter admin password
2. Select "Set User API Key"
3. Enter User ID, API Key, and rate limit

Or use CLI:
```bash
node admin-cli.js set-key user_123 sk-abc... 100
```

### View All Users
```bash
node admin-cli.js list-keys
```

### Change Admin Password
Edit `.env` and change `ADMIN_PASSWORD`, then restart server:
```bash
npm start
```

---

## 🛠️ Troubleshooting

| Problem | Solution |
|---------|----------|
| "Cannot find module" | Run `npm install` |
| "Connection error" | Make sure `npm start` is running |
| "API key not found" | Add `GEMINI_API_KEY` to `.env` |
| "Admin login fails" | Check `ADMIN_PASSWORD` in `.env` |

---

## 📚 Next Steps

1. Read `README.md` for detailed info
2. Check `server.js` to understand the architecture
3. Review `SECURITY_IMPLEMENTATION.md` for security details
4. Deploy to production when ready

---

**Your app is now secure! 🛡️**
