import jwt_decode from "jwt-decode";

// The login token (JWT) is kept in localStorage. It carries the account id and the role,
// so a page reload keeps the user logged in. The server checks the same token on every
// request (backend/middleware/auth.js); the role read here only decides what the UI shows.
const TOKEN_KEY = 'token';
const NAME_KEY = 'username';

export const getToken = () => localStorage.getItem(TOKEN_KEY);

// { id, role } of the logged-in user, or null for guests and expired tokens
export const currentSession = () => {
    const t = getToken();
    if (!t) return null;
    try {
        const payload = jwt_decode(t);
        if (!payload.id || !payload.role) return null;
        if (payload.exp && payload.exp * 1000 < Date.now()) return null;
        return { id: payload.id, role: payload.role, name: localStorage.getItem(NAME_KEY) || '' };
    } catch (e) {
        return null;
    }
}

// Id of the logged-in user. Returns null for guests.
export const currentUserId = () => {
    const session = currentSession();
    return session ? session.id : null;
}

export const saveSession = (token, name) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(NAME_KEY, name || '');
}

export const clearSession = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(NAME_KEY);
}

export const ROLE_LABELS = {
    admin: 'Admin',
    instructor: 'Instructor',
    individual: 'Individual trainee',
    corporate: 'Corporate trainee',
};
