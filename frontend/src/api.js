import axios from "axios";
import { getToken, clearSession } from "./auth";

// All API calls go through this axios instance. Paths are relative, so the dev server
// proxy (package.json "proxy") or the production host decides where the API lives.
const api = axios.create();

// send the login token with every request
api.interceptors.request.use((config) => {
    const token = getToken();
    if (token) {
        config.headers.Authorization = 'Bearer ' + token;
    }
    return config;
});

// A 401 on a request that carried a token means the token expired or the account is gone:
// forget it and send the user to the login page.
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response && error.response.status;
        const url = (error.config && error.config.url) || '';
        if (status === 401 && getToken() && !url.startsWith('/login')) {
            clearSession();
            window.location.assign('/login?expired=1');
        }
        return Promise.reject(error);
    }
);

// Text of an API error for showing next to a form
export const errorText = (error, fallback = 'Something went wrong. Please try again.') => {
    const data = error && error.response && error.response.data;
    if (typeof data === 'string' && data && data.length < 200) return data;
    if (data && (data.error || data.message)) return data.error || data.message;
    if (error && !error.response) return 'The server could not be reached.';
    return fallback;
};

export default api;
