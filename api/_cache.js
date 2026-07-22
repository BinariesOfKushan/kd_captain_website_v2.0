const store = new Map();

function withCache(key, ttlMs, fetchFn) {
  const now = Date.now();
  const entry = store.get(key);
  if (entry && now - entry.at < ttlMs) {
    return Promise.resolve(entry.data);
  }
  return fetchFn().then(function (data) {
    store.set(key, { at: now, data: data });
    return data;
  });
}

function clearCache(key) {
  if (key) store.delete(key);
  else store.clear();
}

module.exports = { withCache, clearCache };
