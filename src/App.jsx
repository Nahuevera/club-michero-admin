import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import AdminLayout   from './components/AdminLayout';
import Login         from './pages/Login';
import Dashboard     from './pages/Dashboard';
import Proofs        from './pages/Proofs';
import Subscriptions from './pages/Subscriptions';
import MichiDelMes   from './pages/MichiDelMes';
import Testimonials  from './pages/Testimonials';
import Plans from './pages/Plans';

import './index.css';

function Protected({ children }) {
  const { isAuth, loading } = useAuth();
  if (loading) return <div style={{display:'flex',alignItems:'center',justifyContent:'center',minHeight:'100vh',color:'#DD3783',fontSize:'1.2rem'}}>⏳</div>;
  return isAuth ? children : <Navigate to="/login" replace />;
}

function AppRoutes() {
  const { isAuth } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={isAuth ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/" element={<Protected><AdminLayout /></Protected>}>
        <Route index                   element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard"        element={<Dashboard />} />
        <Route path="proofs"           element={<Proofs />} />
        <Route path="subscriptions"    element={<Subscriptions />} />
        <Route path="michi-del-mes"    element={<MichiDelMes />} />
        <Route path="testimonials"     element={<Testimonials />} />
        <Route path="plans"            element={<Plans />} /> 
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
