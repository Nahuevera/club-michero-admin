import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './AdminLayout.css';

const navItems = [
  { to: '/dashboard',     icon: '📊', label: 'Dashboard'     },
  { to: '/proofs',        icon: '📄', label: 'Comprobantes'  },
  { to: '/subscriptions', icon: '📋', label: 'Suscripciones' },
  { to: '/michi-del-mes', icon: '🏆', label: 'Michi del Mes' },
  { to: '/testimonials',  icon: '🌟', label: 'Testimonios'   },
  { to: '/plans', icon: '📦', label: 'Planes' },
];

export default function AdminLayout() {
  const { logout }     = useAuth();
  const navigate       = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className={`admin-layout ${collapsed ? 'collapsed' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            {!collapsed && <div><strong>MichiMix</strong><p>Admin</p></div>}
          </div>
          <button className="sidebar-toggle" onClick={() => setCollapsed(c => !c)}>
            {collapsed ? '→' : '←'}
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {!collapsed && <span className="nav-label">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <button className="sidebar-logout" onClick={() => { logout(); navigate('/login'); }}>
          <span>❌</span>
          {!collapsed && <span>Cerrar sesión</span>}
        </button>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
