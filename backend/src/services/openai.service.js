const OpenAI = require('openai');

// Top 5 countries by nominal GDP (IMF 2024 ranking)
const TOP_GDP_COUNTRIES = [
  { code: 'US', name: 'United States' },
  { code: 'CN', name: 'China' },
  { code: 'DE', name: 'Germany' },
  { code: 'JP', name: 'Japan' },
  { code: 'GB', name: 'United Kingdom' },
];

let _client = null;

const getClient = () => {
  if (!_client) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY env variable is not set');
    }
    _client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return _client;
};

/**
 * Uses GPT-4o-mini to generate country-specific config parameter suggestions
 * for the top 5 GDP countries based on the current default config.
 *
 * @param {string} appId
 * @param {object} currentConfig  – Firestore config document { parameters, version }
 * @returns {{ suggestions: object, reasoning: object }}
 */
const generateSuggestions = async (appId, currentConfig) => {
  const client = getClient();

  const paramsList = Object.entries(currentConfig.parameters || {})
    .map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`)
    .join('\n');

  const countriesList = TOP_GDP_COUNTRIES.map((c) => `${c.code} (${c.name})`).join(', ');

  const systemPrompt =
    'You are a senior mobile-app product manager. ' +
    'You specialise in localising app configurations for different markets. ' +
    'Always respond with valid JSON and nothing else.';

  const userPrompt = `
App ID: ${appId}

Current default configuration:
{
${paramsList}
}

Generate localised configuration suggestions for these five countries: ${countriesList}.

Rules:
1. Only suggest keys that genuinely differ by country (language, currency, legal, UX norms).
2. Do NOT suggest the same value as the default – only meaningful overrides.
3. For keys containing URLs, localise the URL path (e.g. privacy_en.html → privacy_de.html).
4. For text keys, translate or adapt to the local language/culture.
5. For numeric limits, adjust based on typical purchasing power in that market.

Return EXACTLY this JSON structure (no extra keys, no comments):
{
  "suggestions": {
    "US": { "<key>": "<value>" },
    "CN": { "<key>": "<value>" },
    "DE": { "<key>": "<value>" },
    "JP": { "<key>": "<value>" },
    "GB": { "<key>": "<value>" }
  },
  "reasoning": {
    "US": "One sentence explanation",
    "CN": "One sentence explanation",
    "DE": "One sentence explanation",
    "JP": "One sentence explanation",
    "GB": "One sentence explanation"
  }
}
`.trim();

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.4,
    max_tokens: 2048,
  });

  const raw = response.choices[0].message.content;

  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('OpenAI returned non-JSON response: ' + raw.slice(0, 200));
  }
};

module.exports = { generateSuggestions, TOP_GDP_COUNTRIES };
