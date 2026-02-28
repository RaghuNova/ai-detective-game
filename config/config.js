export const CONFIG = {
  API_KEY: import.meta.env.VITE_GEMINI_API_KEY || '',
  GEMINI_API_URL: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent',
};

export function validateConfig() {
  if (!CONFIG.API_KEY) {
    return {
      valid: false,
      message: 'API key not configured. Please add VITE_GEMINI_API_KEY in .env file.',
    };
  }
  return { valid: true };
}
