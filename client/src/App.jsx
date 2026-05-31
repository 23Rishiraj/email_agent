import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import Login from './components/Login';
import Layout from './components/Layout';
import HumanOversight from './components/HumanOversight';
import CampaignLaunch from './components/CampaignLaunch';
import CampaignHistory from './components/CampaignHistory';
import AdminPortal from './components/AdminPortal';
import './index.css';

function AppRoutes() {
  const { user, loading } = React.useContext(AuthContext);

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}>INITIALIZING_SYSTEM...</div>;
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
      <Route element={<Layout />}>
        <Route path="/" element={<HumanOversight />} />
        <Route path="/launch" element={<CampaignLaunch />} />
        <Route path="/history" element={<CampaignHistory />} />
        <Route path="/admin" element={<AdminPortal />} />
      </Route>
    </Routes>
  );
}

import { ToastProvider } from './context/ToastContext';

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;

