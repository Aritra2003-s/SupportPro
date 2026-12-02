/**
 * OpenAI Client Configuration
 * Safely configures and exports the OpenAI client instance.
 */

const OpenAI = require('openai');

const isOpenAIConfigured = () => {
  const key = process.env.OPENAI_API_KEY;
  return Boolean(key && key !== 'your_openai_key' && key.startsWith('sk-'));
};

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'not-configured',
});

module.exports = { openai, isOpenAIConfigured };
