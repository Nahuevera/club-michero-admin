import React, { useEffect, useState, useMemo, useRef } from 'react';
import { adminApi } from '../services/adminApi';
import './Dashboard.css';

const formatSubId = (id) => `AA${354 + id}`;
const OFFSET = 354;

const STATUS_LABEL = {
  pending:  'Pendiente',
  verified: 'Verificado',
  rejected: 'Rechazado',
};

export default function Proofs() {
  const [proofs,        setProofs]        = useState([]);
  const [total,         setTotal]         = useState(0);
  const [loading,       setLoading]       = useState(true);
  const [modal,         setModal]         = useState(null);
  const [manualModal,   setManualModal]   = useState(false);
  const [processing,    setProcessing]    = useState(null);
  const [statusFilter,  setStatus]        = useState('');
  const [planFilter,    setPlan]          = useState('');
  const [manualForm,    setManualForm]    = useState({ sub_display_id: '', amount: '', notes: '' });
  const [manualLoading, setManualLoading] = useState(false);
  const [manualError,   setManualError]   = useState('');
  const [uploadingId,   setUploadingId]   = useState(null);

  const fileInputRef  = useRef(null);
  const pendingCatRef = useRef(null);

  const statusOptions = useMemo(() => [...new Set(proofs.map(p => p.status).filter(Boolean))].sort(), [proofs]);
  const planOptions   = useMemo(() => [...new Set(proofs.map(p => p.plan).filter(Boolean))].sort(),   [proofs]);

  const load = async () => {
    try {
      setLoading(true);
      setProofs([]);
      const res = await adminApi.getProofs();
      setProofs(res.data ?? []);
      setTotal(res.total ?? res.data?.length ?? 0);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => proofs.filter(p => {
    const matchStatus = !statusFilter || p.status === statusFilter;
    const matchPlan   = !planFilter   || p.plan   === planFilter;
    return matchStatus && matchPlan;
  }), [proofs, statusFilter, planFilter]);

  const resetFilters = () => { setStatus(''); setPlan(''); };
  const hasFilters   = statusFilter || planFilter;
  const pendingCount = useMemo(() => proofs.filter(p => p.status === 'pending').length, [proofs]);

  const verify = async (proofId, status) => {
    setProcessing(proofId);
    try {
      const res = await adminApi.verifyProof(proofId, status);
      alert(res.message);
      setModal(null);
      load();
    } catch (err) { alert(err.message); }
    finally { setProcessing(null); }
  };

  const activateManual = async () => {
    setManualError('');
    const displayId = Number(manualForm.sub_display_id);
    if (!displayId || isNaN(displayId)) {
      setManualError('Ingresá el ID visible en pantalla (ej: 363 para #AA363)');
      return;
    }
    const realId = displayId - OFFSET;
    if (realId <= 0) {
      setManualError(`ID inválido. El mínimo es ${OFFSET + 1}`);
      return;
    }
    setManualLoading(true);
    try {
      const res = await adminApi.activateManual(
        realId,
        manualForm.amount ? Number(manualForm.amount) : null,
        manualForm.notes || 'Pago confirmado manualmente'
      );
      alert(res.message);
      setManualModal(false);
      setManualForm({ sub_display_id: '', amount: '', notes: '' });
      load();
    } catch (err) { setManualError(err.message); }
    finally { setManualLoading(false); }
  };

  const closeManual = () => {
    setManualModal(false);
    setManualError('');
    setManualForm({ sub_display_id: '', amount: '', notes: '' });
  };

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

  if (loading) return <div className="page-loading">⏳ Cargando comprobantes...</div>;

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
          <h1 className="page-title">Comprobantes</h1>
          <p className="page-sub">
            {hasFilters
              ? `${filtered.length} resultado${filtered.length !== 1 ? 's' : ''} de ${total} en total`
              : `${total} en total${pendingCount > 0 ? ` · ${pendingCount} pendiente${pendingCount !== 1 ? 's' : ''}` : ''}`
            }
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn-manual-activate" onClick={() => setManualModal(true)}>
            ⚡ Activar manualmente
          </button>
          <button className="btn-refresh" onClick={load}>🔄 Actualizar</button>
        </div>
      </div>

      <div className="dashboard-card">
        <div className="card-header">
          <h3>Todos los comprobantes</h3>
          {hasFilters && (
            <button className="btn-clear-filters" onClick={resetFilters}>✕ Limpiar filtros</button>
          )}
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
            {hasFilters ? '😿 No hay comprobantes con esos filtros' : '✅ No hay comprobantes todavía'}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Imagen</th>
                  <th>Suscripción</th>
                  <th>Suscriptor</th>
                  <th>Plan</th>
                  <th>Monto</th>
                  <th>Estado</th>
                  <th>Michi del Mes</th>
                  <th>Fecha</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id}>
                    <td>
                      {p.file_url && p.file_url !== ''
                        ? p.file_url.match(/\.(jpg|jpeg|png|webp)$/i)
                          ? <img
                              src={p.file_url}
                              alt="comprobante"
                              className="proof-thumb"
                              onClick={() => setModal(p)}
                            />
                          : <button
                              className="btn-verify btn-verify--ghost"
                              onClick={() => window.open(p.file_url)}
                            >📄 PDF</button>
                        : <span className="manual-badge">⚡ Manual</span>
                      }
                    </td>
                    <td>
                      <span className="sub-id">#{formatSubId(p.subscription_id)}</span>
                    </td>
                    <td>
                      <strong>{p.full_name}</strong><br />
                      <small className="text-muted">{p.email}</small>
                    </td>
                    <td>{p.plan}</td>
                    <td>
                      <strong style={{ color: 'var(--golden)' }}>
                        {p.amount_claimed && Number(p.amount_claimed) > 0
                          ? `$${Number(p.amount_claimed).toLocaleString('es-AR')}`
                          : '—'}
                      </strong>
                    </td>
                    <td>
                      <span className={`status-pill status-${p.status}`}>
                        {STATUS_LABEL[p.status] ?? p.status}
                      </span>
                    </td>
                    <td>
                      {p.cat_photo_count > 0
                        ? <span className="status-pill status-active">✅ {p.cat_name}</span>
                        : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span className="status-pill status-pending_payment">⚠️ Sin foto</span>
                            {p.cat_id && (
                              <button
                                className="btn-verify btn-verify--green"
                                style={{ padding: '3px 8px', fontSize: '0.7rem' }}
                                disabled={uploadingId === p.cat_id}
                                onClick={() => triggerUpload(p.cat_id)}
                              >
                                {uploadingId === p.cat_id ? '⏳' : '📷'}
                              </button>
                            )}
                          </div>
                        )
                      }
                    </td>
                    <td className="text-muted" style={{ fontSize: '0.78rem' }}>
                      {new Date(p.created_at).toLocaleDateString('es-AR')}
                    </td>
                    <td>
                      {p.status === 'pending' ? (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            className="btn-verify btn-verify--green"
                            disabled={processing === p.id}
                            onClick={() => verify(p.id, 'verified')}
                          >✅ Verificar</button>
                          <button
                            className="btn-verify btn-verify--red"
                            disabled={processing === p.id}
                            onClick={() => verify(p.id, 'rejected')}
                          >❌ Rechazar</button>
                        </div>
                      ) : (
                        <span className="text-muted" style={{ fontSize: '0.78rem' }}>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal detalle comprobante */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h3>Comprobante #{formatSubId(modal.subscription_id)}</h3>
            {modal.file_url && modal.file_url !== '' && (
              <img src={modal.file_url} alt="comprobante" />
            )}
            <div className="modal-info">
              <strong>Suscriptor:</strong> {modal.full_name} ({modal.email})<br />
              <strong>Plan:</strong> {modal.plan}<br />
              <strong>Monto:</strong> {modal.amount_claimed && Number(modal.amount_claimed) > 0
                ? `$${Number(modal.amount_claimed).toLocaleString('es-AR')}` : '—'}<br />
              <strong>Estado:</strong>{' '}
              <span className={`status-pill status-${modal.status}`}>
                {STATUS_LABEL[modal.status] ?? modal.status}
              </span><br />
              <strong>Michi del Mes:</strong>{' '}
              {modal.cat_photo_count > 0
                ? <span className="status-pill status-active">✅ Participa</span>
                : <span className="status-pill status-pending_payment">⚠️ Sin foto</span>
              }
            </div>
            <div className="modal-actions">
              {modal.status === 'pending' && (
                <>
                  <button
                    className="btn-verify btn-verify--green"
                    disabled={processing === modal.id}
                    onClick={() => verify(modal.id, 'verified')}
                  >✅ Verificar y activar</button>
                  <button
                    className="btn-verify btn-verify--red"
                    disabled={processing === modal.id}
                    onClick={() => verify(modal.id, 'rejected')}
                  >❌ Rechazar</button>
                </>
              )}
              <button className="btn-verify btn-verify--ghost" onClick={() => setModal(null)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal activación manual */}
      {manualModal && (
        <div className="modal-overlay" onClick={closeManual}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h3>⚡ Activar suscripción manualmente</h3>
            <p className="modal-manual-desc">
              Usá esto cuando el cliente confirmó el pago por WhatsApp u otro medio externo
              y no subió comprobante en el sistema.
            </p>
            <div className="modal-form">
              <div className="form-field">
                <label>ID de suscripción <span className="form-req">*</span></label>
                <input
                  type="number"
                  placeholder="Ej: 363 (para #AA363)"
                  value={manualForm.sub_display_id}
                  onChange={e => { setManualError(''); setManualForm(f => ({ ...f, sub_display_id: e.target.value })); }}
                  className="form-input"
                />
                <small className="text-muted">
                  El número que ves en la tabla. Ej: si dice <strong>#AA363</strong>, ingresá <strong>363</strong>.
                </small>
              </div>
              <div className="form-field">
                <label>Monto abonado <span className="text-muted">(opcional)</span></label>
                <input
                  type="number"
                  placeholder="Ej: 12500"
                  value={manualForm.amount}
                  onChange={e => setManualForm(f => ({ ...f, amount: e.target.value }))}
                  className="form-input"
                />
              </div>
              <div className="form-field">
                <label>Notas <span className="text-muted">(opcional)</span></label>
                <input
                  type="text"
                  placeholder="Ej: Pago confirmado por WhatsApp"
                  value={manualForm.notes}
                  onChange={e => setManualForm(f => ({ ...f, notes: e.target.value }))}
                  className="form-input"
                />
              </div>
              {manualError && <p className="form-error">{manualError}</p>}
            </div>
            <div className="modal-actions">
              <button
                className="btn-verify btn-verify--green"
                onClick={activateManual}
                disabled={manualLoading || !manualForm.sub_display_id}
              >
                {manualLoading ? '⏳ Activando...' : '⚡ Activar suscripción'}
              </button>
              <button className="btn-verify btn-verify--ghost" onClick={closeManual}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}