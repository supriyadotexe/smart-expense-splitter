import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

let navigateFn = null;
export const setNavigate = (fn) => { navigateFn = fn; };

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('billbuddy_user');
      if (navigateFn) navigateFn('/auth');
      else window.location.href = '/auth';
    }
    return Promise.reject(err);
  }
);

export default api;