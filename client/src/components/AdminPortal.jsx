import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ShieldAlert, Users, Database, Activity, Trash2, X, UserPlus, Key, Mail, Sliders } from 'lucide-react';
import { API_BASE_URL } from '../config';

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


export default function AdminPortal() {
  const { token, user } = useContext(AuthContext);
  const { addToast } = useToast();
  
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [campaigns, setCampaigns] = useState([]);

  // Deletion states
  const [deleteTarget, setDeleteTarget] = useState(null); // { id, name, type: 'campaign' | 'user' }
  const [isDeleting, setIsDeleting] = useState(false);

  // Provisioning states
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState('recruiter');
  const [provisioning, setProvisioning] = useState(false);

  // Admin Dashboard Monitor States
  const [selectedRecruiter, setSelectedRecruiter] = useState(null);
  const [activeSubTab, setActiveSubTab] = useState('review');
  const [pendingCandidates, setPendingCandidates] = useState([]);
  const [inboxCandidates, setInboxCandidates] = useState([]);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [editedSubject, setEditedSubject] = useState('');
  const [editedBody, setEditedBody] = useState('');
  const [showDraftModal, setShowDraftModal] = useState(false);
  const [isProcessingAction, setIsProcessingAction] = useState(false);

  // Paging states for Monitor lists
  const [monitorReviewPage, setMonitorReviewPage] = useState(1);
  const [monitorInboxPage, setMonitorInboxPage] = useState(1);

  const fetchStats = () => {
    fetch(`${API_BASE_URL}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setStats(data))
      .catch(console.error);
  };

  const fetchUsers = () => {
    fetch(`${API_BASE_URL}/api/admin/users`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setUsers(data))
      .catch(console.error);
  };

  const fetchCampaigns = () => {
    fetch(`${API_BASE_URL}/api/admin/campaigns`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setCampaigns(data))
      .catch(console.error);
  };

  const fetchRecruiterQueues = () => {
    // Fetch pending reviews
    fetch(`${API_BASE_URL}/api/campaigns/pending-review`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setPendingCandidates(data))
      .catch(console.error);

    // Fetch replied inbox
    fetch(`${API_BASE_URL}/api/campaigns/replied-inbox`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setInboxCandidates(data))
      .catch(console.error);
  };

  useEffect(() => {
    if (!token || user?.role !== 'admin') return;
    fetchStats();
    fetchUsers();
    fetchCampaigns();
    fetchRecruiterQueues();
  }, [token, user]);

  const handleAdminApprove = async (candidateId) => {
    setIsProcessingAction(true);
    try {
      const isBodyEdited = editedBody !== selectedCandidate?.draftEmail;
      const url = isBodyEdited 
        ? `${API_BASE_URL}/api/human-override/${candidateId}/edit`
        : `${API_BASE_URL}/api/human-override/${candidateId}/approve`;
      
      const bodyPayload = isBodyEdited
        ? { newBody: editedBody, newSubject: editedSubject }
        : { newSubject: editedSubject };

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(bodyPayload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to approve draft');

      addToast(`[ADMIN] Outreach draft approved and enqueued successfully for email dispatch!`, 'success');
      setShowDraftModal(false);
      setSelectedCandidate(null);
      
      // Refresh queues and stats
      fetchRecruiterQueues();
      fetchStats();
    } catch (err) {
      console.error(err);
      addToast(`Approval failed: ${err.message}`, 'error');
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleAdminReject = async (candidateId) => {
    setIsProcessingAction(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/human-override/${candidateId}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to halt outreach');

      addToast(`[ADMIN] Outreach successfully halted and candidate rejected.`, 'warning');
      setShowDraftModal(false);
      setSelectedCandidate(null);

      // Refresh queues and stats
      fetchRecruiterQueues();
      fetchStats();
    } catch (err) {
      console.error(err);
      addToast(`Halt operation failed: ${err.message}`, 'error');
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleRegisterUser = async (e) => {
    e.preventDefault();
    if (!regEmail || !regPassword) {
      addToast('Please complete email and password fields.', 'warning');
      return;
    }
    if (regPassword.length < 6) {
      addToast('Password must be at least 6 characters long.', 'warning');
      return;
    }

    setProvisioning(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: regEmail,
          password: regPassword,
          role: regRole
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to provision recruiter credentials');

      addToast(`Recruiter agent ${regEmail} provisioned successfully!`, 'success');
      
      // Clear inputs
      setRegEmail('');
      setRegPassword('');
      setRegRole('recruiter');
      
      // Refresh Stats and Agent Directory
      fetchStats();
      fetchUsers();
    } catch (err) {
      console.error(err);
      addToast(`Access provisioning failed: ${err.message}`, 'error');
    } finally {
      setProvisioning(false);
    }
  };

  const triggerDelete = (id, name, type) => {
    setDeleteTarget({ id, name, type });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    
    // Prevent self-deletion
    if (deleteTarget.type === 'user' && deleteTarget.id === user.id) {
      addToast('Self-deletion is prohibited! You cannot delete your logged-in administrator account.', 'error');
      setDeleteTarget(null);
      return;
    }

    setIsDeleting(true);
    try {
      let url = '';
      if (deleteTarget.type === 'campaign') {
        url = `${API_BASE_URL}/api/admin/campaigns/${deleteTarget.id}`;
      } else {
        url = `${API_BASE_URL}/api/admin/users/${deleteTarget.id}`;
      }

      const res = await fetch(url, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete record.');

      addToast(`${deleteTarget.type === 'campaign' ? 'Campaign' : 'Recruiter agent'} deleted successfully from database!`, 'success');
      
      // Update local states
      if (deleteTarget.type === 'campaign') {
        setCampaigns(prev => prev.filter(c => c._id !== deleteTarget.id));
      } else {
        setUsers(prev => prev.filter(u => u._id !== deleteTarget.id));
      }

      // Refresh Stats
      fetchStats();
      setDeleteTarget(null);
    } catch (err) {
      console.error(err);
      addToast(`Purge operation failed: ${err.message}`, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const monitorLimit = 5;

  const recruiterPending = pendingCandidates.filter(c => {
    if (!selectedRecruiter) return false;
    if (selectedRecruiter._id === 'all') return true;
    return c.recruiterId && (c.recruiterId._id === selectedRecruiter._id || c.recruiterId === selectedRecruiter._id || c.recruiterId.email === selectedRecruiter.email);
  });

  const recruiterInbox = inboxCandidates.filter(c => {
    if (!selectedRecruiter) return false;
    if (selectedRecruiter._id === 'all') return true;
    return c.recruiterId && (c.recruiterId._id === selectedRecruiter._id || c.recruiterId === selectedRecruiter._id || c.recruiterId.email === selectedRecruiter.email);
  });

  const totalMonitorReviewPages = Math.max(1, Math.ceil(recruiterPending.length / monitorLimit));
  const currentMonitorReviewPage = Math.min(monitorReviewPage, totalMonitorReviewPages);
  const paginatedPending = recruiterPending.slice((currentMonitorReviewPage - 1) * monitorLimit, currentMonitorReviewPage * monitorLimit);

  const totalMonitorInboxPages = Math.max(1, Math.ceil(recruiterInbox.length / monitorLimit));
  const currentMonitorInboxPage = Math.min(monitorInboxPage, totalMonitorInboxPages);
  const paginatedInbox = recruiterInbox.slice((currentMonitorInboxPage - 1) * monitorLimit, currentMonitorInboxPage * monitorLimit);

  if (user?.role !== 'admin') {
    return (
      <div className="glass-panel" style={{ textAlign: 'center', padding: '4rem' }}>
        <ShieldAlert size={64} color="var(--danger-color)" style={{ marginBottom: '1rem' }} />
        <h2 className="neon-text" style={{ color: 'var(--danger-color)' }}>ACCESS_DENIED</h2>
        <p className="mono-text" style={{ color: 'var(--text-secondary)' }}>Admin clearance required to view this sector.</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Header Info */}
      <div>
        <h2 className="neon-text">ADMIN.PORTAL()</h2>
        <p className="mono-text" style={{ color: 'var(--text-secondary)' }}>System overview, recruiter directory, and campaign purges.</p>
      </div>

      {stats ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
          <StatCard icon={<Users />} label="ACTIVE_AGENTS" value={stats.userCount} color="var(--accent-primary)" />
          <StatCard icon={<Database />} label="TOTAL_CAMPAIGNS" value={stats.campaignCount} color="var(--accent-green)" />
          <StatCard icon={<Activity />} label="PROCESSED_CANDIDATES" value={stats.candidateCount} color="#fcd34d" />
          <StatCard icon={<ShieldAlert />} label="PENDING_REVIEW" value={stats.pendingReviewCount} color="var(--danger-color)" />
        </div>
      ) : (
        <div className="mono-text" style={{ color: 'var(--accent-primary)' }}>FETCHING_TELEMETRY...</div>
      )}

      {/* Dynamic agent directory & user provisioning grid */}
      <div className="admin-grid" style={{ display: 'grid', gridTemplateColumns: '1.7fr 1.3fr', gap: '1.8rem', alignItems: 'start' }}>
        {/* User Management Table */}
        <div className="glass-panel" style={{ margin: 0, height: '100%' }}>
          <h3 className="mono-text" style={{ color: 'var(--accent-primary)', marginBottom: '1.5rem' }}>
            AGENT_DIRECTORY ({users.length})
          </h3>
          
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-color)' }}>
                  <th style={{ padding: '0.8rem' }}>IDENTIFIER [EMAIL]</th>
                  <th style={{ padding: '0.8rem' }}>ROLE</th>
                  <th style={{ padding: '0.8rem' }}>CREATED AT</th>
                  <th style={{ padding: '0.8rem', textAlign: 'right' }}>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '0.8rem', color: 'var(--text-primary)', wordBreak: 'break-all' }}>
                      {u.email} {u.email === user?.email ? '(YOU)' : ''}
                    </td>
                    <td style={{ padding: '0.8rem', color: u.role === 'admin' ? 'var(--accent-green)' : 'var(--accent-primary)' }}>
                      {u.role.toUpperCase()}
                    </td>
                    <td style={{ padding: '0.8rem', color: 'var(--text-secondary)' }}>
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '0.8rem', textAlign: 'right' }}>
                      <button 
                        onClick={() => triggerDelete(u._id, u.email, 'user')}
                        className="btn btn-danger"
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem' }}
                        disabled={u.email === user?.email}
                        title={u.email === user?.email ? 'Self-deletion prohibited' : 'Delete recruiter'}
                      >
                        <Trash2 size={12} /> DELETE
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ⚙️ User Provisioning Form Card */}
        <div className="glass-panel" style={{ margin: 0 }}>
          <h3 className="mono-text" style={{ color: 'var(--accent-primary)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
            <UserPlus size={16} /> PROVISION_ACCESS()
          </h3>
          <form onSubmit={handleRegisterUser} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', display: 'block', fontFamily: 'var(--font-mono)' }}>AGENT_EMAIL_ADDRESS *</label>
              <input 
                type="email" 
                value={regEmail}
                onChange={e => setRegEmail(e.target.value)}
                placeholder="e.g. agent.name@company.com"
                maxLength={100}
                required
                style={{ height: '36px', fontSize: '0.8rem', width: '100%', padding: '0.4rem 0.6rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'rgba(0,0,0,0.2)', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', display: 'block', fontFamily: 'var(--font-mono)' }}>TEMPORARY_PASSWORD *</label>
              <div style={{ position: 'relative' }}>
                <input 
                  type="password" 
                  value={regPassword}
                  onChange={e => setRegPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  maxLength={50}
                  required
                  style={{ height: '36px', fontSize: '0.8rem', width: '100%', padding: '0.4rem 0.6rem 0.4rem 2.5rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'rgba(0,0,0,0.2)', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}
                />
                <Key size={14} color="var(--text-secondary)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              </div>
            </div>
            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', display: 'block', fontFamily: 'var(--font-mono)' }}>SYSTEM_ROLE_ALIGNMENT *</label>
              <select
                value={regRole}
                onChange={e => setRegRole(e.target.value)}
                style={{
                  background: 'rgba(0,0,0,0.2)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  fontSize: '0.8rem',
                  padding: '0.4rem 0.6rem',
                  width: '100%',
                  cursor: 'pointer',
                  height: '36px',
                  outline: 'none',
                  fontFamily: 'var(--font-mono)'
                }}
              >
                <option value="recruiter">RECRUITER AGENT</option>
                <option value="admin">ADMIN CLEARANCE</option>
              </select>
            </div>
            <button 
              type="submit" 
              className={`btn btn-primary ${(!provisioning && regEmail && regPassword.length >= 6) ? 'btn-primary-pulse' : ''}`}
              style={{ width: '100%', height: '40px', fontSize: '0.82rem', marginTop: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
              disabled={provisioning || !regEmail || regPassword.length < 6}
            >
              <UserPlus size={14} /> {provisioning ? 'PROVISIONING...' : 'PROVISION_ACCESS()'}
            </button>
          </form>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="glass-panel">
        <h3 className="mono-text" style={{ color: 'var(--accent-green)', marginBottom: '1.5rem' }}>
          CAMPAIGNS_STATUS ({campaigns.length})
        </h3>
        
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-color)' }}>
                <th style={{ padding: '0.8rem' }}>CAMPAIGN NAME</th>
                <th style={{ padding: '0.8rem' }}>STATUS</th>
                <th style={{ padding: '0.8rem' }}>LAUNCHED</th>
                <th style={{ padding: '0.8rem', textAlign: 'right' }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map(c => (
                <tr key={c._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '0.8rem', color: 'var(--text-primary)', fontWeight: 'bold' }}>
                    {c.name}
                  </td>
                  <td style={{ padding: '0.8rem' }}>
                    <span style={{
                      background: c.status === 'RUNNING' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)',
                      color: c.status === 'RUNNING' ? 'var(--accent-green)' : '#f59e0b',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '0.75rem',
                      border: `1px solid ${c.status === 'RUNNING' ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)'}`
                    }}>
                      {c.status}
                    </span>
                  </td>
                  <td style={{ padding: '0.8rem', color: 'var(--text-secondary)' }}>
                    {new Date(c.createdAt).toLocaleDateString()} at {new Date(c.createdAt).toLocaleTimeString()}
                  </td>
                  <td style={{ padding: '0.8rem', textAlign: 'right' }}>
                    <button 
                      onClick={() => triggerDelete(c._id, c.name, 'campaign')}
                      className="btn btn-danger"
                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem' }}
                      title="Purge Campaign"
                    >
                      <Trash2 size={12} /> PURGE
                    </button>
                  </td>
                </tr>
              ))}
              {campaigns.length === 0 && (
                <tr>
                  <td colSpan="4" style={{ padding: '2rem 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
                    NO_ACTIVE_CAMPAIGNS_FOUND
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ⚡ ADMIN DASHBOARD CARD */}
      <div className="glass-panel" style={{ marginTop: '1rem' }}>
        {!selectedRecruiter ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h3 className="mono-text" style={{ color: 'var(--accent-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <Activity size={18} /> ⚡ ADMIN_DASHBOARD
                </h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  Real-time administrative overview: override recruiter queues or inspect active candidate responses.
                </span>
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
              <span className="mono-text" style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', fontWeight: 'bold' }}>
                SELECT_RECRUITER_WORKSPACE_TO_INSPECT()
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.2rem' }}>
              {/* Global / All Workspaces Card */}
              <div 
                className="glass-panel" 
                style={{ 
                  margin: 0, 
                  padding: '1.5rem', 
                  borderLeft: '4px solid var(--accent-green)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  background: 'rgba(255,255,255,0.02)',
                }}
                onClick={() => {
                  setSelectedRecruiter({ _id: 'all', email: 'ALL ACTIVE RECRUITERS (GLOBAL)' });
                  setMonitorReviewPage(1);
                  setMonitorInboxPage(1);
                }}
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
                  <div style={{ background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent-green)', padding: '0.5rem', borderRadius: '8px' }}>
                    <Sliders size={20} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h4 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-primary)', wordBreak: 'break-all', fontFamily: 'var(--font-mono)' }}>
                      ALL_WORKSPACES_GLOBAL
                    </h4>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                      CONSOLIDATED_VIEW
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1.2rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>TOTAL_PENDING:</span>
                    <span style={{ 
                      background: pendingCandidates.length > 0 ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255,255,255,0.05)',
                      color: pendingCandidates.length > 0 ? '#f59e0b' : 'var(--text-secondary)',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontWeight: 'bold'
                    }}>
                      {pendingCandidates.length} PENDING
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>TOTAL_REPLIES:</span>
                    <span style={{ 
                      background: inboxCandidates.length > 0 ? 'rgba(6, 182, 212, 0.15)' : 'rgba(255,255,255,0.05)',
                      color: inboxCandidates.length > 0 ? '#06b6d4' : 'var(--text-secondary)',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontWeight: 'bold'
                    }}>
                      {inboxCandidates.length} REPLIES
                    </span>
                  </div>
                </div>

                <button 
                  className="btn btn-green"
                  style={{ width: '100%', fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', padding: '0.4rem' }}
                >
                  🔎 INSPECT_GLOBAL_WORKSPACE()
                </button>
              </div>

              {/* Recruiter Workspace Cards */}
              {users.filter(u => u.role === 'recruiter').map(u => {
                const pendingCount = pendingCandidates.filter(c => c.recruiterId && (c.recruiterId._id === u._id || c.recruiterId === u._id || c.recruiterId.email === u.email)).length;
                const inboxCount = inboxCandidates.filter(c => c.recruiterId && (c.recruiterId._id === u._id || c.recruiterId === u._id || c.recruiterId.email === u.email)).length;
                
                return (
                  <div 
                    key={u._id} 
                    className="glass-panel" 
                    style={{ 
                      margin: 0, 
                      padding: '1.5rem', 
                      borderLeft: '4px solid var(--accent-primary)',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      background: 'rgba(255,255,255,0.02)',
                    }}
                    onClick={() => {
                      setSelectedRecruiter(u);
                      setMonitorReviewPage(1);
                      setMonitorInboxPage(1);
                    }}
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
                        <Users size={20} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h4 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-primary)', wordBreak: 'break-all', fontFamily: 'var(--font-mono)' }}>
                          {u.email}
                        </h4>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                          RECRUITER_WORKSPACE
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1.2rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>PENDING_REVIEWS:</span>
                        <span style={{ 
                          background: pendingCount > 0 ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255,255,255,0.05)',
                          color: pendingCount > 0 ? '#f59e0b' : 'var(--text-secondary)',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontWeight: 'bold'
                        }}>
                          {pendingCount} PENDING
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>INBOUND_REPLIES:</span>
                        <span style={{ 
                          background: inboxCount > 0 ? 'rgba(6, 182, 212, 0.15)' : 'rgba(255,255,255,0.05)',
                          color: inboxCount > 0 ? '#06b6d4' : 'var(--text-secondary)',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontWeight: 'bold'
                        }}>
                          {inboxCount} REPLIES
                        </span>
                      </div>
                    </div>

                    <button 
                      className="btn btn-primary"
                      style={{ width: '100%', fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', padding: '0.4rem' }}
                    >
                      🔎 INSPECT_WORKSPACE()
                    </button>
                  </div>
                );
              })}
              {users.filter(u => u.role === 'recruiter').length === 0 && (
                <div className="mono-text" style={{ gridColumn: 'span 2', textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                  NO_RECRUITERS_FOUND_IN_DIRECTORY
                </div>
              )}
            </div>
          </div>
        ) : (
          <div>
            {/* Header controls for the inspected workspace */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <button 
                    onClick={() => setSelectedRecruiter(null)}
                    className="btn btn-secondary"
                    style={{ padding: '0.3rem 0.6rem', fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    ← BACK
                  </button>
                  <h3 className="mono-text" style={{ color: 'var(--accent-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.95rem' }}>
                    INSPECTING: <span style={{ color: 'var(--text-primary)' }}>{selectedRecruiter.email}</span>
                  </h3>
                </div>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginLeft: '3.8rem' }}>
                  Override active queues or inspect candidate response details for this recruiter.
                </span>
              </div>
              
              {/* Sub Tab Selectors */}
              <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(0,0,0,0.2)', padding: '4px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <button
                  onClick={() => setActiveSubTab('review')}
                  style={{
                    background: activeSubTab === 'review' ? 'var(--accent-primary)' : 'transparent',
                    color: activeSubTab === 'review' ? '#000' : 'var(--text-primary)',
                    border: 'none',
                    padding: '0.4rem 1rem',
                    borderRadius: '6px',
                    fontSize: '0.72rem',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  PENDING_REVIEWS ({recruiterPending.length})
                </button>
                <button
                  onClick={() => { setActiveSubTab('inbox'); fetchRecruiterQueues(); }}
                  style={{
                    background: activeSubTab === 'inbox' ? 'var(--accent-green)' : 'transparent',
                    color: activeSubTab === 'inbox' ? '#000' : 'var(--text-primary)',
                    border: 'none',
                    padding: '0.4rem 1rem',
                    borderRadius: '6px',
                    fontSize: '0.72rem',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  INBOUND_REPLIES ({recruiterInbox.length})
                </button>
              </div>
            </div>

            {/* Render Candidate Tables filtered to this recruiter */}
            {activeSubTab === 'review' ? (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-color)' }}>
                      <th style={{ padding: '0.8rem' }}>CANDIDATE</th>
                      <th style={{ padding: '0.8rem' }}>EMAIL</th>
                      <th style={{ padding: '0.8rem' }}>CONFIDENCE</th>
                      <th style={{ padding: '0.8rem', textAlign: 'right' }}>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedPending.map(candidate => (
                      <tr key={candidate._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <td style={{ padding: '0.8rem', color: 'var(--text-primary)', fontWeight: 'bold' }}>
                          {candidate.firstName} {candidate.lastName}
                        </td>
                        <td style={{ padding: '0.8rem', color: 'var(--text-secondary)' }}>
                          {candidate.email}
                        </td>
                        <td style={{ padding: '0.8rem' }}>
                          <span style={{ 
                            background: candidate.confidenceScore < 0.5 ? 'rgba(239, 68, 68, 0.12)' : 'rgba(245, 158, 11, 0.12)', 
                            color: candidate.confidenceScore < 0.5 ? 'var(--danger-color)' : '#f59e0b',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            fontSize: '0.72rem',
                            fontFamily: 'var(--font-mono)',
                            border: `1px solid ${candidate.confidenceScore < 0.5 ? 'rgba(239,68,68,0.2)' : 'rgba(245,158,11,0.2)'}`
                          }}>
                            {Math.round((candidate.confidenceScore || 0) * 100)}%
                          </span>
                        </td>
                        <td style={{ padding: '0.8rem', textAlign: 'right' }}>
                          <button
                            onClick={() => {
                              setSelectedCandidate(candidate);
                              setEditedSubject(candidate.draftSubject || '');
                              setEditedBody(candidate.draftEmail || '');
                              setShowDraftModal(true);
                            }}
                            className="btn btn-primary"
                            style={{ padding: '0.25rem 0.6rem', fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: '2px', float: 'right' }}
                          >
                            ⚡ PREVIEW_DRAFT
                          </button>
                        </td>
                      </tr>
                    ))}
                    {recruiterPending.length === 0 && (
                      <tr>
                        <td colSpan="4" style={{ padding: '2rem 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
                          NO_PENDING_REVIEWS_IN_QUEUE
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {/* Pagination Controls */}
                {recruiterPending.length > monitorLimit && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', padding: '0.5rem 0', borderTop: '1px solid rgba(255,255,255,0.05)', fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Page {currentMonitorReviewPage} of {totalMonitorReviewPages}
                    </span>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => setMonitorReviewPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentMonitorReviewPage === 1}
                        className="btn btn-secondary"
                        style={{ padding: '0.2rem 0.6rem', fontSize: '0.72rem' }}
                      >
                        PREVIOUS
                      </button>
                      <button
                        onClick={() => setMonitorReviewPage(prev => Math.min(prev + 1, totalMonitorReviewPages))}
                        disabled={currentMonitorReviewPage === totalMonitorReviewPages}
                        className="btn btn-secondary"
                        style={{ padding: '0.2rem 0.6rem', fontSize: '0.72rem' }}
                      >
                        NEXT
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-color)' }}>
                      <th style={{ padding: '0.8rem' }}>CANDIDATE</th>
                      <th style={{ padding: '0.8rem' }}>EMAIL</th>
                      <th style={{ padding: '0.8rem' }}>CLASSIFICATION [STATUS]</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedInbox.map(candidate => (
                      <tr key={candidate._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <td style={{ padding: '0.8rem', color: 'var(--text-primary)', fontWeight: 'bold' }}>
                          {candidate.firstName} {candidate.lastName}
                        </td>
                        <td style={{ padding: '0.8rem', color: 'var(--text-secondary)' }}>
                          {candidate.email}
                        </td>
                        <td style={{ padding: '0.8rem' }}>
                          <StatusBadgeLocal status={candidate.status} />
                        </td>
                      </tr>
                    ))}
                    {recruiterInbox.length === 0 && (
                      <tr>
                        <td colSpan="3" style={{ padding: '2rem 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
                          NO_INBOUND_REPLIES_IN_INBOX
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {/* Pagination Controls */}
                {recruiterInbox.length > monitorLimit && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', padding: '0.5rem 0', borderTop: '1px solid rgba(255,255,255,0.05)', fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Page {currentMonitorInboxPage} of {totalMonitorInboxPages}
                    </span>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => setMonitorInboxPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentMonitorInboxPage === 1}
                        className="btn btn-secondary"
                        style={{ padding: '0.2rem 0.6rem', fontSize: '0.72rem' }}
                      >
                        PREVIOUS
                      </button>
                      <button
                        onClick={() => setMonitorInboxPage(prev => Math.min(prev + 1, totalMonitorInboxPages))}
                        disabled={currentMonitorInboxPage === totalMonitorInboxPages}
                        className="btn btn-secondary"
                        style={{ padding: '0.2rem 0.6rem', fontSize: '0.72rem' }}
                      >
                        NEXT
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Preview Outreach Draft Modal */}
      {showDraftModal && selectedCandidate && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)'
        }}>
          <div className="glass-panel" style={{
            width: '700px',
            maxWidth: '95%',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.2rem',
            borderLeft: '4px solid var(--accent-primary)',
            animation: 'modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.8rem' }}>
              <h3 className="mono-text" style={{ color: 'var(--accent-primary)', fontSize: '1rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Activity size={18} /> ⚡ PREVIEW_OUTREACH_DRAFT()
              </h3>
              <button 
                onClick={() => {
                  setShowDraftModal(false);
                  setSelectedCandidate(null);
                }}
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1 }}>
              <div className="responsive-half-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.78rem', background: 'rgba(0,0,0,0.15)', padding: '0.6rem 0.8rem', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div>
                  <strong style={{ color: 'var(--text-secondary)' }}>Candidate:</strong> <span style={{ color: 'var(--text-primary)', fontWeight: 'bold' }}>{selectedCandidate.firstName} {selectedCandidate.lastName}</span>
                </div>
                <div>
                  <strong style={{ color: 'var(--text-secondary)' }}>Email:</strong> <span className="mono-text" style={{ color: 'var(--text-primary)' }}>{selectedCandidate.email}</span>
                </div>
                <div>
                  <strong style={{ color: 'var(--text-secondary)' }}>Target Role:</strong> <span style={{ color: 'var(--text-primary)' }}>{selectedCandidate.role || 'Software Engineer'}</span>
                </div>
                <div>
                  <strong style={{ color: 'var(--text-secondary)' }}>AI Confidence:</strong> <span className="mono-text" style={{ color: 'var(--accent-primary)' }}>{Math.round((selectedCandidate.confidenceScore || 0.8) * 100)}%</span>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', display: 'block', fontFamily: 'var(--font-mono)' }}>SUBJECT_LINE</label>
                <input
                  type="text"
                  value={editedSubject}
                  onChange={(e) => setEditedSubject(e.target.value)}
                  placeholder="Enter email subject..."
                  maxLength={200}
                  style={{
                    width: '100%',
                    height: '36px',
                    fontSize: '0.85rem',
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--accent-primary)',
                    background: 'rgba(0,0,0,0.2)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '6px',
                    padding: '0.4rem 0.6rem',
                    outline: 'none'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', display: 'block', fontFamily: 'var(--font-mono)' }}>EMAIL_BODY</label>
                <textarea
                  value={editedBody}
                  onChange={(e) => setEditedBody(e.target.value)}
                  maxLength={5000}
                  style={{
                    width: '100%',
                    minHeight: '280px',
                    fontFamily: 'var(--font-sans)',
                    fontSize: '0.88rem',
                    lineHeight: 1.5,
                    background: 'rgba(0,0,0,0.2)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '6px',
                    padding: '0.6rem',
                    color: 'var(--text-primary)',
                    outline: 'none',
                    resize: 'vertical'
                  }}
                />
                <div className="mono-text" style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', textAlign: 'right', marginTop: '4px' }}>
                  {editedBody.length} / 5000 characters
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.8rem', justifyContent: 'flex-end', borderTop: '1px solid var(--border-color)', paddingTop: '1rem', flexWrap: 'wrap' }}>
              <button 
                type="button" 
                onClick={() => {
                  setShowDraftModal(false);
                  setSelectedCandidate(null);
                }} 
                className="btn btn-secondary"
                style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem' }}
                disabled={isProcessingAction}
              >
                ABORT()
              </button>
              <button 
                type="button" 
                onClick={() => handleAdminReject(selectedCandidate._id)} 
                className="btn btn-danger"
                style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem' }}
                disabled={isProcessingAction}
              >
                HALT_OUTREACH
              </button>
              <button 
                type="button" 
                onClick={() => handleAdminApprove(selectedCandidate._id)} 
                className="btn btn-success"
                style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem' }}
                disabled={isProcessingAction}
              >
                {isProcessingAction ? 'PROCESSING_ACTION...' : 'APPROVE_AND_SEND_OUTREACH()'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete warning overlay modal */}
      {deleteTarget && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)'
        }}>
          <div className="glass-panel" style={{
            width: '450px',
            maxWidth: '90%',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
            borderLeft: '4px solid var(--danger-color)',
            animation: 'modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
          }}>
            <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.8rem' }}>
              <ShieldAlert size={22} color="var(--danger-color)" />
              <h3 className="mono-text" style={{ color: 'var(--danger-color)', fontSize: '1rem', margin: 0 }}>
                CRITICAL_SYSTEM_WARNING
              </h3>
            </div>

            <div className="mono-text" style={{ fontSize: '0.82rem', lineHeight: 1.6, color: 'var(--text-primary)' }}>
              You are about to perform an <strong style={{ color: 'var(--danger-color)' }}>IRREVERSIBLE PURGE</strong>.
              <div style={{ margin: '8px 0', background: 'rgba(0,0,0,0.2)', padding: '0.6rem 0.8rem', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.05)' }}>
                Target: <strong style={{ color: 'var(--accent-primary)' }}>{deleteTarget.name}</strong> ({deleteTarget.type.toUpperCase()})
              </div>
              {deleteTarget.type === 'campaign' ? (
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                  ⚠️ Deleting this campaign will automatically delete all associated candidates and historical conversation logs from the database pool!
                </span>
              ) : (
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                  ⚠️ Deleting this recruiter user will permanently revoke their access credentials and terminate their directory profile!
                </span>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.8rem', justifyContent: 'flex-end', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
              <button 
                type="button" 
                onClick={() => setDeleteTarget(null)} 
                className="btn btn-secondary"
                style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem' }}
                disabled={isDeleting}
              >
                ABORT()
              </button>
              <button 
                type="button" 
                onClick={handleConfirmDelete} 
                className="btn btn-danger"
                style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem' }}
                disabled={isDeleting}
              >
                {isDeleting ? 'EXECUTING_PURGE...' : 'CONFIRM_PURGE()'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Keyframes */}
      <style>{`
        @keyframes modalSlideUp {
          from { transform: translateY(30px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

function StatCard({ icon, label, value, color }) {
  return (
    <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', borderLeft: `4px solid ${color}` }}>
      <div style={{ color }}>{icon}</div>
      <div>
        <div className="mono-text" style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>{label}</div>
        <div className="neon-text" style={{ fontSize: '2rem', fontWeight: 'bold' }}>{value}</div>
      </div>
    </div>
  );
}
