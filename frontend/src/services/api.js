import axios from 'axios';
import { auth } from '../config/firebase';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

export const api = axios.create({
  baseURL,
  timeout: 60000,
});

api.interceptors.request.use(async (config) => {
  if (auth?.currentUser) {
    try {
      const token = await auth.currentUser.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    } catch {
      // Let backend respond 401 if token refresh fails
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      error.friendlyMessage =
        'Unable to reach the server. Please check your connection or ensure the backend is running.';
    } else {
      error.friendlyMessage =
        error.response.data?.error ||
        error.response.data?.detail ||
        error.response.data?.message ||
        `Request failed (HTTP ${error.response.status}).`;
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error?.friendlyMessage || error?.response?.data?.error || error?.message || fallback;
}
