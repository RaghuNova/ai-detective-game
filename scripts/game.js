/* ============================================
   ShadowTrace – Game Controller
   ============================================ */

import { initializeGame, getState, selectSuspect, addChatMessage, getChatHistory, checkAccusation } from './state.js';
import { askSuspect, isConfigured } from './ai.js';

// DOM References
const suspectListEl = document.getElementById('suspect-list');
const chatMessagesEl = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');
const sendBtn = document.getElementById('send-btn');
const chatAvatar = document.getElementById('chat-avatar');
const chatSuspectName = document.getElementById('chat-suspect-name');
const chatSuspectRole = document.getElementById('chat-suspect-role');
const apiStatusEl = document.getElementById('api-status');
const crimeSceneEl = document.getElementById('crime-scene');
const timeOfDeathEl = document.getElementById('time-of-death');
const murderWeaponEl = document.getElementById('murder-weapon');
const questionCountEl = document.getElementById('question-count');
const caseNumberEl = document.getElementById('case-number');
const accuseBtn = document.getElementById('accuse-btn');
const newGameBtn = document.getElementById('new-game-btn');
const accusationModal = document.getElementById('accusation-modal');
const accusationGrid = document.getElementById('accusation-suspects');
const cancelAccusation = document.getElementById('cancel-accusation');
const resultModal = document.getElementById('result-modal');
const resultIcon = document.getElementById('result-icon');
const resultTitle = document.getElementById('result-title');
const resultMessage = document.getElementById('result-message');
const resultKiller = document.getElementById('result-killer');
const playAgainBtn = document.getElementById('play-again-btn');
const confettiCanvas = document.getElementById('confetti-canvas');
const confettiCtx = confettiCanvas.getContext('2d');

let isSending = false;

// ---- Initialize Game ----
function startNewGame() {
  const state = initializeGame();

  // Set case number
  caseNumberEl.textContent = Math.floor(1000 + Math.random() * 9000);

  // Populate case file
  crimeSceneEl.textContent = state.story.scene;
  timeOfDeathEl.textContent = state.story.time;
  murderWeaponEl.textContent = state.story.weapon;
  questionCountEl.textContent = '0 questions asked';

  // API status
  if (isConfigured()) {
    apiStatusEl.textContent = '● AI Connected';
    apiStatusEl.className = 'api-status connected';
  } else {
    apiStatusEl.textContent = '● Offline Mode';
    apiStatusEl.className = 'api-status connected';
  }

  // Render suspects
  renderSuspects(state.suspects);

  // Reset chat
  resetChat();

  // Reset modals
  accusationModal.classList.add('hidden');
  resultModal.classList.add('hidden');
}

function renderSuspects(suspects) {
  suspectListEl.innerHTML = '';
  suspects.forEach(s => {
    const card = document.createElement('div');
    card.className = 'suspect-card';
    card.dataset.name = s.name;
    card.innerHTML = `
      <div class="suspect-avatar" style="background: ${s.color}">${s.avatar}</div>
      <div class="suspect-info">
        <div class="suspect-name">${s.name}</div>
        <div class="suspect-role">${s.role}</div>
      </div>
      <span class="suspect-status status-not-questioned">NEW</span>
    `;
    card.addEventListener('click', () => handleSuspectClick(s.name));
    suspectListEl.appendChild(card);
  });
}

function handleSuspectClick(name) {
  const state = getState();
  if (state.gameOver) return;

  const suspect = selectSuspect(name);
  if (!suspect) return;

  // Update active state
  document.querySelectorAll('.suspect-card').forEach(c => c.classList.remove('active'));
  const card = document.querySelector(`.suspect-card[data-name="${name}"]`);
  if (card) card.classList.add('active');

  // Update chat header
  chatAvatar.textContent = suspect.avatar;
  chatAvatar.style.background = suspect.color;
  chatAvatar.style.color = '#0a0a0a';
  chatSuspectName.textContent = suspect.name;
  chatSuspectRole.textContent = suspect.role + ' — ' + suspect.alibi;

  // Enable input
  chatInput.disabled = false;
  sendBtn.disabled = false;
  chatInput.focus();

  // Load chat history for this suspect
  renderChatHistory(name);
}

