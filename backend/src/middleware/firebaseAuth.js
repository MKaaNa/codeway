const { admin } = require('../firebase');

/**
 * Middleware: verifies Firebase ID token from the Authorization header.
 * Attaches the decoded token to req.user on success.
 * Used on write (PUT) and AI suggestion endpoints.
 */
const firebaseAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: missing Bearer token' });
  }

  const idToken = authHeader.split(' ')[1];

  try {
    const decoded = await admin.auth().verifyIdToken(idToken);
    req.user = decoded;
    next();
  } catch (err) {
    console.error('[firebaseAuth] token verification failed:', err.code);
    return res.status(401).json({ error: 'Unauthorized: invalid or expired token' });
  }
};

module.exports = firebaseAuth;
