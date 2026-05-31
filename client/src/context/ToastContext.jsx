import React, { createContext, useState, useContext, useCallback } from 'react';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      removeToast(id);
    }, duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}
      
      {/* Global Toast Container */}
      <div style={{
        position: 'fixed',
        bottom: '2rem',
        right: '2rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
        zIndex: 9999,
        pointerEvents: 'none'
      }}>
        {toasts.map((toast) => {
          let Icon = Info;
          let bgColor = 'var(--surface-color)';
          let borderColor = 'var(--border-color)';
          let textColor = 'var(--text-primary)';
          let accentColor = 'var(--accent-primary)';

          if (toast.type === 'success') {
            Icon = CheckCircle;
            borderColor = 'rgba(16, 185, 129, 0.3)';
            accentColor = 'var(--accent-green)';
          } else if (toast.type === 'error') {
            Icon = AlertCircle;
            borderColor = 'rgba(239, 68, 68, 0.3)';
            accentColor = 'var(--danger-color)';
          } else if (toast.type === 'warning') {
            Icon = AlertTriangle;
            borderColor = 'rgba(245, 158, 11, 0.3)';
            accentColor = '#f59e0b';
          }

          return (
            <div
              key={toast.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.8rem',
                padding: '0.85rem 1.25rem',
                borderRadius: '8px',
                background: bgColor,
                border: `1px solid ${borderColor}`,
                borderLeft: `4px solid ${accentColor}`,
                color: textColor,
                boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
                minWidth: '300px',
                maxWidth: '450px',
                pointerEvents: 'auto',
                animation: 'toastSlideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)'
              }}
            >
              <Icon size={18} color={accentColor} style={{ flexShrink: 0 }} />
              <div className="mono-text" style={{ flex: 1, fontSize: '0.82rem', fontWeight: 500, lineHeight: 1.4 }}>
                {toast.message}
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  padding: 0,
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
      
      {/* Simple Toast Keyframe Injections */}
      <style>{`
        @keyframes toastSlideIn {
          from {
            transform: translateX(100%) translateY(0);
            opacity: 0;
          }
          to {
            transform: translateX(0) translateY(0);
            opacity: 1;
          }
        }
      `}</style>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
