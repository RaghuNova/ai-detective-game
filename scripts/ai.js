/* ============================================
   ShadowTrace – AI Integration (Gemini API)
   With offline fallback for when API key is missing
   ============================================ */

import { CONFIG, validateConfig } from '../config/config.js';

// Offline fallback responses for when API key is not configured
const INNOCENT_RESPONSES = [
  "I was nowhere near the scene. You can verify that with anyone who saw me.",
  "Look, I understand I'm a suspect, but I have nothing to hide. Ask me anything.",
  "I've been cooperating fully. Why would I do something like this? It makes no sense.",
  "I was exactly where I said I was. Check the facts, Detective.",
  "That's a strange question. I had no reason to be involved in this.",
  "I've known the victim for years. This is devastating, not something I'd cause.",
  "You're wasting time on me. I suggest looking at who actually benefits from this.",
  "I'll answer anything you ask. I have a clear conscience about that night.",
  "My alibi is solid. I don't know what else I can tell you to prove my innocence.",
  "I was shocked when I heard what happened. Truly shocked.",
  "Think about it logically — what possible motive would I have?",
  "I've been nothing but honest with you. Please focus on finding the real killer.",
];

const KILLER_RESPONSES = [
  "I... I think I was around, but I can't quite remember the exact details.",
  "Why are you asking me that? I mean, I was... somewhere nearby, I think.",
  "Look, everyone was there that night. You can't pin this on me just because... well, anyway.",
  "I don't really remember. It was a hectic evening. Maybe ask someone else about that?",
  "That's not... I mean, yes, I suppose I was there, but that doesn't mean anything.",
  "I'd rather not talk about that specific moment. It's not relevant... is it?",
  "Honestly? I was just minding my own business. Nothing unusual about my evening. Nothing at all.",
  "You keep circling back to me. Shouldn't you be looking at the others more carefully?",
  "I... wait, did I say that before? I might be getting confused. It was a stressful night.",
  "I barely knew the victim. Well, actually, we had some history, but that's not important now.",
  "My memory of that night is... foggy. I may have had a bit too much to drink.",
  "I think you should talk to the others. They were acting far more suspicious than me.",
];

function getOfflineResponse(isKiller) {
  const pool = isKiller ? KILLER_RESPONSES : INNOCENT_RESPONSES;
  return pool[Math.floor(Math.random() * pool.length)];
}

function buildPrompt(suspectName, killerName, story, chatHistory, question) {
  const historyText = chatHistory
    .map(m => `${m.role === 'user' ? 'Detective' : suspectName}: ${m.content}`)
    .join('\n');

  return `You are a suspect in a murder mystery game.

Suspect Name: ${suspectName}
Actual Killer: ${killerName}

Case Details: ${story}

Previous conversation:
${historyText || '(No previous conversation)'}

Rules:
If you are NOT the killer:
- Sound confident
- Stay consistent
- Provide logical answers
- Defend yourself calmly

If you ARE the killer:
- Be slightly nervous
- Avoid direct answers sometimes
- Occasionally contradict yourself subtly
- Try to deflect suspicion to others

Constraints:
- Maximum 3 sentences
- Use a natural, human tone
- Never say you are an AI
- Never reveal who the killer is directly
- Stay in character at all times

Detective's Question: ${question}

Respond in character as ${suspectName}:`;
}

export async function askSuspect(suspectName, killerName, storyText, chatHistory, question) {
  const validation = validateConfig();

  // If no API key, use offline fallback
  if (!validation.valid) {
    await new Promise(r => setTimeout(r, 800 + Math.random() * 1200));
    const isKiller = suspectName === killerName;
    return getOfflineResponse(isKiller);
  }

  const prompt = buildPrompt(suspectName, killerName, storyText, chatHistory, question);

  try {
    const response = await fetch(
      `${CONFIG.GEMINI_API_URL}?key=${CONFIG.API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: prompt }],
          }],
          generationConfig: {
            temperature: 0.85,
            maxOutputTokens: 200,
            topP: 0.9,
          },
        }),
      }
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error?.error?.message || `API request failed (${response.status})`);
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
      throw new Error('No response from AI. Try again.');
    }

    return text.trim();
  } catch (err) {
    // Fallback to offline if API fails
    console.error('AI API Error:', err);
    const isKiller = suspectName === killerName;
    return getOfflineResponse(isKiller);
  }
}

export function isConfigured() {
  return validateConfig().valid;
}
