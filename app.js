// --- State Management ---
const state = {
  tasks: [
    { id: 1, title: "Read Physics Chapter 4", deadline: "2026-04-10", priority: "high", reqEnergy: "high", completed: false },
    { id: 2, title: "Organize Study Notes", deadline: "2026-04-09", priority: "low", reqEnergy: "low", completed: false },
    { id: 3, title: "Write History Essay Intro", deadline: "2026-04-12", priority: "medium", reqEnergy: "medium", completed: false }
  ],
  currentEnergy: "medium",
  chatHistory: [
    { role: "ai", text: "Hello! I noticed your energy is set to Medium. I've prepared a schedule optimized for your flow today. Need any adjustments?" }
  ],
  notifications: [
    { id: 1, text: "Don't forget to take a break soon!", time: "10 mins ago" }
  ],
  inactivityTimer: null
};

// --- DOM Elements ---
const navItems = document.querySelectorAll('.nav-item');
const pageSections = document.querySelectorAll('.page-section');
const pageTitle = document.getElementById('page-title');
const energyBtns = document.querySelectorAll('.energy-btn');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  // Initialize icons
  lucide.createIcons();

  // Render initial state
  renderDashboard();
  renderAllTasks();
  renderChat();
  renderNotifications();
  initChart();

  // Setup inactivity timer (10 secs for demo)
  resetInactivityTimer();
  document.addEventListener('mousemove', resetInactivityTimer);
  document.addEventListener('keypress', resetInactivityTimer);
});

// --- Navigation ---
navItems.forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    const pageId = item.getAttribute('data-page');

    // Update active nav
    navItems.forEach(n => n.classList.remove('active'));
    item.classList.add('active');

    // Update page title
    pageTitle.textContent = item.textContent.trim();

    // Show correct section
    pageSections.forEach(section => section.classList.remove('active'));
    document.getElementById(`page-${pageId}`).classList.add('active');

    // Refresh specific page data if necessary
    if (pageId === 'dashboard') renderDashboard();
    if (pageId === 'progress') {
      // Small delay to allow element validation by Chart.js
      setTimeout(initChart, 100);
    }
  });
});

// --- Energy Selector ---
energyBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    energyBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const newEnergy = btn.getAttribute('data-energy');
    state.currentEnergy = newEnergy;

    // Trigger AI re-evaluation message
    const msgs = {
      low: "Energy is low. I've rescheduled your high-energy tasks for tomorrow and brought forward easy wins.",
      medium: "Energy is balanced. We can tackle a mix of moderate and challenging tasks.",
      high: "High energy detected! This is the perfect time to tackle that Physics chapter."
    };

    addChatMessage('ai', msgs[newEnergy]);
    if (document.getElementById('page-chat').classList.contains('active')) {
      renderChat();
    }

    // Alert via notification badge visually
    addNotification(`Energy updated to ${newEnergy}. Schedule regenerating...`);
    renderDashboard();
  });
});

// --- Dashboard Logic ---
function renderDashboard() {
  const container = document.getElementById('schedule-container');
  container.innerHTML = '';

  // AI Scheduling Logic: Filter by energy level primarily, then sort by priority
  // If energy is low, only show low energy tasks. If medium, show low/medium. If high, show all.
  let suggestedTasks = state.tasks.filter(t => !t.completed);

  if (state.currentEnergy === 'low') {
    suggestedTasks = suggestedTasks.filter(t => t.reqEnergy === 'low');
  } else if (state.currentEnergy === 'medium') {
    suggestedTasks = suggestedTasks.filter(t => t.reqEnergy === 'low' || t.reqEnergy === 'medium');
  }

  // Sort: High priority first
  suggestedTasks.sort((a, b) => {
    const p = { high: 3, medium: 2, low: 1 };
    return p[b.priority] - p[a.priority];
  });

  if (suggestedTasks.length === 0) {
    container.innerHTML = `<div class="task-card" style="justify-content: center; color: var(--text-muted)">No matching tasks for current energy level. Take a break!</div>`;
  } else {
    suggestedTasks.forEach(createTaskDOMNode.bind(null, container));
  }

  // Update stats
  const completedCount = state.tasks.filter(t => t.completed).length;
  const pendingCount = state.tasks.filter(t => !t.completed).length;
  document.getElementById('stat-completed').textContent = completedCount;
  document.getElementById('stat-pending').textContent = pendingCount;

  document.querySelector('.section-header p').innerHTML = `Generated based on your <span class="highlight" style="text-transform:capitalize">${state.currentEnergy}</span> energy level`;
  lucide.createIcons();
}

// --- Task Management (Planner) ---
function renderAllTasks() {
  const container = document.getElementById('all-tasks-list');
  container.innerHTML = '';
  state.tasks.forEach(createTaskDOMNode.bind(null, container));
  lucide.createIcons();
}

function createTaskDOMNode(container, task) {
  const el = document.createElement('div');
  el.className = `task-card priority-${task.priority} ${task.completed ? 'completed' : ''}`;
  el.innerHTML = `
    <div class="task-info">
      <h4>${task.title}</h4>
      <div class="task-meta">
        <span><i data-lucide="calendar"></i> ${task.deadline}</span>
        <span><i data-lucide="zap"></i> Energy: ${task.reqEnergy}</span>
      </div>
    </div>
    <div class="task-actions">
      <button onclick="toggleTask(${task.id})" title="${task.completed ? 'Mark pending' : 'Mark complete'}">
        <i data-lucide="${task.completed ? 'rotate-ccw' : 'check-circle'}"></i>
      </button>
      <button onclick="deleteTask(${task.id})" title="Delete task"><i data-lucide="trash-2"></i></button>
    </div>
  `;
  container.appendChild(el);
}

