import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useNavigate } from 'react-router-dom';
import { Sliders, Mail, MessageSquare, AlertTriangle, ArrowRight, User, Database, CheckCircle, RefreshCw, X, Search } from 'lucide-react';
import { API_BASE_URL } from '../config';

const generateDraftSuggestions = (candidate) => {
  const name = candidate.firstName || 'Candidate';
  const role = candidate.role || 'Software Engineer';
  const skills = (candidate.skills && candidate.skills.length > 0) ? candidate.skills.join(', ') : 'your technical stack';
  
  return [
    {
      title: "Variant A: Tech & Focus",
      subject: `Deep dive into your ${role} expertise at ACME Corp`,
      body: `Hi ${name},\n\nI was reviewing your profile and was extremely impressed by your solid background in ${role} roles. Your extensive experience with ${skills} is a perfect match for what we are building here at ACME Corp.\n\nWe are actively scaling our core engineering division and are looking for folks who can own high-impact projects. Given your background, I'd love to chat and share more details about our roadmap, tech stack, and remote-first setup.\n\nDo you have 15 minutes to sync this week?\n\nBest regards,\nACME Recruiting Team`
    },
    {
      title: "Variant B: Casual & Startup",
      subject: `Hey ${name} — loved your background! Quick chat?`,
      body: `Hey ${name},\n\nHope your week is going great. I stumbled across your profile and noticed your awesome experience in building high-fidelity systems as a ${role}.\n\nWe're currently scaling our engineering crew at ACME Corp, and your expertise with ${skills} immediately caught my attention. We're a tight-knit team moving fast with fresh Series A funding, zero bureaucracy, and a state-of-the-art AI stack.\n\nIf you're open to exploring new growth opportunities, let me know if a quick 10-minute touchbase makes sense this week.\n\nCheers,\nACME Recruiting Team`
    },
    {
      title: "Variant C: Direct & Benefits-First",
      subject: `Remote ${role} role at ACME Corp (Matched on ${candidate.skills?.[0] || 'your tech stack'})`,
      body: `Hi ${name},\n\nI'll keep this short: ACME Corp is expanding, and we are looking for a talented ${role} to join our remote-first, high-autonomy team.\n\nWhy ACME?\n- Remote-first workspace with flexible working hours\n- Competitive cash package + generous early equity\n- Matched directly on your expert skills: ${skills}\n\nI'd love to jump on a quick call to talk about your recent projects and see if there's a mutual fit. Let me know what days/times work best for you.\n\nBest,\nACME Recruiting Team`
    }
  ];
};

// Status Config inline fallback
const STATUS_CONFIG = {
  PENDING:         { label: 'Queued',          color: '#64748b' },
  PROCESSING:      { label: 'AI Drafting',     color: '#a855f7' },
  PENDING_REVIEW:  { label: 'Needs Review',    color: '#f59e0b' },
  EMAILING:        { label: 'Sending...',      color: '#3b82f6' },
  EMAILED:         { label: 'Delivered',       color: '#10b981' },
  REPLIED:         { label: 'Replied',         color: '#06b6d4' },
  REJECTED:        { label: 'Declined',        color: '#ef4444' },
  ESCALATED:       { label: 'Escalated',       color: '#f97316' },
};

function StatusBadgeLocal({ status }) {
  const config = STATUS_CONFIG[status] || { label: status, color: '#64748b' };
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '4px',
      background: `${config.color}15`, color: config.color,
      padding: '2px 8px', borderRadius: '4px', fontSize: '0.7rem',
      fontFamily: 'var(--font-mono)', fontWeight: 600,
      border: `1px solid ${config.color}30`
    }}>
      {config.label.toUpperCase()}
    </span>
  );
}

