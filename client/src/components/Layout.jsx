import React, { useContext, useState, useEffect } from 'react';
import { Outlet, Navigate, NavLink } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Terminal, Users, Shield, LogOut, Database, Rocket, Sun, Moon, Settings, X, Key, User, Menu } from 'lucide-react';
import { API_BASE_URL } from '../config';

export default function Layout() {
  const { user, token, logout } = useContext(AuthContext);
  const { addToast } = useToast();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const containerRef = React.useRef(null);

  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    containerRef.current.style.setProperty('--mouse-x', `${x}px`);
    containerRef.current.style.setProperty('--mouse-y', `${y}px`);
  };

  // Dark/Light Theme Switching with localStorage persistence
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');

  useEffect(() => {
    document.body.className = theme === 'light' ? 'light-theme' : '';
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
    addToast(`Theme switched to ${theme === 'light' ? 'Obsidian Dark' : 'Champagne Light'}!`, 'info', 2000);
  };

  // Profile modal states
  const [showModal, setShowModal] = useState(false);
  const [newEmail, setNewEmail] = useState(user?.email || '');
  const [newPassword, setNewPassword] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (user) {
      setNewEmail(user.email);
    }
  }, [user]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!newEmail) {
      addToast('Email address is required.', 'error');
      return;
    }
    
    setUpdating(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/update-credentials`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          email: newEmail,
          password: newPassword || undefined
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update profile');

      addToast('Profile credentials successfully updated! Changes are live.', 'success');
      setShowModal(false);
      setNewPassword('');
    } catch (err) {
      console.error(err);
      addToast(`Error: ${err.message}`, 'error');
    } finally {
      setUpdating(false);
    }
  };

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div 
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="layout-container spotlight-bg"
    >
      {/* Sidebar Backdrop Overlay on Mobile */}
      {isSidebarOpen && (
        <div className="layout-sidebar-backdrop" onClick={() => setIsSidebarOpen(false)} />
      )}

      {/* Mobile Header Bar */}
      <header className="layout-mobile-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
          <Terminal size={20} color="var(--accent-primary)" />
          <h2 className="neon-text" style={{ fontSize: '1rem', margin: 0 }}>AGENT.CORE</h2>
        </div>
        <button 
          onClick={() => setIsSidebarOpen(prev => !prev)}
          className="mobile-menu-btn"
          aria-label="Toggle Navigation Menu"
        >
          {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      {/* Sidebar */}
      <aside className={`layout-sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '3rem', paddingLeft: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
            <Terminal size={24} color="var(--accent-primary)" />
            <h2 className="neon-text" style={{ fontSize: '1.2rem', margin: 0 }}>AGENT.CORE</h2>
          </div>
          
          {/* Light/Dark Toggle Icon */}
          <button 
            onClick={toggleTheme}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--accent-primary)',
              display: 'flex',
              alignItems: 'center',
              padding: '0.2rem',
              borderRadius: '4px',
              transition: 'all 0.2s'
            }}
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
          {user?.role === 'admin' ? (
            <NavLink to="/admin" onClick={() => setIsSidebarOpen(false)} className={({isActive}) => `btn ${isActive ? 'btn-green' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start' }}>
              <Shield size={18} /> ADMIN_DASHBOARD
            </NavLink>
          ) : (
            <NavLink to="/" onClick={() => setIsSidebarOpen(false)} className={({isActive}) => `btn ${isActive ? 'btn-primary' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start' }}>
              <Users size={18} /> RECRUITER_DASH
            </NavLink>
          )}
          <NavLink to="/launch" onClick={() => setIsSidebarOpen(false)} className={({isActive}) => `btn ${isActive ? 'btn-primary' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start' }}>
            <Rocket size={18} /> LAUNCH_CAMPAIGN
          </NavLink>
          <NavLink to="/history" onClick={() => setIsSidebarOpen(false)} className={({isActive}) => `btn ${isActive ? 'btn-primary' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start' }}>
            <Database size={18} /> CAMPAIGN_HISTORY
          </NavLink>
        </nav>

        {/* User Account Controls */}
        <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', paddingLeft: '1rem', paddingRight: '0.5rem' }}>
            <div className="mono-text" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              LOGGED_IN_AS: <br/>
              <span style={{ color: 'var(--accent-primary)', fontWeight: 'bold' }}>{user.email}</span>
            </div>
            
            {/* Change Profile Trigger */}
            <button 
              onClick={() => { setShowModal(true); setIsSidebarOpen(false); }}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                padding: '0.25rem',
                borderRadius: '4px',
                transition: 'all 0.2s'
              }}
              title="Update Credentials"
            >
              <Settings size={15} className="hover-spin" />
            </button>
          </div>
          
          <button onClick={() => { logout(); setIsSidebarOpen(false); }} className="btn btn-danger" style={{ width: '100%' }}>
            <LogOut size={16} /> TERMINATE_SESSION
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="layout-main">
        <div className="layout-content-wrapper">
          <Outlet />
        </div>
      </main>

      {/* Profile Edit glassmorphic Modal Overlay */}
      {showModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.65)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)'
        }}>
          <div className="glass-panel" style={{
            width: '400px',
            maxWidth: '90%',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
            animation: 'modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.8rem' }}>
              <h3 className="mono-text" style={{ color: 'var(--accent-primary)', fontSize: '1rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Key size={16} /> UPDATE_CREDENTIALS()
              </h3>
              <button 
                onClick={() => setShowModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div>
                <label>Recruiter Email Address</label>
                <div style={{ position: 'relative' }}>
                  <input 
                    type="email" 
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    style={{ paddingLeft: '2.5rem' }}
                    required
                  />
                  <User size={14} color="var(--text-secondary)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                </div>
              </div>

              <div>
                <label>New Password (min 6 chars)</label>
                <div style={{ position: 'relative' }}>
                  <input 
                    type="password" 
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    style={{ paddingLeft: '2.5rem' }}
                  />
                  <Key size={14} color="var(--text-secondary)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                </div>
                <span className="mono-text" style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', display: 'block', marginTop: '4px' }}>
                  Leave blank to retain current password.
                </span>
              </div>

              <div style={{ display: 'flex', gap: '0.8rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)} 
                  className="btn btn-secondary"
                  style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem' }}
                >
                  CANCEL
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem' }}
                  disabled={updating}
                >
                  {updating ? 'SAVING_CHANGES...' : 'SAVE_CHANGES()'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Slide In Animations */}
      <style>{`
        @keyframes modalSlideUp {
          from { transform: translateY(30px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .hover-spin:hover {
          transform: rotate(45deg);
        }
        .hover-spin {
          transition: transform 0.3s ease;
        }
      `}</style>
    </div>
  );
}
