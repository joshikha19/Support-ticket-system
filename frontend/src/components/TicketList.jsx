import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const API = '/api/tickets';

const CATEGORIES = ['', 'billing', 'technical', 'account', 'general'];
const PRIORITIES = ['', 'low', 'medium', 'high', 'critical'];
const STATUSES = ['', 'open', 'in_progress', 'resolved', 'closed'];
const STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'];

const STATUS_LABELS = {
    open: 'Open',
    in_progress: 'In Progress',
    resolved: 'Resolved',
    closed: 'Closed',
};

export default function TicketList({ refreshKey, compact = false }) {
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({
        category: '',
        priority: '',
        status: '',
        search: '',
    });

    const fetchTickets = useCallback(async () => {
        setLoading(true);
        try {
            const params = {};
            if (filters.category) params.category = filters.category;
            if (filters.priority) params.priority = filters.priority;
            if (filters.status) params.status = filters.status;
            if (filters.search) params.search = filters.search;

            const { data } = await axios.get(`${API}/`, { params });
            setTickets(data.results || data);
        } catch (err) {
            console.error('Failed to fetch tickets:', err);
        } finally {
            setLoading(false);
        }
    }, [filters]);

    useEffect(() => {
        fetchTickets();
    }, [fetchTickets, refreshKey]);

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters((prev) => ({ ...prev, [name]: value }));
    };

    const handleStatusUpdate = async (id, newStatus) => {
        try {
            await axios.patch(`${API}/${id}/`, { status: newStatus });
            setTickets((prev) =>
                prev.map((t) => (t.id === id ? { ...t, status: newStatus } : t))
            );
        } catch (err) {
            console.error('Status update failed:', err);
        }
    };

    const truncate = (text, len = compact ? 80 : 150) =>
        text.length > len ? text.slice(0, len) + '…' : text;

    const formatDate = (dateStr) => {
        const d = new Date(dateStr);
        return d.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const displayTickets = compact ? tickets.slice(0, 5) : tickets;

    return (
        <div className="glass-card">
            <h2 className="section-title">
                <span className="icon">{compact ? '🕐' : '📋'}</span>
                {compact ? 'Recent Tickets' : 'All Tickets'}
                {!loading && (
                    <span style={{
                        marginLeft: 'auto',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                        color: 'var(--text-muted)',
                    }}>
                        {tickets.length} {tickets.length === 1 ? 'ticket' : 'tickets'}
                    </span>
                )}
            </h2>

            {/* Filters — hidden in compact mode */}
            {!compact && (
                <div className="filters-bar">
                    <input
                        type="text"
                        name="search"
                        className="search-input"
                        placeholder="🔍 Search tickets..."
                        value={filters.search}
                        onChange={handleFilterChange}
                    />
                    <select name="category" className="filter-select" value={filters.category} onChange={handleFilterChange}>
                        {CATEGORIES.map((c) => (
                            <option key={c} value={c}>{c ? c.charAt(0).toUpperCase() + c.slice(1) : 'All Categories'}</option>
                        ))}
                    </select>
                    <select name="priority" className="filter-select" value={filters.priority} onChange={handleFilterChange}>
                        {PRIORITIES.map((p) => (
                            <option key={p} value={p}>{p ? p.charAt(0).toUpperCase() + p.slice(1) : 'All Priorities'}</option>
                        ))}
                    </select>
                    <select name="status" className="filter-select" value={filters.status} onChange={handleFilterChange}>
                        {STATUSES.map((s) => (
                            <option key={s} value={s}>{s ? STATUS_LABELS[s] : 'All Statuses'}</option>
                        ))}
                    </select>
                </div>
            )}

            {/* Ticket list */}
            {loading ? (
                <div className="ticket-list">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="ticket-item">
                            <div className="skeleton" style={{ height: 14, width: '55%', marginBottom: 8 }} />
                            <div className="skeleton" style={{ height: 11, width: '85%', marginBottom: 8 }} />
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <div className="skeleton" style={{ height: 18, width: 55, borderRadius: 100 }} />
                                <div className="skeleton" style={{ height: 18, width: 50, borderRadius: 100 }} />
                                <div className="skeleton" style={{ height: 18, width: 65, borderRadius: 100 }} />
                            </div>
                        </div>
                    ))}
                </div>
            ) : displayTickets.length === 0 ? (
                <div className="empty-state">
                    <span className="empty-icon">🎫</span>
                    <p>No tickets found</p>
                    <p className="empty-sub">Create a ticket to get started — AI will classify it automatically</p>
                </div>
            ) : (
                <div className="ticket-list">
                    {displayTickets.map((ticket, index) => (
                        <div
                            key={ticket.id}
                            className={`ticket-item priority-${ticket.priority}`}
                            style={{ animationDelay: `${index * 0.06}s` }}
                        >
                            <div className="ticket-header">
                                <span className="ticket-title">{ticket.title}</span>
                            </div>
                            <div className="ticket-desc">{truncate(ticket.description)}</div>
                            <div className="ticket-meta">
                                <span className={`badge badge-${ticket.category}`}>
                                    {ticket.category}
                                </span>
                                <span className={`badge badge-${ticket.priority}`}>
                                    {ticket.priority}
                                </span>
                                <select
                                    className={`status-select status-${ticket.status}`}
                                    value={ticket.status}
                                    onChange={(e) => handleStatusUpdate(ticket.id, e.target.value)}
                                >
                                    {STATUS_OPTIONS.map((s) => (
                                        <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                                    ))}
                                </select>
                                <span className="ticket-date">{formatDate(ticket.created_at)}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