export default function HumanOversight() {
  const { token, user } = useContext(AuthContext);
  const { addToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && user.role === 'admin') {
      navigate('/admin', { replace: true });
    }
  }, [user, navigate]);
  
  // Dashboard navigation tab: 'review' or 'inbox'
  const [activeTab, setActiveTab] = useState('review');

  // Draft review states
  const [candidates, setCandidates] = useState([]);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [editedDraft, setEditedDraft] = useState('');
  const [editedSubject, setEditedSubject] = useState('');
  const [showVariationsModal, setShowVariationsModal] = useState(false);

  // Inbox replied states
  const [repliedCandidates, setRepliedCandidates] = useState([]);
  const [selectedReplied, setSelectedReplied] = useState(null);
  const [interactions, setInteractions] = useState([]);

  // Campaign-wise grouping states
  const [selectedCampaignReview, setSelectedCampaignReview] = useState(null);
  const [selectedCampaignInbox, setSelectedCampaignInbox] = useState(null);

  // Global search states
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [globalSearchResults, setGlobalSearchResults] = useState([]);
  const [isSearchingGlobal, setIsSearchingGlobal] = useState(false);

  // Fetch pending review drafts
  const fetchReviews = () => {
    fetch(`${API_BASE_URL}/api/campaigns/pending-review`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch pending review list.');
        return res.json();
      })
      .then(data => setCandidates(data))
      .catch(err => {
        console.error(err);
        addToast('Error loading pending drafts.', 'error');
      });
  };

  // Fetch candidate replies
  const fetchReplied = () => {
    fetch(`${API_BASE_URL}/api/campaigns/replied-inbox`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch replied inbox.');
        return res.json();
      })
      .then(data => setRepliedCandidates(data))
      .catch(err => {
        console.error(err);
        addToast('Error loading inbound replies.', 'error');
      });
  };

  useEffect(() => {
    if (token) {
      fetchReviews();
      fetchReplied();
    }
  }, [token]);

  // Periodic auto-check for new emails every 10 seconds to notify recruiter
  useEffect(() => {
    if (!token) return;
    const interval = setInterval(() => {
      // Quiet check
      fetch(`${API_BASE_URL}/api/campaigns/replied-inbox`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          // If counts changed, alert the user with a notification toast!
          if (data.length > repliedCandidates.length && repliedCandidates.length > 0) {
            addToast('📩 New candidate email reply matched & processed!', 'success', 5000);
          }
          setRepliedCandidates(data);
        })
        .catch(console.error);
    }, 10000);

    return () => clearInterval(interval);
  }, [token, repliedCandidates]);

  // Handle draft selection
  const handleSelect = (candidate) => {
    setSelectedCandidate(candidate);
    setEditedDraft(candidate.draftEmail || '');
    setEditedSubject(candidate.draftSubject || '');
  };

  // Handle replied selection & conversation history timeline
  const handleSelectReplied = (candidate) => {
    setSelectedReplied(candidate);
    fetch(`${API_BASE_URL}/api/campaigns/candidate/${candidate._id}/interactions`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) throw new Error('Failed to load timeline.');
        return res.json();
      })
      .then(data => setInteractions(data))
      .catch(err => {
        console.error(err);
        addToast('Error loading timeline history.', 'error');
      });
  };

  // Draft operations (approve, reject, edit, regenerate)
  const handleAction = async (action, additionalContext = '') => {
    if (!selectedCandidate) return;

    try {
      const url = `${API_BASE_URL}/api/human-override/${selectedCandidate._id}/${action}`;
      
      let bodyData = {};
      if (action === 'edit') {
        bodyData = { newBody: editedDraft, newSubject: editedSubject };
      } else if (action === 'approve') {
        bodyData = { newSubject: editedSubject };
      } else if (action === 'regenerate') {
        bodyData = { additionalContext };
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(bodyData)
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || `Failed to execute ${action}`);
      }
      
      if (action === 'regenerate') {
        addToast('AI Draft regeneration queued. Rewriting email...', 'info');
        setTimeout(() => {
          fetch(`${API_BASE_URL}/api/campaigns/pending-review`, {
            headers: { Authorization: `Bearer ${token}` }
          })
            .then(res => res.json())
            .then(data => {
              setCandidates(data);
              const updated = data.find(c => c._id === selectedCandidate._id);
              if (updated) {
                setSelectedCandidate(updated);
                setEditedDraft(updated.draftEmail);
                setEditedSubject(updated.draftSubject || '');
                addToast('AI successfully completed new email rewrite!', 'success');
              } else {
                setSelectedCandidate(null);
                setEditedDraft('');
                setEditedSubject('');
              }
            });
        }, 1000);
      } else {
        if (action === 'approve') {
          addToast(`Draft approved! Email sent to ${selectedCandidate.firstName}.`, 'success');
        } else if (action === 'reject') {
          addToast('Draft rejected. outreach halted.', 'warning');
        } else if (action === 'edit') {
          addToast('Manual draft updates saved successfully.', 'success');
        }
        
        // Remove from current list view
        setCandidates(candidates.filter(c => c._id !== selectedCandidate._id));
        setSelectedCandidate(null);
        setEditedDraft('');
        setEditedSubject('');
      }
    } catch (error) {
      console.error('Action error:', error);
      addToast(`Action failed: ${error.message}`, 'error');
    }
  };

  const handleRegenerateClick = () => {
    const promptInstructions = prompt("Enter additional context or instruction for the AI (optional):", "Mention our new signing bonus and remote-first setup.");
    if (promptInstructions !== null) {
      handleAction('regenerate', promptInstructions);
    }
  };

  const handleGlobalSearch = async (val) => {
    setGlobalSearchQuery(val);
    if (!val.trim()) {
      setGlobalSearchResults([]);
      return;
    }
    setIsSearchingGlobal(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/campaigns/candidates/search-global?q=${encodeURIComponent(val)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to search candidates');
      setGlobalSearchResults(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearchingGlobal(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Upper header */}
      <div>
        <h2 className="neon-text">{user?.role === 'admin' ? 'ADMIN_DASHBOARD()' : 'RECRUITER_DASHBOARD()'}</h2>
        <p className="mono-text" style={{ color: 'var(--text-secondary)' }}>
          {user?.role === 'admin' 
            ? 'Administrative oversight: inspect active candidate response inbox and outbound queue status.'
            : 'Human-in-the-loop email review queue and inbox replies matched via Gmail IMAP.'}
        </p>
      </div>

      {/* Tab Selectors */}
      <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.8rem', marginBottom: '0.5rem' }}>
        <button 
          onClick={() => setActiveTab('review')}
          className={`btn ${activeTab === 'review' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ padding: '0.5rem 1.2rem', fontSize: '0.78rem' }}
        >
          <Sliders size={14} /> REVIEW_DRAFTS ({candidates.length})
        </button>
        <button 
          onClick={() => { setActiveTab('inbox'); fetchReplied(); }}
          className={`btn ${activeTab === 'inbox' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ padding: '0.5rem 1.2rem', fontSize: '0.78rem', position: 'relative' }}
        >
          <Mail size={14} /> INBOUND_REPLIES ({repliedCandidates.length})
          {repliedCandidates.length > 0 && (
            <span style={{
              position: 'absolute',
              top: '-4px',
              right: '-4px',
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: 'var(--accent-green)',
              boxShadow: '0 0 8px var(--accent-green)'
            }} />
          )}
        </button>
        <button 
          onClick={() => setActiveTab('search')}
          className={`btn ${activeTab === 'search' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ padding: '0.5rem 1.2rem', fontSize: '0.78rem' }}
        >
          <Search size={14} /> SEARCH_CANDIDATES
        </button>
      </div>

      {activeTab === 'review' && (
        /* ==========================================
           TAB 1: DRAFTS REVIEW PORTAL
           ========================================== */
        <div>
          {!selectedCampaignReview ? (
            /* Campaign Lobby for Review drafts */
            <div className="glass-panel">
              <h3 className="mono-text" style={{ marginTop: 0, marginBottom: '1.5rem', fontSize: '0.9rem', color: 'var(--accent-primary)' }}>
                SELECT_CAMPAIGN_WORKSPACE_TO_REVIEW()
              </h3>
              
              {(() => {
                const reviewCampaigns = [];
                candidates.forEach(c => {
                  const campaign = c.campaignId || { _id: 'unlaunched', name: 'Candidate Pool (Unlaunched)' };
                  let existing = reviewCampaigns.find(rc => rc._id === campaign._id);
                  if (!existing) {
                    existing = { _id: campaign._id, name: campaign.name, count: 0 };
                    reviewCampaigns.push(existing);
                  }
                  existing.count++;
                });

                if (reviewCampaigns.length === 0) {
                  return (
                    <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
                      <CheckCircle size={32} color="var(--accent-green)" style={{ marginBottom: '0.8rem', opacity: 0.6 }} />
                      <div className="mono-text" style={{ fontSize: '0.85rem' }}>ALL_CAUGHT_UP()</div>
                      <p style={{ fontSize: '0.75rem', margin: '4px 0 0' }}>No active campaigns have outreach drafts pending review.</p>
                    </div>
                  );
                }

                return (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.2rem' }}>
                    {reviewCampaigns.map(camp => (
                      <div 
                        key={camp._id} 
                        className="glass-panel" 
                        style={{ 
                          margin: 0, 
                          padding: '1.5rem', 
                          borderLeft: '4px solid var(--accent-primary)',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          background: 'rgba(255,255,255,0.02)',
                        }}
                        onClick={() => setSelectedCampaignReview(camp)}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-2px)';
                          e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                          e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.3)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1rem' }}>
                          <div style={{ background: 'rgba(168, 85, 247, 0.15)', color: 'var(--accent-primary)', padding: '0.5rem', borderRadius: '8px' }}>
                            <Database size={20} />
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <h4 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-primary)', wordBreak: 'break-all', fontFamily: 'var(--font-mono)' }}>
                              {camp.name.toUpperCase()}
                            </h4>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                              CAMPAIGN_WORKSPACE
                            </span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', fontFamily: 'var(--font-mono)', marginBottom: '1.2rem' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>PENDING_REVIEWS:</span>
                          <span style={{ 
                            background: 'rgba(245, 158, 11, 0.15)',
                            color: '#f59e0b',
                            padding: '2px 8px',
                            borderRadius: '4px',
                            fontWeight: 'bold'
                          }}>
                            {camp.count} NEEDS REVIEW
                          </span>
                        </div>

                        <button 
                          className="btn btn-primary"
                          style={{ width: '100%', fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', padding: '0.4rem' }}
                        >
                          ⚡ INSPECT_DRAFTS()
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          ) : (
            /* Detailed view of candidates in the selected campaign review workspace */
            <div className={`split-view-container ${selectedCandidate ? 'has-selection' : ''}`} style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
              {/* Sidebar - Pending List */}
              <div className="glass-panel split-view-sidebar" style={{ maxHeight: '600px', overflowY: 'auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1.2rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.6rem' }}>
                  <button 
                    onClick={() => { setSelectedCampaignReview(null); setSelectedCandidate(null); }}
                    className="btn btn-secondary"
                    style={{ padding: '0.2rem 0.5rem', fontSize: '0.68rem', display: 'flex', alignItems: 'center', gap: '2px' }}
                  >
                    ← BACK
                  </button>
                  <span className="mono-text" style={{ fontSize: '0.72rem', color: 'var(--accent-primary)', fontWeight: 'bold', wordBreak: 'break-all' }}>
                    {selectedCampaignReview.name.toUpperCase()}
                  </span>
                </div>
                
                {(() => {
                  const filteredReviewCandidates = candidates.filter(c => {
                    const campaignId = c.campaignId?._id || 'unlaunched';
                    return campaignId === selectedCampaignReview._id;
                  });

                  if (filteredReviewCandidates.length === 0) {
                    return (
                      <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-secondary)' }}>
                        <CheckCircle size={24} color="var(--accent-green)" style={{ marginBottom: '0.5rem', opacity: 0.6 }} />
                        <div className="mono-text" style={{ fontSize: '0.8rem' }}>CAMPAIGN_COMPLETE()</div>
                        <p style={{ fontSize: '0.72rem', margin: '4px 0 0' }}>All drafts in this campaign workspace have been processed!</p>
                      </div>
                    );
                  }

                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                      {filteredReviewCandidates.map(candidate => (
                        <div 
                           key={candidate._id}
                          onClick={() => handleSelect(candidate)}
                          style={{
                            padding: '0.8rem 1rem',
                            borderRadius: '8px',
                            background: selectedCandidate?._id === candidate._id ? 'rgba(184, 150, 110, 0.12)' : 'rgba(0,0,0,0.15)',
                            border: `1px solid ${selectedCandidate?._id === candidate._id ? 'var(--accent-primary)' : 'transparent'}`,
                            cursor: 'pointer',
                            transition: 'all 0.2s ease'
                          }}
                        >
                          <div style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>{candidate.firstName} {candidate.lastName}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{candidate.email}</div>
                          <div style={{ marginTop: '0.4rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ 
                              background: candidate.confidenceScore < 0.5 ? 'rgba(239, 68, 68, 0.12)' : 'rgba(245, 158, 11, 0.12)', 
                              color: candidate.confidenceScore < 0.5 ? 'var(--danger-color)' : '#f59e0b',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              fontSize: '0.68rem',
                              fontFamily: 'var(--font-mono)',
                              border: `1px solid ${candidate.confidenceScore < 0.5 ? 'rgba(239,68,68,0.2)' : 'rgba(245,158,11,0.2)'}`
                            }}>
                              CONF: {Math.round((candidate.confidenceScore || 0) * 100)}%
                            </span>
                            <ArrowRight size={12} color="var(--text-secondary)" />
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {/* Main Content - Editor */}
              <div className="glass-panel split-view-detail">
                {selectedCandidate ? (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '1.2rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                      <div>
                        <h3 className="mono-text" style={{ margin: 0, fontSize: '0.95rem', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          DRAFT_EMAIL_EDITOR
                          <button 
                            onClick={() => { setSelectedCandidate(null); setEditedDraft(''); setEditedSubject(''); }}
                            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', padding: '2px' }}
                            title="Close Editor"
                          >
                            <X size={14} />
                          </button>
                        </h3>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                          AI generated email draft. Edit or approve to send.
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button 
                          onClick={() => setShowVariationsModal(true)} 
                          className="btn btn-primary" 
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '4px', borderColor: 'var(--accent-primary)', color: 'var(--accent-primary)', background: 'rgba(229, 199, 163, 0.05)' }}
                        >
                          🪄 SUGGEST_VARIATIONS
                        </button>
                        <button onClick={handleRegenerateClick} className="btn btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.72rem' }}>
                          REWRITE_WITH_AI
                        </button>
                        <button onClick={() => handleAction('reject')} className="btn btn-danger" style={{ padding: '0.35rem 0.75rem', fontSize: '0.72rem' }}>
                          HALT_OUTREACH
                        </button>
                      </div>
                    </div>

                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                      <div>
                        <label style={{ fontSize: '0.72rem', marginBottom: '0.2rem' }}>
                          Subject Line:
                        </label>
                        <input
                          type="text"
                          value={editedSubject}
                          onChange={(e) => setEditedSubject(e.target.value)}
                          placeholder="Enter email subject line..."
                          maxLength={200}
                          style={{ width: '100%', height: '36px', fontSize: '0.85rem', fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}
                        />
                      </div>
                      <label style={{ fontSize: '0.72rem' }}>
                        Email Body — To: <span className="mono-text" style={{ color: 'var(--accent-primary)', textTransform: 'none' }}>{selectedCandidate.email}</span>
                      </label>
                      <textarea 
                        value={editedDraft}
                        onChange={(e) => setEditedDraft(e.target.value)}
                        maxLength={5000}
                        style={{ flex: 1, minHeight: '280px', fontFamily: 'var(--font-sans)', fontSize: '0.88rem', lineHeight: 1.5 }}
                      />
                      <div className="mono-text" style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', textAlign: 'right' }}>
                        {editedDraft.length} / 5000 chars
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.8rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                      <button 
                        onClick={() => handleAction('edit')} 
                        className="btn btn-secondary"
                        style={{ fontSize: '0.78rem' }}
                        disabled={editedDraft === selectedCandidate.draftEmail && editedSubject === (selectedCandidate.draftSubject || '')}
                      >
                        SAVE_CHANGES
                      </button>
                      <button 
                        onClick={() => handleAction('approve')} 
                        className="btn btn-success"
                        style={{ fontSize: '0.78rem' }}
                      >
                        APPROVE_AND_SEND_OUTREACH()
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ height: '350px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', textAlign: 'center' }}>
                    <Sliders size={32} style={{ opacity: 0.2, marginBottom: '0.8rem' }} />
                    <div className="mono-text" style={{ fontSize: '0.85rem' }}>SELECT_CANDIDATE_DRAFT()</div>
                    <p style={{ fontSize: '0.75rem', margin: '4px 0 0', maxWidth: '300px' }}>
                      Choose a candidate draft from the left queue to edit or approve for campaign dispatch.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'inbox' && (
        /* ==========================================
           TAB 2: INBOUND REPLIES INBOX
           ========================================== */
        <div>
          {!selectedCampaignInbox ? (
            /* Campaign Lobby for replied inbox */
            <div className="glass-panel">
              <h3 className="mono-text" style={{ marginTop: 0, marginBottom: '1.5rem', fontSize: '0.9rem', color: 'var(--accent-green)' }}>
                SELECT_CAMPAIGN_WORKSPACE_TO_INSPECT_INBOX()
              </h3>
              
              {(() => {
                const repliedCampaigns = [];
                repliedCandidates.forEach(c => {
                  const campaign = c.campaignId || { _id: 'unlaunched', name: 'Candidate Pool (Unlaunched)' };
                  let existing = repliedCampaigns.find(rc => rc._id === campaign._id);
                  if (!existing) {
                    existing = { _id: campaign._id, name: campaign.name, count: 0 };
                    repliedCampaigns.push(existing);
                  }
                  existing.count++;
                });

                if (repliedCampaigns.length === 0) {
                  return (
                    <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
                      <Mail size={32} style={{ marginBottom: '0.8rem', opacity: 0.3 }} />
                      <div className="mono-text" style={{ fontSize: '0.85rem' }}>INBOX_EMPTY()</div>
                      <p style={{ fontSize: '0.75rem', margin: '4px 0 0' }}>No candidate inbound emails have arrived in your Gmail inbox yet.</p>
                    </div>
                  );
                }

                return (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.2rem' }}>
                    {repliedCampaigns.map(camp => (
                      <div 
                        key={camp._id} 
                        className="glass-panel" 
                        style={{ 
                          margin: 0, 
                          padding: '1.5rem', 
                          borderLeft: '4px solid var(--accent-green)',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          background: 'rgba(255,255,255,0.02)',
                        }}
                        onClick={() => setSelectedCampaignInbox(camp)}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-2px)';
                          e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                          e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.3)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1rem' }}>
                          <div style={{ background: 'rgba(6, 182, 212, 0.15)', color: 'var(--accent-green)', padding: '0.5rem', borderRadius: '8px' }}>
                            <Mail size={20} />
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <h4 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-primary)', wordBreak: 'break-all', fontFamily: 'var(--font-mono)' }}>
                              {camp.name.toUpperCase()}
                            </h4>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                              CAMPAIGN_WORKSPACE
                            </span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', fontFamily: 'var(--font-mono)', marginBottom: '1.2rem' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>INBOUND_REPLIES:</span>
                          <span style={{ 
                            background: 'rgba(6, 182, 212, 0.15)',
                            color: '#06b6d4',
                            padding: '2px 8px',
                            borderRadius: '4px',
                            fontWeight: 'bold'
                          }}>
                            {camp.count} REPLIES
                          </span>
                        </div>

                        <button 
                          className="btn btn-green"
                          style={{ width: '100%', fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', padding: '0.4rem' }}
                        >
                          📩 INSPECT_INBOX()
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          ) : (
            /* Detailed view of candidate replies in the selected campaign inbox workspace */
            <div className={`split-view-container ${selectedReplied ? 'has-selection' : ''}`} style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
              {/* Sidebar - Replied Candidate List */}
              <div className="glass-panel split-view-sidebar" style={{ maxHeight: '600px', overflowY: 'auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1.2rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.6rem' }}>
                  <button 
                    onClick={() => { setSelectedCampaignInbox(null); setSelectedReplied(null); }}
                    className="btn btn-secondary"
                    style={{ padding: '0.2rem 0.5rem', fontSize: '0.68rem', display: 'flex', alignItems: 'center', gap: '2px' }}
                  >
                    ← BACK
                  </button>
                  <span className="mono-text" style={{ fontSize: '0.72rem', color: 'var(--accent-green)', fontWeight: 'bold', wordBreak: 'break-all' }}>
                    {selectedCampaignInbox.name.toUpperCase()}
                  </span>
                </div>
                
                {(() => {
                  const filteredRepliedCandidates = repliedCandidates.filter(c => {
                    const campaignId = c.campaignId?._id || 'unlaunched';
                    return campaignId === selectedCampaignInbox._id;
                  });

                  if (filteredRepliedCandidates.length === 0) {
                    return (
                      <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-secondary)' }}>
                        <Mail size={24} style={{ marginBottom: '0.5rem', opacity: 0.3 }} />
                        <div className="mono-text" style={{ fontSize: '0.8rem' }}>INBOX_EMPTY()</div>
                        <p style={{ fontSize: '0.72rem', margin: '4px 0 0' }}>No replied candidate profiles remaining in this workspace.</p>
                      </div>
                    );
                  }

                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                      {filteredRepliedCandidates.map(candidate => (
                        <div 
                          key={candidate._id}
                          onClick={() => handleSelectReplied(candidate)}
                          style={{
                            padding: '0.8rem 1rem',
                            borderRadius: '8px',
                            background: selectedReplied?._id === candidate._id ? 'rgba(167, 243, 208, 0.1)' : 'rgba(0,0,0,0.15)',
                            border: `1px solid ${selectedReplied?._id === candidate._id ? 'var(--accent-green)' : 'transparent'}`,
                            cursor: 'pointer',
                            transition: 'all 0.2s ease'
                          }}
                        >
                          <div style={{ fontWeight: 'bold', fontSize: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            {candidate.firstName} {candidate.lastName}
                            {candidate.status === 'ESCALATED' && <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#f97316', boxShadow: '0 0 6px #f97316' }} />}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{candidate.email}</div>
                          
                          <div style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <StatusBadgeLocal status={candidate.status} />
                            <ArrowRight size={12} color="var(--text-secondary)" />
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {/* Main Content - Timeline details */}
              <div className="glass-panel split-view-detail">
                {selectedReplied ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                    
                    {/* Header info */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                      <div>
                        <h3 className="mono-text" style={{ margin: 0, fontSize: '0.95rem', color: 'var(--accent-green)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          CONVERSATION_TIMELINE
                          <button 
                            onClick={() => { setSelectedReplied(null); setInteractions([]); }}
                            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', padding: '2px' }}
                            title="Close Timeline"
                          >
                            <X size={14} />
                          </button>
                        </h3>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                          Candidate role: {selectedReplied.role || 'Software Engineer'} • {selectedReplied.experienceYears || '2+'} yrs experience
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <StatusBadgeLocal status={selectedReplied.status} />
                      </div>
                    </div>

                    {/* Candidate detailed specifications card */}
                    <div style={{
                      border: '1px dashed var(--border-color)',
                      borderRadius: '6px',
                      padding: '0.6rem 0.8rem',
                      background: 'rgba(0,0,0,0.15)',
                      fontSize: '0.78rem',
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '0.4rem'
                    }}>
                      <div>
                        <strong style={{ color: 'var(--text-primary)' }}>Recruiter Inbox: </strong>
                        <span className="mono-text" style={{ fontSize: '0.72rem' }}>{selectedReplied.email}</span>
                      </div>
                      <div>
                        <strong style={{ color: 'var(--text-primary)' }}>Fit Confidence: </strong>
                        <span className="mono-text" style={{ color: 'var(--accent-primary)' }}>{Math.round((selectedReplied.confidenceScore || 0.85) * 100)}%</span>
                      </div>
                      <div style={{ gridColumn: 'span 2' }}>
                        <strong style={{ color: 'var(--text-primary)' }}>Tags/Context: </strong>
                        <span style={{ color: 'var(--text-secondary)' }}>{selectedReplied.skills?.slice(0, 4).join(', ') || 'No skills logged'}</span>
                      </div>
                    </div>

                    {/* Timeline display */}
                    <div>
                      <h4 className="mono-text" style={{ margin: '0 0 0.8rem 0', fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <MessageSquare size={14} /> CAMPAIGN_HISTORY_LOGS:
                      </h4>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', maxHeight: '350px', overflowY: 'auto', paddingRight: '4px' }}>
                        {interactions.length === 0 ? (
                          <div className="mono-text" style={{ fontSize: '0.75rem', padding: '1rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                            FETCHING_TIMELINE_LOGS...
                          </div>
                        ) : (
                          interactions.map(item => {
                            const isReply = item.type === 'INBOUND_REPLY';
                            const isAnalysis = item.type === 'LLM_DRAFT' && item.content.includes('Reply Classification');
                            
                            let accentColor = 'var(--text-secondary)';
                            if (isReply) accentColor = 'var(--accent-green)';
                            else if (isAnalysis) accentColor = 'var(--accent-primary)';
                            else if (item.type === 'OUTBOUND_SEND') accentColor = '#3b82f6';

                            return (
                              <div 
                                key={item._id}
                                style={{
                                  borderLeft: `3px solid ${accentColor}`,
                                  paddingLeft: '1rem',
                                  marginLeft: '0.5rem',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '0.3rem'
                                }}
                              >
                                <div className="mono-text" style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between' }}>
                                  <span>{item.type.replace('_', ' ')}</span>
                                  <span>{new Date(item.createdAt).toLocaleString()}</span>
                                </div>
                                <div style={{
                                  background: 'rgba(0,0,0,0.15)',
                                  padding: '0.8rem',
                                  borderRadius: '6px',
                                  fontSize: '0.82rem',
                                  whiteSpace: 'pre-wrap',
                                  color: isAnalysis ? 'var(--accent-primary)' : 'var(--text-primary)'
                                }}>
                                  {item.content}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                  </div>
                ) : (
                  <div style={{ height: '350px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', textAlign: 'center' }}>
                    <Mail size={32} style={{ opacity: 0.2, marginBottom: '0.8rem' }} />
                    <div className="mono-text" style={{ fontSize: '0.85rem' }}>SELECT_INBOUND_THREAD()</div>
                    <p style={{ fontSize: '0.75rem', margin: '4px 0 0', maxWidth: '300px' }}>
                      Choose a candidate reply in the inbox to view their plain-text message and historical conversation timeline.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'search' && (
        /* ==========================================
           TAB 3: SEARCH CANDIDATES EVERYWHERE
           ========================================== */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
            <h3 className="mono-text" style={{ margin: 0, fontSize: '0.9rem', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Search size={16} /> GLOBAL_CANDIDATE_SEARCH()
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              Query any candidate across all campaigns, unlaunched pools, inboxes, or statuses instantly by email, name, or role.
            </span>

            <div style={{ position: 'relative', width: '100%' }}>
              <input
                type="text"
                value={globalSearchQuery}
                onChange={(e) => handleGlobalSearch(e.target.value)}
                placeholder="Search candidates by name, email, or role..."
                style={{
                  width: '100%',
                  height: '42px',
                  paddingLeft: '2.8rem',
                  fontSize: '0.9rem',
                  fontFamily: 'var(--font-mono)',
                  background: 'rgba(0,0,0,0.2)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  color: 'var(--text-primary)',
                  outline: 'none'
                }}
              />
              <Search size={18} color="var(--text-secondary)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
            </div>
          </div>

          <div className="glass-panel">
            <h3 className="mono-text" style={{ margin: 0, marginBottom: '1.2rem', fontSize: '0.85rem', color: 'var(--accent-primary)' }}>
              SEARCH_RESULTS ({globalSearchResults.length})
            </h3>

            {isSearchingGlobal ? (
              <div className="mono-text" style={{ color: 'var(--accent-primary)', padding: '2rem 0', textAlign: 'center' }}>
                SEARCHING_DATABASE...
              </div>
            ) : globalSearchResults.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
                <Search size={32} style={{ opacity: 0.2, marginBottom: '0.8rem' }} />
                <div className="mono-text" style={{ fontSize: '0.8rem' }}>NO_RESULTS_FOUND</div>
                <p style={{ fontSize: '0.72rem', margin: '4px 0 0' }}>Type a query above to scan the global candidate database.</p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-color)' }}>
                      <th style={{ padding: '0.8rem' }}>CANDIDATE</th>
                      <th style={{ padding: '0.8rem' }}>EMAIL</th>
                      <th style={{ padding: '0.8rem' }}>CAMPAIGN</th>
                      <th style={{ padding: '0.8rem' }}>STATUS</th>
                      <th style={{ padding: '0.8rem', textAlign: 'right' }}>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {globalSearchResults.map(cand => {
                      const hasCampaign = cand.campaignId && cand.campaignId.name;
                      return (
                        <tr key={cand._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          <td style={{ padding: '0.8rem', color: 'var(--text-primary)', fontWeight: 'bold' }}>
                            {cand.firstName} {cand.lastName}
                          </td>
                          <td style={{ padding: '0.8rem', color: 'var(--text-secondary)' }}>
                            {cand.email}
                          </td>
                          <td style={{ padding: '0.8rem', color: hasCampaign ? 'var(--accent-primary)' : 'var(--text-secondary)' }}>
                            {hasCampaign ? cand.campaignId.name.toUpperCase() : 'CANDIDATE POOL (UNLAUNCHED)'}
                          </td>
                          <td style={{ padding: '0.8rem' }}>
                            <StatusBadgeLocal status={cand.status} />
                          </td>
                          <td style={{ padding: '0.8rem', textAlign: 'right' }}>
                            {cand.status === 'PENDING_REVIEW' ? (
                              <button
                                onClick={() => {
                                  setActiveTab('review');
                                  setSelectedCampaignReview(cand.campaignId || { _id: 'unlaunched', name: 'Candidate Pool (Unlaunched)' });
                                  handleSelect(cand);
                                }}
                                className="btn btn-primary"
                                style={{ padding: '0.25rem 0.6rem', fontSize: '0.7rem' }}
                              >
                                ⚡ REVIEW_DRAFT
                              </button>
                            ) : (cand.status === 'REPLIED' || cand.status === 'ESCALATED') ? (
                              <button
                                onClick={() => {
                                  setActiveTab('inbox');
                                  setSelectedCampaignInbox(cand.campaignId || { _id: 'unlaunched', name: 'Candidate Pool (Unlaunched)' });
                                  handleSelectReplied(cand);
                                }}
                                className="btn btn-success"
                                style={{ padding: '0.25rem 0.6rem', fontSize: '0.7rem' }}
                              >
                                📩 VIEW_THREAD
                              </button>
                            ) : (
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>VIEW ONLY</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 🪄 Variations Suggestion Modal */}
      {showVariationsModal && selectedCandidate && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)'
        }}>
          <div className="glass-panel" style={{
            width: '650px',
            maxWidth: '95%',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.2rem',
            animation: 'modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.8rem' }}>
              <h3 className="mono-text" style={{ color: 'var(--accent-primary)', fontSize: '0.95rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                🪄 AI_EMAIL_DRAFT_SUGGESTIONS()
              </h3>
              <button 
                onClick={() => setShowVariationsModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto', flex: 1, paddingRight: '4px' }}>
              <p className="mono-text" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: 0 }}>
                Dynamic copy alternatives tailored to candidate <span style={{ color: 'var(--accent-primary)' }}>{selectedCandidate.firstName} {selectedCandidate.lastName}</span> ({selectedCandidate.role}):
              </p>

              {/* Render 3 variations inside an interactive card container */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                {generateDraftSuggestions(selectedCandidate).map((variant, index) => (
                  <div key={index} className="glass-panel" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(229, 199, 163, 0.08)', borderRadius: '8px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="mono-text" style={{ fontSize: '0.78rem', fontWeight: 'bold', color: 'var(--accent-primary)' }}>{variant.title}</span>
                      <button
                        onClick={() => {
                          setEditedSubject(variant.subject);
                          setEditedDraft(variant.body);
                          setShowVariationsModal(false);
                          addToast(`${variant.title} applied successfully to email editor!`, 'success');
                        }}
                        className="btn btn-success"
                        style={{ padding: '0.25rem 0.6rem', fontSize: '0.7rem' }}
                      >
                        APPLY_DRAFT()
                      </button>
                    </div>
                    <div style={{ fontSize: '0.78rem', background: 'rgba(0,0,0,0.2)', padding: '0.5rem 0.8rem', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.02)', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      <div><strong style={{ color: 'var(--text-secondary)' }}>Subject:</strong> <span className="mono-text" style={{ color: 'var(--text-primary)' }}>{variant.subject}</span></div>
                      <div style={{ borderTop: '1px dashed rgba(255,255,255,0.05)', paddingTop: '0.4rem', whiteSpace: 'pre-wrap', fontFamily: 'var(--font-sans)', fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                        {variant.body}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--border-color)', paddingTop: '0.8rem' }}>
              <button 
                type="button" 
                onClick={() => setShowVariationsModal(false)} 
                className="btn btn-secondary"
                style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem' }}
              >
                CLOSE
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
