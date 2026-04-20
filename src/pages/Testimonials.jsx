import React, { useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import './Dashboard.css';

export default function Testimonials() {
  const [list, setList]             = useState([]);
  const [loading, setLoading]       = useState(true);
  const [processing, setProcessing] = useState(null);
  const [filter, setFilter]         = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getTestimonials(filter);
      setList(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [filter]);

  const toggle = async (t) => {
    setProcessing(t.id);
    try { await adminApi.toggleTestimonial(t.id, t.is_active ? 0 : 1); load(); }
    catch (err) { alert(err.message); }
    finally { setProcessing(null); }
  };

  const approve = async (t) => {
    setProcessing(t.id);
    try { await adminApi.approveTestimonial(t.id); load(); }
    catch (err) { alert(err.message); }
    finally { setProcessing(null); }
  };

  const reject = async (t) => {
    setProcessing(t.id);
    try { await adminApi.rejectTestimonial(t.id); load(); }
    catch (err) { alert(err.message); }
    finally { setProcessing(null); }
  };

  const pendingCount = list.filter(t => t.status === 'pending').length;

  if (loading) return <div className="page-loading">⏳ Cargando testimonios...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Testimonios</h1>
          <p className="page-sub">
            Aprobá reseñas antes de publicarlas en la landing
            {pendingCount > 0 && (
              <span style={{ color: 'var(--golden)', marginLeft: 8 }}>
                · {pendingCount} pendiente{pendingCount > 1 ? 's' : ''}
              </span>
            )}
          </p>
        </div>
        <button className="btn-refresh" onClick={load}>🔄 Actualizar</button>
      </div>

      <div className="dashboard-card">
        <div className="card-header">
          <h3>Todos los testimonios</h3>
          <span className="card-count">{list.length} total</span>
        </div>

        <div className="filters-row">
          <select className="filter-select" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">Todos</option>
            <option value="pending">⏳ Pendientes</option>
            <option value="approved">✅ Aprobados</option>
            <option value="rejected">❌ Rechazados</option>
          </select>
        </div>

        {list.length === 0 ? (
          <div className="page-loading">No hay testimonios {filter ? `con estado "${filter}"` : ''}.</div>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Nombre</th>
                  <th>Email</th>
                  <th>Comentario</th>
                  <th>Rating</th>
                  <th>Status</th>
                  <th>Visible</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {list.map(t => (
                  <tr key={t.id}>
                    <td className="text-muted">#{t.id}</td>
                    <td><strong>{t.name}</strong></td>
                    <td className="text-muted" style={{ fontSize: '0.78rem' }}>{t.email || '—'}</td>
                    <td style={{ maxWidth: 260, fontSize: '0.82rem', color: 'var(--text-soft)' }}>
                      {t.comment.length > 80 ? t.comment.slice(0, 80) + '...' : t.comment}
                    </td>
                    <td>
                      <span style={{ color: 'var(--golden)', letterSpacing: 1 }}>
                        {'★'.repeat(t.rating || 5)}{'☆'.repeat(5 - (t.rating || 5))}
                      </span>
                    </td>
                    <td>
                      <span className={`status-pill status-${
                        t.status === 'approved' ? 'verified' :
                        t.status === 'rejected' ? 'rejected' : 'pending_payment'
                      }`}>
                        {t.status === 'approved' ? '✅ Aprobado' :
                         t.status === 'rejected' ? '❌ Rechazado' : '⏳ Pendiente'}
                      </span>
                    </td>
                    <td>
                      <span className={`status-pill ${t.is_active ? 'status-active' : 'status-cancelled'}`}>
                        {t.is_active ? 'Visible' : 'Oculto'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {t.status !== 'approved' && (
                          <button
                            className="btn-verify btn-verify--green"
                            disabled={processing === t.id}
                            onClick={() => approve(t)}
                          >✅ Aprobar</button>
                        )}
                        {t.status !== 'rejected' && (
                          <button
                            className="btn-verify btn-verify--red"
                            disabled={processing === t.id}
                            onClick={() => reject(t)}
                          >❌ Rechazar</button>
                        )}
                        <button
                          className={`btn-verify ${t.is_active ? 'btn-verify--ghost' : 'btn-verify--green'}`}
                          disabled={processing === t.id}
                          onClick={() => toggle(t)}
                        >
                          {t.is_active ? '🙈 Ocultar' : '👁 Mostrar'}
                        </button>
                      </div>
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