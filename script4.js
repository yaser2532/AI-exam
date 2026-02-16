document.addEventListener('DOMContentLoaded', () => {
    // 1. User Identity & Local Storage Setup
    let userId = localStorage.getItem('examApp_userId');
    if (!userId) {
        userId = 'user_' + Math.floor(Math.random() * 1000000);
        localStorage.setItem('examApp_userId', userId);
    }
    document.getElementById('user-id-display').textContent = `User: ${userId}`;

    // Data Store Initialization
    let tasks = JSON.parse(localStorage.getItem('examApp_tasks')) || [];
    
    // API Key & Admin Auth Handling
    const apiKeyBtn = document.getElementById('api-key-btn');
    let adminToken = sessionStorage.getItem('adminToken'); // Session only, cleared on browser close
    
    apiKeyBtn.addEventListener('click', () => {
        if (adminToken) {
            // Admin is logged in
            showAdminPanel();
        } else {
            // Request admin login
            const password = prompt("🔐 Enter Admin Password to manage API keys:");
            if (password) {
                loginAdmin(password);
            }
        }
    });

    async function loginAdmin(password) {
        try {
            const response = await fetch('http://localhost:3000/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password })
            });

            const data = await response.json();
            if (data.success) {
                adminToken = data.token;
                sessionStorage.setItem('adminToken', adminToken);
                sessionStorage.removeItem('examApp_apiKey'); // Clear any old API keys from localStorage
                alert("✅ Admin logged in! Token stored securely (session only).");
                showAdminPanel();
            } else {
                alert("❌ Invalid password");
            }
        } catch (error) {
            alert("Connection error: Is the server running on http://localhost:3000?");
            console.error(error);
        }
    }

    function showAdminPanel() {
        const action = prompt(
            "Admin Panel\n\n1. View API Keys\n2. Set User API Key\n3. Logout\n\nEnter action number:",
            "1"
        );

        if (action === "1") {
            fetchApiKeys();
        } else if (action === "2") {
            const targetUserId = prompt("Enter User ID:");
            const newApiKey = prompt("Enter API Key for this user:");
            const rateLimit = parseInt(prompt("Enter rate limit (requests per 15 min):", "100"));
            if (targetUserId && newApiKey) {
                setUserApiKey(targetUserId, newApiKey, rateLimit);
            }
        } else if (action === "3") {
            adminToken = null;
            sessionStorage.removeItem('adminToken');
            alert("Logged out");
        }
    }

    async function fetchApiKeys() {
        try {
            const response = await fetch('http://localhost:3000/admin/api-keys', {
                method: 'GET',
                headers: { 'x-admin-token': adminToken }
            });

            const data = await response.json();
            if (data.success) {
                console.log("API Keys:", data.keys);
                alert("API Keys:\n\n" + JSON.stringify(data.keys, null, 2));
            } else {
                alert("Error: " + data.message);
            }
        } catch (error) {
            alert("Connection error");
            console.error(error);
        }
    }

    async function setUserApiKey(targetUserId, apiKey, rateLimit) {
        try {
            const response = await fetch('http://localhost:3000/admin/set-api-key', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-admin-token': adminToken
                },
                body: JSON.stringify({ userId: targetUserId, apiKey, rateLimit })
            });

            const data = await response.json();
            if (data.success) {
                alert("✅ API key set: " + data.message);
            } else {
                alert("❌ Error: " + data.message);
            }
        } catch (error) {
            alert("Connection error");
            console.error(error);
        }
    }

    // 2. Theme Toggling
    const themeBtn = document.getElementById('theme-toggle');
    const body = document.body;
    
    if (localStorage.getItem('examApp_theme') === 'dark') {
        body.classList.add('dark-mode');
        themeBtn.innerHTML = '<i class="fas fa-sun"></i>';
    }

    themeBtn.addEventListener('click', () => {
        body.classList.toggle('dark-mode');
        const isDark = body.classList.contains('dark-mode');
        themeBtn.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
        localStorage.setItem('examApp_theme', isDark ? 'dark' : 'light');
        updateChartsTheme(isDark);
    });

    // 3. Modal & Task Handling
    const modal = document.getElementById('task-modal');
    const addTaskBtn = document.getElementById('add-task-btn');
    const closeModal = document.querySelector('.close-modal');
    const taskForm = document.getElementById('task-form');

    addTaskBtn.onclick = () => modal.style.display = "block";
    closeModal.onclick = () => modal.style.display = "none";
    window.onclick = (event) => { if (event.target == modal) modal.style.display = "none"; };

    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const topic = document.getElementById('topic-name').value;
        const desc = document.getElementById('topic-desc').value;
        const fileInput = document.getElementById('topic-file');
        const fileName = fileInput.files.length > 0 ? fileInput.files[0].name : "No file";

        const newTask = {
            id: Date.now(),
            topic: topic,
            desc: desc,
            file: fileName,
            score: Math.floor(Math.random() * 40) + 60 
        };

        tasks.push(newTask);
        saveAndRenderTasks();
        modal.style.display = "none";
        taskForm.reset();
        updateCharts();
    });

    function saveAndRenderTasks() {
        localStorage.setItem('examApp_tasks', JSON.stringify(tasks));
        const list = document.getElementById('task-list');
        list.innerHTML = '';

        tasks.forEach(task => {
            const el = document.createElement('div');
            el.className = 'task-card';
            el.innerHTML = `
                <button class="delete-btn" onclick="deleteTask(${task.id})"><i class="fas fa-trash"></i></button>
                <h4>${task.topic}</h4>
                <p>${task.desc}</p>
                <span class="file-badge"><i class="fas fa-file-pdf"></i> ${task.file}</span>
                <div style="margin-top:10px; font-size:0.8rem; color: var(--primary);">
                    Predicted Mastery: ${task.score}%
                </div>
            `;
            list.appendChild(el);
        });
    }

    window.deleteTask = function(id) {
        if(confirm('Delete this study topic?')) {
            tasks = tasks.filter(t => t.id !== id);
            saveAndRenderTasks();
            updateCharts();
        }
    };

    // 4. Analytics (Chart.js)
    let masteryChart, focusChart;

    function initCharts() {
        const ctx1 = document.getElementById('masteryChart').getContext('2d');
        const ctx2 = document.getElementById('focusChart').getContext('2d');

        masteryChart = new Chart(ctx1, {
            type: 'bar',
            data: {
                labels: [],
                datasets: [{
                    label: 'Mastery Score (%)',
                    data: [],
                    backgroundColor: '#6C63FF'
                }]
            },
            options: { responsive: true }
        });

        focusChart = new Chart(ctx2, {
            type: 'doughnut',
            data: {
                labels: ['Completed', 'To Review', 'Weak Areas'],
                datasets: [{
                    data: [30, 50, 20],
                    backgroundColor: ['#00B8D9', '#6C63FF', '#ff4757']
                }]
            },
            options: { responsive: true }
        });

        updateCharts();
    }

    function updateCharts() {
        if(!masteryChart) return;
        masteryChart.data.labels = tasks.map(t => t.topic);
        masteryChart.data.datasets[0].data = tasks.map(t => t.score);
        masteryChart.update();
    }

    function updateChartsTheme(isDark) {
        Chart.defaults.color = isDark ? '#e0e0e0' : '#333';
        if(masteryChart) masteryChart.update();
        if(focusChart) focusChart.update();
    }

    // 5. AI Chat Logic (Gemini 2.0 Flash)
    const chatInput = document.getElementById('user-input');
    const sendBtn = document.getElementById('send-btn');
    const chatBox = document.getElementById('chat-box');

    function addMessage(text, isUser = false) {
        const div = document.createElement('div');
        div.className = `message ${isUser ? 'user-message' : 'bot-message'}`;
        div.innerHTML = text; // Allow HTML for formatting
        chatBox.appendChild(div);
        chatBox.scrollTop = chatBox.scrollHeight;
    }

    async function handleChat() {
        const text = chatInput.value.trim();
        if (!text) return;

        // Display User Message
        addMessage(text, true);
        chatInput.value = '';
        addMessage('<i class="fas fa-spinner fa-spin"></i> Thinking...', false);

        // Construct Context from Tasks
        const taskContext = tasks.map(t => 
            `- Topic: ${t.topic}, Context: ${t.desc}, Reference File: ${t.file}, Mastery: ${t.score}%`
        ).join('\n');

        const systemPrompt = `
            You are an AI Learning Companion.
            The user is studying for exams. Here is their current study plan and data:
            ${taskContext}

            If the user asks about a specific topic listed above, answer using the context provided.
            If they ask for a revision plan, prioritize topics with low mastery scores.
            If the answer requires external knowledge, provide a simple explanation and suggest a Google Search.
            Always provide a Google Search link at the end of your explanation like this: <br><a href="https://www.google.com/search?q=QUERY" target="_blank" class="search-link">Search Google</a>
        `;

        // Call Backend API (NOT direct Gemini API)
        try {
            const response = await fetch('http://localhost:3000/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    userId: userId,
                    message: text,
                    context: systemPrompt
                })
            });

            const data = await response.json();
            
            // Remove loading spinner
            chatBox.removeChild(chatBox.lastChild);

            if (data.success) {
                // Formatting Markdown to basic HTML (simple bolding/lines)
                let aiText = data.response;
                aiText = aiText.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>'); // Bold
                aiText = aiText.replace(/\n/g, '<br>'); // New lines
                
                // Show usage info if available
                if (data.usageRemaining !== undefined) {
                    aiText += `<br><br><small style="opacity:0.7;">📊 Requests remaining: ${data.usageRemaining}</small>`;
                }
                
                addMessage(aiText, false);
            } else {
                addMessage(`❌ Error: ${data.message}`, false);
            }

        } catch (error) {
            chatBox.removeChild(chatBox.lastChild);
            addMessage("⚠️ Connection error. Is the server running on http://localhost:3000?", false);
            console.error(error);
        }
    }

    sendBtn.addEventListener('click', handleChat);
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleChat();
    });

    // Initial Load
    saveAndRenderTasks();
    initCharts();
});