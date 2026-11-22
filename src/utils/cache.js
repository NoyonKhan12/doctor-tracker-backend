const store = new Map();

const get = (key) => {
  const hit = store.get(key);
  if (!hit) return null;
  if (hit.expires < Date.now()) {
    store.delete(key);
    return null;
  }
  return hit.value;
};

const set = (key, value, ttlMs) => {
  store.set(key, { value, expires: Date.now() + ttlMs });
};

const invalidate = (prefix) => {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
};

module.exports = { get, set, invalidate };
