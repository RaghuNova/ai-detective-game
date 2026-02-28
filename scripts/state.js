/* ============================================
   ShadowTrace – Game State Management
   ============================================ */

const STORIES = [
  {
    title: 'The Gallery Murder',
    scene: 'Rosewood Art Gallery, downtown',
    time: '11:45 PM, Friday night',
    weapon: 'A shattered marble sculpture',
    victim: 'Marcus Chen, renowned art collector',
    story: 'Marcus Chen was found dead at his own private gallery opening. The gallery was locked from inside. Five guests were present at the time of the murder. The lights went out for exactly 3 minutes before the body was discovered near the main exhibit.',
  },
  {
    title: 'Death at the Manor',
    scene: 'Blackwood Manor, countryside estate',
    time: '2:15 AM, Saturday',
    weapon: 'Poison in a glass of vintage wine',
    victim: 'Eleanor Blackwood, estate owner',
    story: 'Eleanor Blackwood was found dead in her study during a weekend gathering. The wine glass beside her contained traces of cyanide. All five guests had access to the wine cellar. Security cameras were conveniently disabled that evening.',
  },
  {
    title: 'The Penthouse Incident',
    scene: 'Skyline Penthouse, 42nd floor',
    time: '9:30 PM, New Year\'s Eve',
    weapon: 'A silk curtain cord used for strangulation',
    victim: 'Victor Reeves, tech billionaire',
    story: 'Victor Reeves was found strangled in his penthouse bathroom during his New Year\'s Eve party. The elevator logs show no one left the building. All five guests had financial disputes with Victor. The balcony door was found open despite freezing temperatures.',
  },
];

const SUSPECTS_POOL = [
  {
    name: 'John',
    role: 'Business Partner',
    avatar: 'J',
    color: '#3b82f6',
    alibi: 'Claims he was on the terrace making a phone call.',
  },
  {
    name: 'Emily',
    role: 'Personal Assistant',
    avatar: 'E',
    color: '#ec4899',
    alibi: 'Says she was in the kitchen preparing drinks.',
  },
  {
    name: 'David',
    role: 'Security Consultant',
    avatar: 'D',
    color: '#f59e0b',
    alibi: 'Insists he was checking the perimeter outside.',
  },
  {
    name: 'Sophia',
    role: 'Ex-Spouse',
    avatar: 'S',
    color: '#8b5cf6',
    alibi: 'Claims she was in the restroom freshening up.',
  },
  {
    name: 'Michael',
    role: 'Family Lawyer',
    avatar: 'M',
    color: '#10b981',
    alibi: 'Says he was reviewing documents in the study.',
  },
];

let gameState = {
  killer: null,
  suspects: [],
  story: null,
  chatHistory: {},  // { suspectName: [{ role, content }] }
  selectedSuspect: null,
  questionsAsked: 0,
  gameStarted: false,
  gameOver: false,
};

export function initializeGame() {
  const storyIndex = Math.floor(Math.random() * STORIES.length);
  const story = STORIES[storyIndex];

  const suspects = [...SUSPECTS_POOL];
  const killerIndex = Math.floor(Math.random() * suspects.length);
  const killer = suspects[killerIndex];

  const chatHistory = {};
  suspects.forEach(s => { chatHistory[s.name] = []; });

  gameState = {
    killer,
    suspects,
    story,
    chatHistory,
    selectedSuspect: null,
    questionsAsked: 0,
    gameStarted: true,
    gameOver: false,
  };

  return gameState;
}

export function getState() {
  return gameState;
}

export function selectSuspect(name) {
  gameState.selectedSuspect = gameState.suspects.find(s => s.name === name) || null;
  return gameState.selectedSuspect;
}

export function addChatMessage(suspectName, role, content) {
  if (!gameState.chatHistory[suspectName]) {
    gameState.chatHistory[suspectName] = [];
  }
  gameState.chatHistory[suspectName].push({ role, content });
  if (role === 'user') {
    gameState.questionsAsked++;
  }
}

export function getChatHistory(suspectName) {
  return gameState.chatHistory[suspectName] || [];
}

export function checkAccusation(suspectName) {
  gameState.gameOver = true;
  return suspectName === gameState.killer.name;
}
