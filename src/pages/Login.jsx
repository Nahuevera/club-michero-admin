import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { adminApi } from '../services/adminApi';
import './Login.css';

export default function Login() {
  const { login }               = useAuth();
  const [secret, setSecret]     = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!secret.trim()) return setError('Ingresá el código de acceso');
    setLoading(true); setError('');
    try {
      await adminApi.login(secret.trim());
      login(secret.trim());
    } catch {
      setError('Código incorrecto. Verificá tus credenciales.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-bg-blob" />
      <div className="login-card">
        <div className="login-logo">
          <span className="login-logo-icon"></span>
          <h1>MichiMix</h1>
          <p>Panel de Administración</p>
        </div>
        <form className="login-form" onSubmit={handleLogin}>
          <div className="login-field">
            <label>Código de acceso</label>
            <input type="password" placeholder="••••••••••••" value={secret} onChange={e => setSecret(e.target.value)} autoFocus />
          </div>
          {error && <div className="login-error">{error}</div>}
          <button className="login-btn" disabled={loading}>
            {loading ? '⏳ Verificando...' : 'Ingresar al panel'}
          </button>
        </form>
      </div>
    </div>
  );
}
