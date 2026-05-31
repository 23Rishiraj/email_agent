import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Database, ChevronDown, ChevronUp, Mail, Clock, CheckCircle, XCircle, AlertTriangle, MessageSquare } from 'lucide-react';
import { API_BASE_URL } from '../config';

const STATUS_CONFIG = {
  PENDING:         { label: 'Queued',          color: '#64748b', icon: Clock },
  PROCESSING:      { label: 'AI Drafting',     color: '#a855f7', icon: Clock },
  PENDING_REVIEW:  { label: 'Needs Review',    color: '#f59e0b', icon: AlertTriangle },
  EMAILING:        { label: 'Sending...',      color: '#3b82f6', icon: Mail },
  EMAILED:         { label: 'Delivered',       color: '#10b981', icon: CheckCircle },
  REPLIED:         { label: 'Replied',         color: '#06b6d4', icon: MessageSquare },
  REJECTED:        { label: 'Declined',        color: '#ef4444', icon: XCircle },
  ESCALATED:       { label: 'Escalated',       color: '#f97316', icon: AlertTriangle },
};

function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || { label: status, color: '#64748b', icon: Clock };
  const Icon = config.icon;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '4px',
      background: `${config.color}20`, color: config.color,
      padding: '3px 10px', borderRadius: '4px', fontSize: '0.75rem',
      fontFamily: 'var(--font-mono)', fontWeight: 600,
      border: `1px solid ${config.color}40`
    }}>
      <Icon size={12} /> {config.label}
    </span>
  );
}