function renderChatHistory(suspectName) {
  const history = getChatHistory(suspectName);
  chatMessagesEl.innerHTML = '';

  if (history.length === 0) {
    const state = getState();
    const suspect = state.suspects.find(s => s.name === suspectName);
    chatMessagesEl.innerHTML = `
      <div class="chat-welcome">
        <div class="welcome-icon">🔍</div>
        <h3>Interrogating ${suspectName}</h3>
        <p>${suspect ? suspect.role + '. ' + suspect.alibi : 'Ask your questions carefully.'}</p>
      </div>
    `;
    return;
  }

  history.forEach(msg => {
    appendMessage(msg.role, msg.content, suspectName, false);
  });

  scrollToBottom();
}

function appendMessage(role, content, suspectName, animate = true) {
  // Remove welcome message
  const welcome = chatMessagesEl.querySelector('.chat-welcome');
  if (welcome) welcome.remove();

  const div = document.createElement('div');
  div.className = `message ${role === 'user' ? 'user' : 'suspect'}`;
  if (!animate) div.style.animation = 'none';

  const sender = role === 'user' ? 'Detective' : suspectName;
  div.innerHTML = `
    <div class="msg-sender">${sender}</div>
    <div class="msg-text">${content}</div>
  `;

  chatMessagesEl.appendChild(div);
  scrollToBottom();
}

function showTypingIndicator() {
  const div = document.createElement('div');
  div.className = 'typing-indicator';
  div.id = 'typing';
  div.innerHTML = `
    <div class="typing-dot"></div>
    <div class="typing-dot"></div>
    <div class="typing-dot"></div>
  `;
  chatMessagesEl.appendChild(div);
  scrollToBottom();
}

function removeTypingIndicator() {
  const el = document.getElementById('typing');
  if (el) el.remove();
}

function scrollToBottom() {
  chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
}

function resetChat() {
  chatMessagesEl.innerHTML = `
    <div class="chat-welcome">
      <div class="welcome-icon">🔍</div>
      <h3>Begin Your Investigation</h3>
      <p>Select a suspect from the left panel to start interrogating them.</p>
    </div>
  `;
  chatAvatar.textContent = '?';
  chatAvatar.style.background = '#1a1a1a';
  chatAvatar.style.color = '#8892a4';
  chatSuspectName.textContent = 'Select a suspect';
  chatSuspectRole.textContent = 'Choose someone to interrogate';
  chatInput.disabled = true;
  sendBtn.disabled = true;
  chatInput.value = '';
}

// ---- Send Message ----
async function sendMessage() {
  const state = getState();
  if (!state.selectedSuspect || isSending || state.gameOver) return;

  const question = chatInput.value.trim();
  if (!question) return;

  const suspectName = state.selectedSuspect.name;

  // Add user message
  addChatMessage(suspectName, 'user', question);
  appendMessage('user', question, suspectName);
  chatInput.value = '';
  isSending = true;
  chatInput.disabled = true;
  sendBtn.disabled = true;

  // Update question count
  questionCountEl.textContent = `${state.questionsAsked} questions asked`;

  // Update suspect status
  const card = document.querySelector(`.suspect-card[data-name="${suspectName}"]`);
  if (card) {
    const badge = card.querySelector('.suspect-status');
    if (badge) {
      badge.textContent = 'QUESTIONED';
      badge.className = 'suspect-status status-questioned';
    }
  }

  // Show typing
  showTypingIndicator();

  try {
    const response = await askSuspect(
      suspectName,
      state.killer.name,
      state.story.story,
      getChatHistory(suspectName),
      question
    );

    removeTypingIndicator();
    addChatMessage(suspectName, 'suspect', response);
    appendMessage('suspect', response, suspectName);
  } catch (err) {
    removeTypingIndicator();
    const errorMsg = err.message || 'Something went wrong. Try again.';
    appendMessage('suspect', `⚠️ ${errorMsg}`, suspectName);
  }

  isSending = false;
  if (!state.gameOver) {
    chatInput.disabled = false;
    sendBtn.disabled = false;
    chatInput.focus();
  }
}

