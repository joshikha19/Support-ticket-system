import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
    const { login, register } = useAuth();
    const [mode, setMode] = useState('login'); // 'login' | 'register'
    const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            if (mode === 'register') {
                if (form.password !== form.confirm) {
                    setError('Passwords do not match');
                    setLoading(false);
                    return;
                }
                if (form.password.length < 6) {
                    setError('Password must be at least 6 characters');
                    setLoading(false);
                    return;
                }
                await register(form.username, form.email, form.password);
            } else {
                await login(form.username, form.password);
            }
        } catch (err) {
            const data = err.response?.data;
            if (data) {
                // DRF returns errors as { field: [messages] } or { detail: "msg" }
                if (data.detail) {
                    setError(data.detail);
                } else {
                    const firstError = Object.values(data).flat()[0];
                    setError(typeof firstError === 'string' ? firstError : 'Something went wrong');
                }
            } else {
                setError('Network error — is the server running?');
            }
        } finally {
            setLoading(false);
        }
    };

    const switchMode = () => {
        setMode((m) => (m === 'login' ? 'register' : 'login'));
        setError('');
    };

    return (
        <div className="auth-page">
            <div className="auth-container">
                {/* Left: branding panel */}
                <div className="auth-brand">
                    <div className="auth-brand-content">
                        <div className="auth-logo">
                            <span className="auth-logo-icon">🎫</span>
                        </div>
                        <h1 className="auth-brand-title">TicketFlow</h1>
                        <p className="auth-brand-subtitle">
                            AI-powered support ticket management
                        </p>
                        <div className="auth-features">
                            <div className="auth-feature">
                                <span>🤖</span>
                                <span>Smart AI Classification</span>
                            </div>
                            <div className="auth-feature">
                                <span>📊</span>
                                <span>Real-time Analytics</span>
                            </div>
                            <div className="auth-feature">
                                <span>⚡</span>
                                <span>Priority Management</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right: form panel */}
                <div className="auth-form-panel">
                    <div className="auth-form-wrapper">
                        <h2 className="auth-form-title">
                            {mode === 'login' ? 'Welcome back' : 'Create account'}
                        </h2>
                        <p className="auth-form-subtitle">
                            {mode === 'login'
                                ? 'Sign in to manage your tickets'
                                : 'Get started with TicketFlow'}
                        </p>

                        {error && (
                            <div className="auth-error">
                                <span>⚠️</span> {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="auth-form">
                            <div className="auth-field">
                                <label htmlFor="username">Username</label>
                                <input
                                    id="username"
                                    name="username"
                                    type="text"
                                    placeholder="Enter username"
                                    value={form.username}
                                    onChange={handleChange}
                                    required
                                    autoFocus
                                />
                            </div>

                            {mode === 'register' && (
                                <div className="auth-field">
                                    <label htmlFor="email">Email</label>
                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        placeholder="you@example.com"
                                        value={form.email}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            )}

                            <div className="auth-field">
                                <label htmlFor="password">Password</label>
                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    placeholder={mode === 'login' ? 'Enter password' : 'Min 6 characters'}
                                    value={form.password}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            {mode === 'register' && (
                                <div className="auth-field">
                                    <label htmlFor="confirm">Confirm Password</label>
                                    <input
                                        id="confirm"
                                        name="confirm"
                                        type="password"
                                        placeholder="Re-enter password"
                                        value={form.confirm}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            )}

                            <button type="submit" className="auth-submit" disabled={loading}>
                                {loading ? (
                                    <>
                                        <span className="spinner" style={{ borderTopColor: '#fff' }} />
                                        {mode === 'login' ? 'Signing in…' : 'Creating account…'}
                                    </>
                                ) : (
                                    mode === 'login' ? 'Sign In' : 'Create Account'
                                )}
                            </button>
                        </form>

                        <p className="auth-switch">
                            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
                            <button type="button" className="auth-switch-btn" onClick={switchMode}>
                                {mode === 'login' ? 'Sign up' : 'Sign in'}
                            </button>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
