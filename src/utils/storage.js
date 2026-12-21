const PREFIX = 'bq_';

export const storage = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(PREFIX + key);
      return v ? JSON.parse(v) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      if (key === 'user' && typeof window !== 'undefined') window.dispatchEvent(new Event('blumaq-user-change'));
    } catch { /* quota exceeded — silent */ }
  },
};