// ---- Event Listeners ----
sendBtn.addEventListener('click', sendMessage);
chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

// ---- Back Button ----
const backBtn = document.getElementById('back-btn');
const landingPage = document.getElementById('landing-page');
const gamePage = document.getElementById('game-page');

backBtn.addEventListener('click', () => {
  gamePage.classList.add('hidden');
  landingPage.classList.remove('hidden', 'fade-out');
  landingPage.style.opacity = '1';
  landingPage.style.transform = 'none';
  landingPage.style.filter = 'none';
});

// ---- Accusation System ----
accuseBtn.addEventListener('click', () => {
  const state = getState();
  if (state.gameOver || !state.gameStarted) return;

  accusationGrid.innerHTML = '';
  state.suspects.forEach(s => {
    const card = document.createElement('div');
    card.className = 'accusation-card';
    card.innerHTML = `
      <div class="acc-avatar" style="color: ${s.color}">${s.avatar}</div>
      <div class="acc-name">${s.name}</div>
    `;
    card.addEventListener('click', () => makeAccusation(s.name));
    accusationGrid.appendChild(card);
  });

  accusationModal.classList.remove('hidden');
});

cancelAccusation.addEventListener('click', () => {
  accusationModal.classList.add('hidden');
});

function makeAccusation(suspectName) {
  accusationModal.classList.add('hidden');

  const state = getState();
  const isCorrect = checkAccusation(suspectName);

  if (isCorrect) {
    showResult(true, suspectName);
  } else {
    showResult(false, suspectName);
  }
}

function showResult(won, accusedName) {
  const state = getState();

  if (won) {
    resultIcon.textContent = '🏆';
    resultTitle.textContent = 'CASE SOLVED';
    resultTitle.className = 'result-title win';
    resultMessage.textContent = `Brilliant work, Detective! You correctly identified ${accusedName} as the killer.`;
    resultKiller.textContent = `The case of "${state.story.title}" is closed.`;
    launchConfetti();
  } else {
    resultIcon.textContent = '❌';
    resultTitle.textContent = 'WRONG SUSPECT';
    resultTitle.className = 'result-title lose';
    resultMessage.textContent = `${accusedName} was innocent. The real killer got away...`;
    resultKiller.textContent = `The killer was ${state.killer.name} (${state.killer.role}).`;
  }

  resultModal.classList.remove('hidden');

  // Disable game inputs
  chatInput.disabled = true;
  sendBtn.disabled = true;
}

// ---- Confetti ----
function launchConfetti() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;

  const pieces = [];
  const colors = ['#00ffd5', '#ff3c6f', '#f59e0b', '#8b5cf6', '#3b82f6', '#10b981'];

  for (let i = 0; i < 150; i++) {
    pieces.push({
      x: Math.random() * confettiCanvas.width,
      y: Math.random() * confettiCanvas.height - confettiCanvas.height,
      w: Math.random() * 10 + 5,
      h: Math.random() * 6 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      speedY: Math.random() * 3 + 2,
      speedX: (Math.random() - 0.5) * 2,
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 10,
    });
  }

  let frame = 0;
  const maxFrames = 200;

  function animate() {
    if (frame > maxFrames) {
      confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      return;
    }

    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    pieces.forEach(p => {
      p.y += p.speedY;
      p.x += p.speedX;
      p.rotation += p.rotSpeed;

      confettiCtx.save();
      confettiCtx.translate(p.x, p.y);
      confettiCtx.rotate((p.rotation * Math.PI) / 180);
      confettiCtx.fillStyle = p.color;
      confettiCtx.globalAlpha = frame > maxFrames - 30 ? (maxFrames - frame) / 30 : 1;
      confettiCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      confettiCtx.restore();
    });

    frame++;
    requestAnimationFrame(animate);
  }

  animate();
}

// ---- New Game / Play Again ----
newGameBtn.addEventListener('click', () => {
  startNewGame();
});

playAgainBtn.addEventListener('click', () => {
  resultModal.classList.add('hidden');
  startNewGame();
});

// ---- Listen for game start from landing ----
window.addEventListener('startGame', () => {
  startNewGame();
});
