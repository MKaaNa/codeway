const express = require('express');
const router = express.Router();

const firestoreService = require('../services/firestore.service');
const openaiService = require('../services/openai.service');
const firebaseAuth = require('../middleware/firebaseAuth');
const apiKeyAuth = require('../middleware/apiKeyAuth');

// ---------------------------------------------------------------------------
// GET /api/config/:appId/suggestions
// Returns AI-generated country-specific parameter suggestions.
// Protected: Firebase token required (admin only).
// NOTE: This route MUST be declared before /:appId to avoid Express
//       treating "suggestions" as an appId value.
// ---------------------------------------------------------------------------
router.get('/:appId/suggestions', firebaseAuth, async (req, res) => {
  try {
    const { appId } = req.params;

    const config = await firestoreService.getConfig(appId, null);
    if (!config) {
      return res.status(404).json({ error: `No config found for appId: ${appId}` });
    }

    const suggestions = await openaiService.generateSuggestions(appId, config);
    res.json(suggestions);
  } catch (err) {
    console.error('[suggestions] error:', err.message);
    res.status(500).json({ error: err.message || 'Failed to generate suggestions' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/config/:appId
// Returns config – country-specific if ?country=XX query param is provided.
// Protected: X-API-Key header required (mobile clients).
// ---------------------------------------------------------------------------
router.get('/:appId', apiKeyAuth, async (req, res) => {
  try {
    const { appId } = req.params;
    const { country } = req.query;

    const config = await firestoreService.getConfig(appId, country || null);

    if (!config) {
      return res.status(404).json({ error: `No config found for appId: ${appId}` });
    }

    res.json(config);
  } catch (err) {
    console.error('[getConfig] error:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------------------------------------------------------
// PUT /api/config/:appId
// Updates config or a country-level override.
// Protected: Firebase token required (admin panel).
//
// Body:
//   { parameters: object, version?: number }           → updates main config
//   { parameters: object, country: string }            → upserts country override
// ---------------------------------------------------------------------------
router.put('/:appId', firebaseAuth, async (req, res) => {
  try {
    const { appId } = req.params;
    const { parameters, version, country } = req.body;

    if (!parameters || typeof parameters !== 'object') {
      return res.status(400).json({ error: '`parameters` object is required in the request body' });
    }

    // Country override path
    if (country) {
      await firestoreService.updateCountryOverride(appId, country, parameters);
      return res.json({ success: true, country: country.toUpperCase() });
    }

    // Main config path (with optimistic locking)
    const result = await firestoreService.updateConfig(appId, parameters, version);
    res.json({ success: true, version: result.version });
  } catch (err) {
    // Optimistic lock conflict → HTTP 409
    if (err.message && err.message.startsWith('VERSION_CONFLICT')) {
      const serverVersion = parseInt(err.message.split(':')[1], 10);
      return res.status(409).json({
        error: 'Config was modified by another user. Please refresh and try again.',
        serverVersion,
      });
    }

    console.error('[putConfig] error:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
