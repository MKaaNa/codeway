/**
 * Middleware: simple static API key check for public GET endpoints.
 * Clients (mobile apps) must pass the key in the X-API-Key header.
 */
const apiKeyAuth = (req, res, next) => {
  const key = req.headers['x-api-key'];

  if (!key || key !== process.env.API_KEY) {
    return res.status(401).json({ error: 'Unauthorized: invalid API key' });
  }

  next();
};

module.exports = apiKeyAuth;
