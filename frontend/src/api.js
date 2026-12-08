import axios from 'axios';

// Shared axios instance configured with the backend API base URL
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

export default api;
