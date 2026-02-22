import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

export function useAuth() {
    return useContext(AuthContext);
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // ── Axios interceptor: attach token to every request ──
    useEffect(() => {
        const id = axios.interceptors.request.use((config) => {
            const token = localStorage.getItem('access_token');
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
            return config;
        });
        return () => axios.interceptors.request.eject(id);
    }, []);

    // ── Axios interceptor: auto-refresh on 401 ──
    useEffect(() => {
        const id = axios.interceptors.response.use(
            (res) => res,
            async (err) => {
                const original = err.config;
                if (
                    err.response?.status === 401 &&
                    !original._retry &&
                    localStorage.getItem('refresh_token')
                ) {
                    original._retry = true;
                    try {
                        const { data } = await axios.post('/api/auth/refresh/', {
                            refresh: localStorage.getItem('refresh_token'),
                        });
                        localStorage.setItem('access_token', data.access);
                        if (data.refresh) {
                            localStorage.setItem('refresh_token', data.refresh);
                        }
                        original.headers.Authorization = `Bearer ${data.access}`;
                        return axios(original);
                    } catch {
                        logout();
                    }
                }
                return Promise.reject(err);
            }
        );
        return () => axios.interceptors.response.eject(id);
    }, []);

    // ── Check if we already have a valid session ──
    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) {
            setLoading(false);
            return;
        }
        axios
            .get('/api/auth/me/')
            .then(({ data }) => setUser(data))
            .catch(() => {
                localStorage.removeItem('access_token');
                localStorage.removeItem('refresh_token');
            })
            .finally(() => setLoading(false));
    }, []);

    const login = useCallback(async (username, password) => {
        const { data } = await axios.post('/api/auth/login/', { username, password });
        localStorage.setItem('access_token', data.access);
        localStorage.setItem('refresh_token', data.refresh);
        // Fetch user profile
        const me = await axios.get('/api/auth/me/');
        setUser(me.data);
        return me.data;
    }, []);

    const register = useCallback(async (username, email, password) => {
        const { data } = await axios.post('/api/auth/register/', {
            username,
            email,
            password,
        });
        localStorage.setItem('access_token', data.tokens.access);
        localStorage.setItem('refresh_token', data.tokens.refresh);
        setUser(data.user);
        return data.user;
    }, []);

    const logout = useCallback(() => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        setUser(null);
    }, []);

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
}
