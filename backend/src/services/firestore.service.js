const admin = require('firebase-admin');
const { db } = require('../firebase');

// Collection helpers
const configsCol = () => db.collection('configs');
const overridesCol = () => db.collection('countryOverrides');

/** Composite document ID for country overrides, e.g. "codeway_TR" */
const overrideDocId = (appId, country) => `${appId}_${country.toUpperCase()}`;

// ---------------------------------------------------------------------------
// Read
// ---------------------------------------------------------------------------

/**
 * Returns the config for appId.
 * If country is supplied, country-specific parameter overrides are merged
 * on top of the default parameters.
 *
 * @returns {object|null}
 */
const getConfig = async (appId, country) => {
  const configSnap = await configsCol().doc(appId).get();
  if (!configSnap.exists) return null;
  const base = configSnap.data();
  if (!country) return base;
  const overrideSnap = await overridesCol().doc(overrideDocId(appId, country)).get();
  if (!overrideSnap.exists) return base;
  const override = overrideSnap.data();
  return {
    ...base,
    parameters: { ...base.parameters, ...override.parameters },
    country: country.toUpperCase(),
  };
};

/**
 * Returns all country overrides for an app as an object keyed by country code.
 * Example: { TR: { parameters: {...} }, US: { ... } }
 */
const getCountryOverrides = async (appId) => {
  const prefix = `${appId}_`;
  // \uf8ff is a high Unicode character used as an upper bound for prefix queries
  const upper = prefix + '\uf8ff';
  const snaps = await overridesCol()
    .where('__name__', '>=', prefix)
    .where('__name__', '<', upper)
    .get();
  const result = {};
  snaps.forEach((doc) => {
    const country = doc.id.replace(prefix, '');
    result[country] = doc.data();
  });
  return result;
};

// ---------------------------------------------------------------------------
// Write - main config (with optimistic locking)
// ---------------------------------------------------------------------------

/**
 * Updates the main config document for appId.
 *
 * Optimistic locking: the caller must pass the clientVersion it last read.
 * If the stored version has advanced a VERSION_CONFLICT error is thrown
 * so the route layer can return HTTP 409.
 *
 * @throws {Error} 'VERSION_CONFLICT:<serverVersion>' on conflict
 * @returns {{ version: number }} the new version number
 */
const updateConfig = async (appId, parameters, clientVersion) => {
  const docRef = configsCol().doc(appId);
  return await db.runTransaction(async (tx) => {
    const snap = await tx.get(docRef);
    if (!snap.exists) {
      tx.set(docRef, { parameters, version: 1, updatedAt: new Date().toISOString() });
      return { version: 1 };
    }
    const current = snap.data();
    const storedVersion = current.version != null ? current.version : 0;
    if (clientVersion !== undefined && clientVersion !== null && clientVersion !== storedVersion) {
      throw new Error(`VERSION_CONFLICT:${storedVersion}`);
    }
    const newVersion = storedVersion + 1;
    tx.update(docRef, { parameters, version: newVersion, updatedAt: new Date().toISOString() });
    return { version: newVersion };
  });
};

// ---------------------------------------------------------------------------
// Write - country override
// ---------------------------------------------------------------------------

/**
 * Upserts country-specific parameter overrides (Firestore merge: true).
 */
const updateCountryOverride = async (appId, country, parameters) => {
  const docRef = overridesCol().doc(overrideDocId(appId, country));
  await docRef.set({ parameters, updatedAt: new Date().toISOString() }, { merge: true });
};

/**
 * Deletes a specific key from a country override document.
 */
const deleteCountryOverrideKey = async (appId, country, key) => {
  const docRef = overridesCol().doc(overrideDocId(appId, country));
  await docRef.update({ [`parameters.${key}`]: admin.firestore.FieldValue.delete() });
};

module.exports = {
  getConfig,
  getCountryOverrides,
  updateConfig,
  updateCountryOverride,
  deleteCountryOverrideKey,
};
