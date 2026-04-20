import React, { useEffect, useRef, useState } from 'react';
import { adminApi } from '../services/adminApi';
import StatCard from '../components/StatCard';
import './Dashboard.css';

const formatSubId = (id) => `AA${354 + id}`;

const STATUS_LABEL = {
  active:           'Activa',
  pending_payment:  'Pend. pago',
  paused:           'Pausada',
  cancelled:        'Cancelada',
  pending:          'Pendiente',
  verified:         'Verificado',
  rejected:         'Rechazado',  
};

export default function Dashboard() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  const [uploadingId,  setUploadingId]  = useState(null);
  const fileInputRef  = useRef(null);
  const pendingSubRef = useRef(null);

  const load = async () => {
    try {
      setLoading(true); setError('');
      const res = await adminApi.getDashboard();
      setData(res.data);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const triggerUpload = (catId) => {
    pendingSubRef.current = catId;
    fileInputRef.current.click();
  };

  const handleFileChange = async (e) => {
    const file  = e.target.files[0];
    const catId = pendingSubRef.current;
    if (!file || !catId) return;
    setUploadingId(catId);
    try {
      await adminApi.uploadCatPhoto(catId, file);
      load();
    } catch (err) { alert(err.message); }
    finally { setUploadingId(null); pendingSubRef.current = null; e.target.value = ''; }
  };

  if (loading) return <div className="page-loading">⏳ Cargando dashboard...</div>;
  if (error)   return <div className="page-error">❌ {error}</div>;

  const { stats, recentSubs } = data;

  return (
    <div className="dashboard">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">Resumen general de MichiMix Club</p>
        </div>
        <button className="btn-refresh" onClick={load}>🔄 Actualizar</button>
      </div>

      {/* Alertas */}
      {stats.pending_proofs > 0 && (
        <div className="alert-bar alert-bar--warning">
          <span className="alert-bar__dot" />
          <span>
            {stats.pending_proofs} comprobante{stats.pending_proofs !== 1 ? 's' : ''} pendiente{stats.pending_proofs !== 1 ? 's' : ''} de verificación
          </span>
        </div>
      )}
      {stats.subs_without_cat_photo > 0 && (
        <div className="alert-bar alert-bar--info">
          <span className="alert-bar__dot" />
          <span>
            {stats.subs_without_cat_photo} suscriptor{stats.subs_without_cat_photo !== 1 ? 'es activos' : ' activo'} sin foto de gato — no participarán del sorteo Michi del Mes
          </span>
        </div>
      )}

      {/* Stats */}
      <div className="stats-grid">
        <StatCard icon="🐱" label="Total suscriptores"    value={stats.total_subscribers} color="pink"   />
        <StatCard icon="✅" label="Suscripciones activas" value={stats.active_subs}       color="green"  />
        <StatCard icon="⏳" label="Pendientes de pago"    value={stats.pending_payment}   color="golden" />
        <StatCard icon="🧾" label="Comprobantes pend."    value={stats.pending_proofs}    color="red"    />
        <StatCard icon="💰" label="Recaudado este mes"    value={`$${Number(stats.revenue_this_month).toLocaleString('es-AR')}`} color="blue" />
      </div>

      {/* Últimas suscripciones */}
      <div className="dashboard-card">
        <div className="card-header">
          <h3>Últimas suscripciones</h3>
          <span className="card-count">{recentSubs.length} recientes</span>
        </div>
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Suscriptor</th>
                <th>Plan</th>
                <th>Ciudad</th>
                <th>Estado</th>
                <th>Comprobante</th>
                <th>Michi del Mes</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {recentSubs.map((sub, idx) => (
                <tr
                  key={`${sub.id}-${idx}`}
                  className={sub.status === 'sin_suscripcion' ? 'row--alert' : ''}
                >
                  <td>
                    <span className="sub-id">
                      {sub.id ? `#${formatSubId(sub.id)}` : '—'}
                    </span>
                  </td>
                  <td>
                    <div className="user-row">
                      <div
                        className="user-avatar"
                        data-initials={sub.full_name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                      />
                      <div>
                        <strong>{sub.full_name}</strong><br />
                        <small className="text-muted">{sub.email}</small>
                        {sub.status === 'sin_suscripcion' && (
                          <><br /><small style={{ color: 'var(--red)', fontSize: '0.72rem' }}>⚠️ Sin suscripción activa</small></>
                        )}
                      </div>
                    </div>
                  </td>
                  <td>{sub.plan}</td>
                  <td className="text-muted">{sub.city}</td>
                  <td>
                    <span className={`status-pill status-${sub.status}`}>
                      {STATUS_LABEL[sub.status] ?? sub.status}
                    </span>
                  </td>
                  <td>
                    {sub.proof_status
                      ? <span className={`status-pill status-${sub.proof_status}`}>{STATUS_LABEL[sub.proof_status] ?? sub.proof_status}</span>
                      : <span className="text-muted">—</span>
                    }
                  </td>
                  <td>
                    {sub.status === 'active'
                      ? sub.cat_photo_count > 0
                        ? <span className="status-pill status-active">✅ {sub.cat_name}</span>
                        : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span className="status-pill status-pending_payment">⚠️ Sin foto</span>
                            {sub.cat_id && (
                              <button
                                className="btn-verify btn-verify--ghost"
                                style={{ padding: '3px 8px', fontSize: '0.7rem' }}
                                disabled={uploadingId === sub.cat_id}
                                onClick={() => triggerUpload(sub.cat_id)}
                              >
                                {uploadingId === sub.cat_id ? '⏳' : '📷'}
                              </button>
                            )}
                          </div>
                        )
                      : <span className="text-muted">—</span>
                    }
                  </td>
                  <td className="text-muted" style={{ fontSize: '0.78rem' }}>
                    {new Date(sub.created_at).toLocaleDateString('es-AR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}