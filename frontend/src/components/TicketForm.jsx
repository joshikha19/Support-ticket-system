import { useState, useRef, useCallback } from 'react';
import axios from 'axios';

const API = '/api/tickets';

const CATEGORIES = ['billing', 'technical', 'account', 'general'];
const PRIORITIES = ['low', 'medium', 'high', 'critical'];

export default function TicketForm({ onTicketCreated }) {
    const [form, setForm] = useState({
        title: '',
        description: '',
        category: 'general',
        priority: 'medium',
    });
    const [classifying, setClassifying] = useState(false);
    const [suggested, setSuggested] = useState({ category: null, priority: null });
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const debounceRef = useRef(null);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));

        if (name === 'description' && value.trim().length > 20) {
            clearTimeout(debounceRef.current);
            debounceRef.current = setTimeout(() => classifyDescription(value), 800);
        }
    };

    const classifyDescription = useCallback(async (description) => {
        setClassifying(true);
        try {
            const { data } = await axios.post(`${API}/classify/`, { description });
            if (data.suggested_category) {
                setForm((prev) => ({ ...prev, category: data.suggested_category }));
                setSuggested((prev) => ({ ...prev, category: data.suggested_category }));
            }
            if (data.suggested_priority) {
                setForm((prev) => ({ ...prev, priority: data.suggested_priority }));
                setSuggested((prev) => ({ ...prev, priority: data.suggested_priority }));
            }
        } catch {
            // Silently ignore
        } finally {
            setClassifying(false);
        }
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await axios.post(`${API}/`, form);
            setForm({ title: '', description: '', category: 'general', priority: 'medium' });
            setSuggested({ category: null, priority: null });
            setSuccess(true);
            setTimeout(() => {
                setSuccess(false);
                onTicketCreated?.();
            }, 1500);
        } catch (err) {
            console.error('Submit failed:', err);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="glass-card">
            <h2 className="section-title">
                <span className="icon">✨</span> New Ticket
                {classifying && (
                    <span style={{
                        marginLeft: 'auto',
                        fontSize: '0.72rem',
                        color: 'var(--accent-purple)',
                        fontWeight: 500,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem'
                    }}>
                        <span className="spinner" style={{ width: 12, height: 12, borderWidth: '1.5px' }} />
                        AI Analyzing
                    </span>
                )}
            </h2>

            {success && (
                <div className="success-toast">
                    <span style={{ fontSize: '1.1rem' }}>✅</span>
                    Ticket created! Redirecting to tickets...
                </div>
            )}

            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label htmlFor="title">Title</label>
                    <input
                        id="title"
                        name="title"
                        type="text"
                        className="form-input"
                        placeholder="Brief summary of the issue"
                        value={form.title}
                        onChange={handleChange}
                        maxLength={200}
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="description">
                        Description
                        <span style={{
                            fontWeight: 400,
                            color: 'var(--text-dim)',
                            textTransform: 'none',
                            letterSpacing: 0,
                            marginLeft: '0.5rem',
                            fontSize: '0.72rem'
                        }}>
                            — AI will auto-classify
                        </span>
                    </label>
                    <textarea
                        id="description"
                        name="description"
                        className="form-textarea"
                        placeholder="Describe the issue in detail. The more you write, the better the AI classification..."
                        value={form.description}
                        onChange={handleChange}
                        required
                    />
                    {classifying && (
                        <div className="classify-loader">
                            <span className="spinner" style={{ borderTopColor: 'var(--accent-purple)' }} />
                            🧠 AI is analyzing your description...
                        </div>
                    )}
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label htmlFor="category">
                            Category
                            {suggested.category && (
                                <span className="suggestion-badge">✦ AI</span>
                            )}
                        </label>
                        <select
                            id="category"
                            name="category"
                            className="form-select"
                            value={form.category}
                            onChange={handleChange}
                        >
                            {CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                    {c.charAt(0).toUpperCase() + c.slice(1)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="priority">
                            Priority
                            {suggested.priority && (
                                <span className="suggestion-badge">✦ AI</span>
                            )}
                        </label>
                        <select
                            id="priority"
                            name="priority"
                            className="form-select"
                            value={form.priority}
                            onChange={handleChange}
                        >
                            {PRIORITIES.map((p) => (
                                <option key={p} value={p}>
                                    {p.charAt(0).toUpperCase() + p.slice(1)}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <button
                    type="submit"
                    className="btn-submit"
                    disabled={submitting || !form.title.trim() || !form.description.trim()}
                >
                    {submitting ? (
                        <>Submitting <span className="spinner" /></>
                    ) : (
                        <>🚀 Submit Ticket</>
                    )}
                </button>
            </form>
        </div>
    );
}
