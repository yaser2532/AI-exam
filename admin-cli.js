#!/usr/bin/env node
/**
 * Admin CLI Utility for managing the AI Exam Companion
 * Usage: node admin-cli.js <command> [options]
 */

const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));
require('dotenv').config();

const API_URL = process.env.API_URL || 'http://localhost:3000';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

let adminToken = null;

async function login() {
    try {
        const response = await fetch(`${API_URL}/admin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: ADMIN_PASSWORD })
        });

        const data = await response.json();
        if (data.success) {
            adminToken = data.token;
            console.log('✅ Admin authenticated');
            return true;
        } else {
            console.error('❌ Auth failed:', data.message);
            return false;
        }
    } catch (error) {
        console.error('❌ Connection error:', error.message);
        return false;
    }
}

async function setApiKey(userId, apiKey, rateLimit = 100) {
    if (!adminToken && !await login()) return;

    try {
        const response = await fetch(`${API_URL}/admin/set-api-key`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-admin-token': adminToken
            },
            body: JSON.stringify({ userId, apiKey, rateLimit })
        });

        const data = await response.json();
        if (data.success) {
            console.log(`✅ API key set for ${userId}`);
            console.log(`   Rate limit: ${rateLimit} requests per 15 minutes`);
        } else {
            console.error('❌ Error:', data.message);
        }
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

async function listApiKeys() {
    if (!adminToken && !await login()) return;

    try {
        const response = await fetch(`${API_URL}/admin/api-keys`, {
            method: 'GET',
            headers: { 'x-admin-token': adminToken }
        });

        const data = await response.json();
        if (data.success) {
            console.log('\n📊 User API Keys:\n');
            if (data.keys.length === 0) {
                console.log('No custom keys set. Using default API key for all users.');
            } else {
                data.keys.forEach(key => {
                    console.log(`  User ID: ${key.userId}`);
                    console.log(`  Created: ${new Date(key.createdAt).toLocaleString()}`);
                    console.log(`  Usage: ${key.usageCount}/${key.rateLimit}`);
                    console.log('  ---');
                });
            }
        } else {
            console.error('❌ Error:', data.message);
        }
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

// CLI Commands
const args = process.argv.slice(2);
const command = args[0];

(async () => {
    switch (command) {
        case 'set-key':
            const userId = args[1];
            const apiKey = args[2];
            const rateLimit = parseInt(args[3]) || 100;
            if (!userId || !apiKey) {
                console.log('Usage: node admin-cli.js set-key <userId> <apiKey> [rateLimit]');
            } else {
                await setApiKey(userId, apiKey, rateLimit);
            }
            break;

        case 'list-keys':
            await listApiKeys();
            break;

        case 'help':
        default:
            console.log(`
Admin CLI for AI Exam Companion

Commands:
  list-keys              - Show all user API keys and usage
  set-key <uid> <key>    - Set API key for a user
    [rateLimit]          - Optional: requests per 15 minutes (default: 100)
  help                   - Show this help message

Examples:
  node admin-cli.js list-keys
  node admin-cli.js set-key user_123 sk-abc... 50
  node admin-cli.js set-key alice@example.com sk-xyz...

Environment:
  Set ADMIN_PASSWORD in .env for authentication
  Set API_URL in .env (default: http://localhost:3000)
            `);
    }
})();