export default function CampaignHistory() {
  const { token } = useContext(AuthContext);
  const [campaigns, setCampaigns] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [candidates, setCandidates] = useState({});
  const [loading, setLoading] = useState(true);
  const [historyPage, setHistoryPage] = useState(1);

  useEffect(() => {
    if (!token) return;
    fetch(`${API_BASE_URL}/api/campaigns`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => { setCampaigns(data); setLoading(false); })
      .catch(err => { console.error(err); setLoading(false); });
  }, [token]);

  const toggleExpand = async (id) => {
    setHistoryPage(1); // Reset page on new campaign expand
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(id);

    if (!candidates[id]) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/campaigns/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        setCandidates(prev => ({ ...prev, [id]: data.candidates }));
      } catch (err) {
        console.error(err);
      }
    }
  };

  if (loading) {
    return (
      <div className="glass-panel" style={{ textAlign: 'center', padding: '4rem' }}>
        <div className="mono-text" style={{ color: 'var(--accent-primary)' }}>FETCHING_CAMPAIGN_DATA...</div>
      </div>
    );
  }

  if (campaigns.length === 0) {
    return (
      <div className="glass-panel" style={{ textAlign: 'center', padding: '4rem' }}>
        <Database size={48} color="var(--text-secondary)" style={{ opacity: 0.3, marginBottom: '1rem' }} />
        <h2 style={{ color: 'var(--text-secondary)' }}>No Campaigns Yet</h2>
        <p className="mono-text" style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
          Launch your first AI outreach campaign to see email tracking here.
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <h2 className="neon-text" style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
          <Database size={22} /> CAMPAIGN_TRACKING()
        </h2>
        <p className="mono-text" style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
          Monitor AI email delivery, replies, and candidate pipeline status in real-time.
        </p>
      </div>

      {campaigns.map(campaign => {
        const isExpanded = expandedId === campaign._id;
        const stats = campaign.stats || {};
        
        return (
          <div key={campaign._id} className="glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
            {/* Campaign Header */}
            <div
              onClick={() => toggleExpand(campaign._id)}
              className="campaign-history-row"
              style={{
                padding: '1.5rem',
                cursor: 'pointer',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                transition: 'background 0.2s',
                borderBottom: isExpanded ? '1px solid var(--border-color)' : 'none'
              }}
              onMouseOver={e => e.currentTarget.style.background = 'rgba(168,85,247,0.05)'}
              onMouseOut={e => e.currentTarget.style.background = 'transparent'}
            >
              <div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.4rem' }}>{campaign.name}</div>
                <div className="mono-text" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  Launched: {new Date(campaign.createdAt).toLocaleDateString()} at {new Date(campaign.createdAt).toLocaleTimeString()}
                </div>
              </div>

              <div className="campaign-history-stats-wrapper" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                {/* Mini Stats */}
                <div className="campaign-history-mini-stats" style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{stats.total || 0} total</span>
                  <span style={{ color: '#10b981' }}>{stats.emailed || 0} sent</span>
                  <span style={{ color: '#06b6d4' }}>{stats.replied || 0} replied</span>
                  <span style={{ color: '#f59e0b' }}>{stats.pending || 0} review</span>
                </div>
                
                <StatusBadge status={campaign.status} />
                {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </div>
            </div>

            {/* Expanded Candidate Table */}
            {isExpanded && (() => {
              const historyLimit = 10;
              const campaignCandidates = candidates[campaign._id] || [];
              const totalHistoryPages = Math.max(1, Math.ceil(campaignCandidates.length / historyLimit));
              const currentHistoryPage = Math.min(historyPage, totalHistoryPages);
              const paginatedHistory = campaignCandidates.slice((currentHistoryPage - 1) * historyLimit, currentHistoryPage * historyLimit);

              return (
                <div style={{ padding: '1rem 1.5rem 1.5rem' }}>
                  {candidates[campaign._id] ? (
                    campaignCandidates.length > 0 ? (
                      <>
                        <div className="table-container-scroll">
                          <table style={{ width: '100%', minWidth: '700px', textAlign: 'left', borderCollapse: 'collapse', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
                            <thead>
                              <tr style={{ color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-color)' }}>
                                <th style={{ padding: '0.8rem 0' }}>Candidate</th>
                                <th style={{ padding: '0.8rem 0' }}>Email</th>
                                <th style={{ padding: '0.8rem 0' }}>Status</th>
                                <th style={{ padding: '0.8rem 0' }}>Confidence</th>
                                <th style={{ padding: '0.8rem 0' }}>Updated</th>
                              </tr>
                            </thead>
                            <tbody>
                              {paginatedHistory.map(c => (
                                <tr key={c._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                                  <td style={{ padding: '0.8rem 0', color: 'var(--text-primary)' }}>
                                    {c.firstName} {c.lastName}
                                  </td>
                                  <td style={{ padding: '0.8rem 0', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                                    {c.email}
                                  </td>
                                  <td style={{ padding: '0.8rem 0' }}>
                                    <StatusBadge status={c.status} />
                                  </td>
                                  <td style={{ padding: '0.8rem 0' }}>
                                    {c.confidenceScore != null ? (
                                      <span style={{
                                        color: c.confidenceScore > 0.8 ? '#10b981' : c.confidenceScore > 0.5 ? '#f59e0b' : '#ef4444',
                                        fontWeight: 600
                                      }}>
                                        {Math.round(c.confidenceScore * 100)}%
                                      </span>
                                    ) : (
                                      <span style={{ color: 'var(--text-secondary)' }}>—</span>
                                    )}
                                  </td>
                                  <td style={{ padding: '0.8rem 0', color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                                    {new Date(c.updatedAt).toLocaleTimeString()}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {/* Pagination controls */}
                        {campaignCandidates.length > historyLimit && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', padding: '0.5rem 0', borderTop: '1px solid rgba(255,255,255,0.05)', fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>
                            <span style={{ color: 'var(--text-secondary)' }}>
                              Page {currentHistoryPage} of {totalHistoryPages}
                            </span>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button
                                onClick={() => setHistoryPage(prev => Math.max(prev - 1, 1))}
                                disabled={currentHistoryPage === 1}
                                className="btn btn-secondary"
                                style={{ padding: '0.2rem 0.6rem', fontSize: '0.72rem' }}
                              >
                                PREVIOUS
                              </button>
                              <button
                                onClick={() => setHistoryPage(prev => Math.min(prev + 1, totalHistoryPages))}
                                disabled={currentHistoryPage === totalHistoryPages}
                                className="btn btn-secondary"
                                style={{ padding: '0.2rem 0.6rem', fontSize: '0.72rem' }}
                              >
                                NEXT
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="mono-text" style={{ color: 'var(--text-secondary)', padding: '2rem', textAlign: 'center' }}>
                        No candidates found for this campaign.
                      </div>
                    )
                  ) : (
                    <div className="mono-text" style={{ color: 'var(--accent-primary)', padding: '2rem', textAlign: 'center' }}>
                      LOADING_CANDIDATES...
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        );
      })}
    </div>
  );
}
