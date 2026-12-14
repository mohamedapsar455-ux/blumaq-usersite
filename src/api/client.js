import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  withCredentials: true,
  timeout: 8000,
});

// Allow a slow public API to recover once without replaying writes or account reads.
api.interceptors.response.use(undefined, async error => {
  const config = error.config;
  const transient = ['ECONNABORTED', 'ETIMEDOUT', 'ERR_NETWORK'].includes(error.code)
    || [502, 503, 504].includes(error.response?.status);
  if (!transient || config?.method !== 'get' || config.retried || config.signal?.aborted
    || !/^\/(homepage|categories|products(?:\/[^?]*)?)$/.test(config.url)) {
    throw error;
  }
  return api.request({ ...config, retried: true, timeout: 20000 });
});

export default api;
