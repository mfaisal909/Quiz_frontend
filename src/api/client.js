import axios from 'axios';

const TOKEN_KEY = 'smartquiz_token';

// Determine API base URL:
// - In development with Vite, the proxy handles /api forwarding
// - In production, use same-origin /api (proxied by Nginx)
// - Fallback to VITE_API_TARGET if explicitly set
const isDevelopment = import.meta.env.DEV;
const apiBaseURL = isDevelopment
  ? import.meta.env.VITE_API_URL || '/api'
  : import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: apiBaseURL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json'
  },
  timeout: 20000
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const config = error.config;
    const retryable = config && !config.retried && (
      error.response?.data?.retryable === true ||
      (!error.response && error.code !== 'ERR_CANCELED')
    );
    const safeToRetry =
      !config?.method ||
      ['get', 'head', 'options'].includes(config.method.toLowerCase()) ||
      config.url?.includes('/auth/login');

    if (retryable && safeToRetry) {
      config.retried = true;
      await new Promise((resolve) => setTimeout(resolve, 700));
      return api(config);
    }

    if (status === 401) {
      const isLoginRequest = config?.url?.includes('/auth/login');
      if (!isLoginRequest) {
        window.dispatchEvent(new CustomEvent('smartquiz:auth-expired'));
      }
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return (
    error?.response?.data?.details?.[0]?.message ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

export { TOKEN_KEY };
export default api;
