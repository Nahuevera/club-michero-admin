import React, { useEffect, useState, useMemo, useRef } from 'react';
import { adminApi } from '../services/adminApi';
import './Dashboard.css';

const formatSubId = (id) => (id ? `AA${354 + id}` : '—');

const STATUS_LABEL = {
  active:           'Activa',
  pending_payment:  'Pend. pago',
  paused:           'Pausada',
  cancelled:        'Cancelada',
};

export default function Subscriptions() {
  const [subs,         setSubs]         = useState([]);
  const [total,        setTotal]        = useState(0);
  const [loading,      setLoading]      = useState(true);
  const [statusFilter, setStatus]       = useState('');
  const [planFilter,   setPlan]         = useState('');
  const [uploadingId,  setUploadingId]  = useState(null);

  const fileInputRef  = useRef(null);
  const pendingCatRef = useRef(null);

  const statusOptions = useMemo(() => [...new Set(subs.map(s => s.status).filter(Boolean))].sort(), [subs]);
  const planOptions   = useMemo(() => [...new Set(subs.map(s => s.plan).filter(s => s && s !== '—'))].sort(), [subs]);

  const load = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getSubscriptions();
      setSubs(res.data ?? []);
      setTotal(res.total ?? res.data?.length ?? 0);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => subs.filter(s => {
    const matchStatus = !statusFilter || s.status === statusFilter;
    const matchPlan   = !planFilter   || s.plan   === planFilter;
    return matchStatus && matchPlan;
  }), [subs, statusFilter, planFilter]);

  const resetFilters = () => { setStatus(''); setPlan(''); };
  const hasFilters   = statusFilter || planFilter;

  // Contadores de alertas
  const sinSuscripcion = useMemo(() => subs.filter(s => s.status === 'sin_suscripcion').length, [subs]);
  const sinFoto        = useMemo(() => subs.filter(s => s.status === 'active' && s.cat_photo_count === 0).length, [subs]);

  const triggerUpload = (catId) => {
    pendingCatRef.current = catId;
    fileInputRef.current.click();
  };

  const handleFileChange = async (e) => {
    const file  = e.target.files[0];
    const catId = pendingCatRef.current;
    if (!file || !catId) return;
    setUploadingId(catId);
    try {
      await adminApi.uploadCatPhoto(catId, file);
      load();
    } catch (err) { alert(err.message); }
    finally { setUploadingId(null); pendingCatRef.current = null; e.target.value = ''; }
  };

  if (loading) return <div className="page-loading">⏳ Cargando suscripciones...</div>;

  return (
    <div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      <div className="page-header">
        <div>
          <h1 className="page-title">Suscripciones</h1>
          <p className="page-sub">
            {hasFilters
              ? `${filtered.length} resultado${filtered.length !== 1 ? 's' : ''} de ${total} en total`
              : `${total} en total`
            }
          </p>
        </div>
        <button className="btn-refresh" onClick={load}>🔄 Actualizar</button>
      </div>

      {/* Alertas de contingencia */}
      {sinSuscripcion > 0 && (
        <div className="alert-bar alert-bar--warning">
          <span className="alert-bar__dot" />
          <span>
            {sinSuscripcion} subscriber{sinSuscripcion !== 1 ? 's registrados' : ' registrado'} sin completar la suscripción — considerá contactarlos
          </span>
        </div>
      )}
      {sinFoto > 0 && (
        <div className="alert-bar alert-bar--info">
          <span className="alert-bar__dot" />
          <span>
            {sinFoto} suscriptor{sinFoto !== 1 ? 'es activos' : ' activo'} sin foto de gato — no participarán del sorteo Michi del Mes
          </span>
        </div>
      )}

      <div className="dashboard-card">
        <div className="card-header">
          <h3>Listado completo</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {hasFilters && (
              <button className="btn-clear-filters" onClick={resetFilters}>✕ Limpiar filtros</button>
            )}
            <span className="card-count">{filtered.length} mostrados</span>
          </div>
        </div>

        <div className="filters-row">
          <select className="filter-select" value={statusFilter} onChange={e => setStatus(e.target.value)}>
            <option value="">Todos los estados</option>
            {statusOptions.map(st => (
              <option key={st} value={st}>{STATUS_LABEL[st] ?? st}</option>
            ))}
          </select>
          <select className="filter-select" value={planFilter} onChange={e => setPlan(e.target.value)}>
            <option value="">Todos los planes</option>
            {planOptions.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="page-loading">
            {hasFilters ? '😿 No hay suscripciones con esos filtros' : '😿 No hay suscripciones todavía'}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Suscriptor</th>
                  <th>Plan</th>
                  <th>Duración</th>
                  <th>Michi</th>
                  <th>Estado</th>
                  <th>Michi del Mes</th>
                  <th>Inicio</th>
                  <th>Fin</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s, idx) => (
                  <tr
                    key={`${s.subscriber_id}-${idx}`}
                    className={s.status === 'sin_suscripcion' ? 'row--alert' : ''}
                  >
                    <td>
                      <span className="sub-id">
                        {s.id ? `#${formatSubId(s.id)}` : <span className="text-muted">—</span>}
                      </span>
                    </td>
                    <td>
                      <strong>{s.full_name}</strong><br />
                      <small className="text-muted">
                        {s.email} · {s.city}
                      </small>
                      {s.status === 'sin_suscripcion' && (
                        <><br /><small style={{ color: 'var(--red)', fontSize: '0.72rem' }}>
                          ⚠️ Registrado sin completar suscripción
                        </small></>
                      )}
                    </td>
                    <td>{s.plan !== '—' ? s.plan : <span className="text-muted">—</span>}</td>
                    <td>
                      {s.duration_months
                        ? `${s.duration_months} ${s.duration_months === 1 ? 'mes' : 'meses'}`
                        : <span className="text-muted">—</span>
                      }
                    </td>
                    <td>
                      {s.cat_name
                        ? <span>🐱 {s.cat_name}</span>
                        : <span className="text-muted">Sin michi</span>
                      }
                    </td>
                    <td>
                      <span className={`status-pill status-${s.status}`}>
                        {STATUS_LABEL[s.status] ?? s.status}
                      </span>
                    </td>
                    <td>
                      {s.status === 'active'
                        ? s.cat_photo_count > 0
                          ? <span className="status-pill status-active">✅ Participa</span>
                          : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span className="status-pill status-pending_payment">⚠️ Sin foto</span>
                              {s.cat_id && (
                                <button
                                  className="btn-verify btn-verify--ghost"
                                  style={{ padding: '3px 8px', fontSize: '0.7rem' }}
                                  disabled={uploadingId === s.cat_id}
                                  onClick={() => triggerUpload(s.cat_id)}
                                >
                                  {uploadingId === s.cat_id ? '⏳' : '📷'}
                                </button>
                              )}
                            </div>
                          )
                        : <span className="text-muted">—</span>
                      }
                    </td>
                    <td className="text-muted" style={{ fontSize: '0.78rem' }}>
                      {s.start_date
                        ? new Date(s.start_date).toLocaleDateString('es-AR')
                        : <span className="text-muted">—</span>
                      }
                    </td>
                    <td className="text-muted" style={{ fontSize: '0.78rem' }}>
                      {s.end_date
                        ? new Date(s.end_date).toLocaleDateString('es-AR')
                        : <span className="text-muted">—</span>
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}