document.getElementById('task-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = document.getElementById('task-title').value;
  const priority = document.getElementById('task-priority').value;
  const deadline = document.getElementById('task-deadline').value;
  const reqEnergy = document.querySelector('input[name="req-energy"]:checked').value;

  const newTask = {
    id: Date.now(),
    title, priority, deadline, reqEnergy,
    completed: false
  };

  state.tasks.push(newTask);
  e.target.reset();
  renderAllTasks();
  renderDashboard();
  addNotification("New task added to your planner.");
});

window.toggleTask = function (id) {
  const task = state.tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    renderAllTasks();
    renderDashboard();
    initChart(); // Update chart
  }
};

window.deleteTask = function (id) {
  state.tasks = state.tasks.filter(t => t.id !== id);
  renderAllTasks();
  renderDashboard();
};

// --- AI Chat ---
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const chatContainerOuter = document.getElementById('chat-messages');

function renderChat() {
  chatContainerOuter.innerHTML = '';
  state.chatHistory.forEach(msg => {
    const wrapper = document.createElement('div');
    wrapper.className = `message ${msg.role}-message`;
    wrapper.innerHTML = `<div class="msg-bubble"><p>${msg.text}</p></div>`;
    chatContainerOuter.appendChild(wrapper);
  });
  chatContainerOuter.scrollTop = chatContainerOuter.scrollHeight;
}

function addChatMessage(role, text) {
  state.chatHistory.push({ role, text });
  // Add badge if chat is not open
  if (!document.getElementById('page-chat').classList.contains('active') && role === 'ai') {
    addNotification("New message from Discipulus AI");
  }
}

chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const val = chatInput.value.trim();
  if (!val) return;

  addChatMessage('user', val);
  chatInput.value = '';
  renderChat();

  // Simulate AI Response
  setTimeout(() => {
    let reply = "";

    const input = val.toLowerCase();

    if (input.includes("tired")) {
      reply = `You seem low on energy.

Start with a simple task:
• Organize notes
• Revise lightly

Use Pomodoro:
• 25 min work
• 5 min break`;
    }

    else if (input.includes("2 hours") || input.includes("plan")) {
      reply = `Here's a plan for your next 2 hours:

• 25 min - Task 1  
• 5 min break  
• 25 min - Task 2  
• 5 min break  
• 25 min - Task 3  

Focus on one task at a time.`;
    }

    else if (input.includes("prioritize")) {
      reply = `Priority order:

1. High priority tasks  
2. Medium tasks  
3. Low effort tasks  

Start with the most important one.`;
    }

    else {
      reply = `Based on your current energy (${state.currentEnergy}), 
focus on tasks that match your capacity and avoid overload.`;
    }

    addChatMessage('ai', reply);

    renderChat();
  }, 1000);
});

// --- Notifications & Inactivity ---
const notifToggle = document.getElementById('notification-toggle');
const notifPanel = document.getElementById('notification-panel');
const notifBadge = document.getElementById('notification-badge');
const notifList = document.getElementById('notification-list');

notifToggle.addEventListener('click', () => {
  if (notifPanel.style.display === 'none') {
    notifPanel.style.display = 'block';
    state.notifications.forEach(n => n.read = true);
    updateNotifBadge();
  } else {
    notifPanel.style.display = 'none';
  }
});

function addNotification(text) {
  state.notifications.unshift({
    id: Date.now(),
    text,
    time: "Just now",
    read: false
  });
  updateNotifBadge();
  renderNotifications();
}

function updateNotifBadge() {
  const unread = state.notifications.filter(n => !n.read).length;
  if (unread > 0) {
    notifBadge.style.display = 'flex';
    notifBadge.textContent = unread;
  } else {
    notifBadge.style.display = 'none';
  }
}

function renderNotifications() {
  notifList.innerHTML = '';
  if (state.notifications.length === 0) {
    notifList.innerHTML = '<div class="notif-item"><p class="notif-msg" style="color:var(--text-muted)">No notifications</p></div>';
    return;
  }
  state.notifications.forEach(n => {
    notifList.innerHTML += `
      <div class="notif-item">
        <p class="notif-msg">${n.text}</p>
        <span class="notif-time">${n.time}</span>
      </div>
    `;
  });
}

function resetInactivityTimer() {
  clearTimeout(state.inactivityTimer);
  state.inactivityTimer = setTimeout(() => {
    addNotification("You've been idle for a bit. Need me to re-adjust your schedule?");
    addChatMessage('ai', "I noticed you stepped away. Ready to resume, or should we lower your energy state to ease back in?");
    if (document.getElementById('page-chat').classList.contains('active')) renderChat();
  }, 60000); // 60 seconds of inactivity triggers warning (shortened for demo)
}

// --- Chart.js Progress Dashboard ---
let myChart = null;

function initChart() {
  const ctx = document.getElementById('progressChart');
  if (!ctx) return;

  if (myChart) myChart.destroy();

  // Dummy historical data + today
  const completedToday = state.tasks.filter(t => t.completed).length;

  myChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Today'],
      datasets: [{
        label: 'Tasks Completed',
        data: [2, 3, 1, 4, 3, completedToday],
        borderColor: '#8a2be2',
        backgroundColor: 'rgba(138, 43, 226, 0.2)',
        borderWidth: 2,
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#00e5ff',
        pointRadius: 4,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#eef0f4' } }
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(255,255,255,0.05)' },
          ticks: { color: '#8b8d98', stepSize: 1 }
        },
        x: {
          grid: { color: 'rgba(255,255,255,0.05)' },
          ticks: { color: '#8b8d98' }
        }
      }
    }
  });
}
