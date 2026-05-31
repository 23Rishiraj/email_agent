import React, { useContext, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Terminal, Lock, UserPlus } from 'lucide-react';

export default function Login() {
  const { login, register } = useContext(AuthContext);
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('recruiter');
  const [error, setError] = useState('');

  const containerRef = React.useRef(null);

  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    containerRef.current.style.setProperty('--mouse-x', `${x}px`);
    containerRef.current.style.setProperty('--mouse-y', `${y}px`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isRegistering) {
        await register(email, password, role);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div 
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="spotlight-bg"
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', width: '100vw', background: 'var(--bg-color)', position: 'relative' }}
    >
      <div className="glass-panel" style={{ width: '100%', maxWidth: '400px' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <Terminal size={48} color="var(--accent-primary)" style={{ marginBottom: '1rem', filter: 'drop-shadow(0 0 10px rgba(168,85,247,0.5))' }} />
          <h2 className="neon-text">SYSTEM.AUTH()</h2>
          <p className="mono-text" style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Authorize to access agent core.</p>
        </div>

        {error && (
          <div style={{ background: 'rgba(255,0,85,0.1)', color: 'var(--danger-color)', padding: '0.8rem', borderRadius: '4px', marginBottom: '1.5rem', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', border: '1px solid var(--danger-color)' }}>
            ERR: {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <label>IDENTIFIER [EMAIL]</label>
            <input 
              type="email" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              placeholder="agent@acme.corp"
              required 
            />
          </div>
          <div>
            <label>PASSPHRASE</label>
            <input 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              placeholder="••••••••"
              required 
            />
          </div>
          
          {isRegistering && (
            <div>
              <label>CLEARANCE LEVEL</label>
              <select 
                value={role} 
                onChange={e => setRole(e.target.value)}
                style={{
                  width: '100%',
                  background: 'rgba(0, 0, 0, 0.5)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '4px',
                  color: 'var(--text-primary)',
                  padding: '0.8rem',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.9rem'
                }}
              >
                <option value="recruiter">RECRUITER</option>
                <option value="admin">ADMIN</option>
              </select>
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem' }}>
            {isRegistering ? <UserPlus size={16} /> : <Lock size={16} />}
            {isRegistering ? ' CREATE CLEARANCE' : ' INITIALIZE HANDSHAKE'}
          </button>
        </form>

        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <button 
            type="button" 
            className="mono-text" 
            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', textDecoration: 'underline' }}
            onClick={() => setIsRegistering(!isRegistering)}
          >
            {isRegistering ? 'ALREADY HAVE CLEARANCE? LOGIN' : 'REQUEST NEW CLEARANCE'}
          </button>
        </div>
      </div>
    </div>
  );
}
