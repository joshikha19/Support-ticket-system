import { useState, useEffect, useRef } from 'react';
import axios from 'axios';

const API = '/api/tickets/stats/';

function AnimatedNumber({ value, suffix = '' }) {
    const [display, setDisplay] = useState(0);
    const ref = useRef(null);

    useEffect(() => {
        const target = typeof value === 'number' ? value : parseFloat(value) || 0;
        const duration = 800;
        const start = performance.now();
        const from = 0;

        const animate = (now) => {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            // ease-out cubic
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = from + (target - from) * eased;

            if (Number.isInteger(target)) {
                setDisplay(Math.round(current));
            } else {
                setDisplay(parseFloat(current.toFixed(1)));
            }

            if (progress < 1) {
                ref.current = requestAnimationFrame(animate);
            }
        };

        ref.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(ref.current);
    }, [value]);

    return <>{display}{suffix}</>;
}

export default function StatsDashboard({ refreshKey, mini = false }) {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            setLoading(true);
            try {
                const { data } = await axios.get(API);
                setStats(data);
            } catch (err) {
                console.error('Failed to fetch stats:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, [refreshKey]);

    if (loading) {
        return (
            <div className={mini ? 'mini-stats' : ''}>
                <div className="stats-hero">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="stat-card">
                            <div className="skeleton" style={{ height: 18, width: 18, borderRadius: '50%', marginBottom: 10 }} />
                            <div className="skeleton" style={{ height: 28, width: '45%', marginBottom: 6 }} />
                            <div className="skeleton" style={{ height: 10, width: '65%' }} />
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (!stats) return null;

    const openRate = stats.total_tickets > 0
        ? Math.round((stats.open_tickets / stats.total_tickets) * 100)
        : 0;

    const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1).replace('_', ' ');

    const getMaxCount = (breakdown) => {
        const values = Object.values(breakdown || {});
        return Math.max(...values, 1);
    };

    const priorityMax = getMaxCount(stats.priority_breakdown);
    const categoryMax = getMaxCount(stats.category_breakdown);

    return (
        <div className={mini ? 'mini-stats' : ''}>
            {/* ── Stat Cards ── */}
            <div className="stats-hero">
                <div className="stat-card">
                    <span className="stat-icon">🎫</span>
                    <div className="stat-value">
                        <AnimatedNumber value={stats.total_tickets} />
                    </div>
                    <div className="stat-label">Total Tickets</div>
                </div>
                <div className="stat-card">
                    <span className="stat-icon">📂</span>
                    <div className="stat-value">
                        <AnimatedNumber value={stats.open_tickets} />
                    </div>
                    <div className="stat-label">Open</div>
                </div>
                <div className="stat-card">
                    <span className="stat-icon">📈</span>
                    <div className="stat-value">
                        <AnimatedNumber value={stats.avg_tickets_per_day} />
                    </div>
                    <div className="stat-label">Avg / Day</div>
                </div>
                <div className="stat-card">
                    <span className="stat-icon">⚡</span>
                    <div className="stat-value">
                        <AnimatedNumber value={openRate} suffix="%" />
                    </div>
                    <div className="stat-label">Open Rate</div>
                </div>
            </div>

            {/* ── Breakdowns (only in full mode) ── */}
            {!mini && (
                <div className="breakdowns-grid">
                    {/* Priority breakdown */}
                    <div className="breakdown-card">
                        <div className="breakdown-header">
                            <div className="breakdown-title">🔥 By Priority</div>
                            <span className="breakdown-total">{stats.total_tickets} tickets</span>
                        </div>
                        <div className="progress-list">
                            {Object.entries(stats.priority_breakdown || {}).length > 0 ? (
                                Object.entries(stats.priority_breakdown).map(([key, val]) => (
                                    <div key={key} className="progress-item">
                                        <div className="progress-label-row">
                                            <span className="progress-name">{capitalize(key)}</span>
                                            <span className="progress-count">{val}</span>
                                        </div>
                                        <div className="progress-track">
                                            <div
                                                className={`progress-fill fill-${key}`}
                                                style={{ width: `${(val / priorityMax) * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="no-data-text">No data yet</div>
                            )}
                        </div>
                    </div>

                    {/* Category breakdown */}
                    <div className="breakdown-card">
                        <div className="breakdown-header">
                            <div className="breakdown-title">📁 By Category</div>
                            <span className="breakdown-total">{stats.total_tickets} tickets</span>
                        </div>
                        <div className="progress-list">
                            {Object.entries(stats.category_breakdown || {}).length > 0 ? (
                                Object.entries(stats.category_breakdown).map(([key, val]) => (
                                    <div key={key} className="progress-item">
                                        <div className="progress-label-row">
                                            <span className="progress-name">{capitalize(key)}</span>
                                            <span className="progress-count">{val}</span>
                                        </div>
                                        <div className="progress-track">
                                            <div
                                                className={`progress-fill fill-${key}`}
                                                style={{ width: `${(val / categoryMax) * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="no-data-text">No data yet</div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
