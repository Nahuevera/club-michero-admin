import React, { useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import './Dashboard.css';
import './Plans.css';

const SLUG_EMOJI = { classic: '🐱', premium: '🐱✨', multimichi: '🐱🐱' };

const DURATION_OPTIONS = [
  { value: 1,  label: '1 mes'  },
  { value: 3,  label: '3 meses' },
  { value: 6,  label: '6 meses' },
  { value: 12, label: '12 meses' },
];

const EMPTY_PLAN = {
  id:           null,
  name:         '',
  description:  '',
  price_monthly: '',
  is_active:    1,
  features:     [],
  slug:         '',
};

const parseFeatures = (f) => {
  if (Array.isArray(f)) return f;
  try { return JSON.parse(f || '[]'); } catch { return []; }
};

export default function Plans() {
  const [plans,   setPlans]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(null);   // plan editando
  const [saving,  setSaving]  = useState(false);
  const [toast,   setToast]   = useState('');
  const [newFeature, setNewFeature] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getPlans();
      setPlans(res.data.map(p => ({ ...p, features: parseFeatures(p.features) })));
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const showToast = (msg, color = 'green') => {
    setToast({ msg, color });
    setTimeout(() => setToast(''), 3200);
  };

  // ── Abrir modal ────────────────────────────────────────────────
  const openEdit = (plan) => {
    setNewFeature('');
    setModal({
      id:            plan.id,
      name:          plan.name,
      description:   plan.description,
      price_monthly: plan.price_monthly,
      is_active:     plan.is_active,
      features:      [...parseFeatures(plan.features)],
      slug:          plan.slug,
    });
  };

  const closeModal = () => { setModal(null); setNewFeature(''); };

  // ── Features helpers ───────────────────────────────────────────
  const addFeature = () => {
    const f = newFeature.trim();
    if (!f) return;
    setModal(m => ({ ...m, features: [...m.features, f] }));
    setNewFeature('');
  };

  const removeFeature = (i) => {
    setModal(m => ({ ...m, features: m.features.filter((_, idx) => idx !== i) }));
  };

  const moveFeature = (i, dir) => {
    setModal(m => {
      const arr = [...m.features];
      const to  = i + dir;
      if (to < 0 || to >= arr.length) return m;
      [arr[i], arr[to]] = [arr[to], arr[i]];
      return { ...m, features: arr };
    });
  };

  const updateFeature = (i, val) => {
    setModal(m => {
      const arr = [...m.features];
      arr[i] = val;
      return { ...m, features: arr };
    });
  };

  // ── Guardar ────────────────────────────────────────────────────
  const save = async () => {
    if (!modal.name.trim())         return alert('El nombre es requerido');
    if (!modal.price_monthly || Number(modal.price_monthly) <= 0)
      return alert('El precio debe ser mayor a 0');

    setSaving(true);
    try {
      await adminApi.updatePlan(modal.id, {
        name:          modal.name.trim(),
        description:   modal.description.trim(),
        price_monthly: Number(modal.price_monthly),
        is_active:     modal.is_active,
        features:      modal.features.filter(f => f.trim()),
      });
      showToast('✅ Plan actualizado — los cambios ya se ven en la landing');
      closeModal();
      load();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  // ── Toggle activo rápido ───────────────────────────────────────
  const toggleActive = async (plan) => {
    try {
      await adminApi.updatePlan(plan.id, { is_active: plan.is_active ? 0 : 1 });
      showToast(plan.is_active ? 'Plan desactivado' : '✅ Plan activado');
      load();
    } catch (err) { alert(err.message); }
  };

  if (loading) return <div className="page-loading">⏳ Cargando planes...</div>;

  return (
    <div>
      {/* Toast */}
      {toast && (
        <div className={`plans-toast plans-toast--${toast.color}`}>{toast.msg}</div>
      )}

      <div className="page-header">
        <div>
          <h1 className="page-title">Planes</h1>
          <p className="page-sub">
            Modificá precios, descripción y características sin tocar código.
            Los cambios se reflejan en la landing de inmediato.
          </p>
        </div>
        <button className="btn-refresh" onClick={load}>🔄 Actualizar</button>
      </div>

      {/* Cards de planes */}
      <div className="plans-admin-grid">
        {plans.map(plan => (
          <div
            key={plan.id}
            className={`plan-admin-card ${!plan.is_active ? 'plan-admin-card--inactive' : ''}`}
          >
            <div className="pac-header">
              <div className="pac-title">
                <span className="pac-emoji">{SLUG_EMOJI[plan.slug] || '🐱'}</span>
                <div>
                  <h3>{plan.name}</h3>
                  <span className={`status-pill ${plan.is_active ? 'status-active' : 'status-cancelled'}`}>
                    {plan.is_active ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
              </div>
              <div className="pac-price">
                ${Number(plan.price_monthly).toLocaleString('es-AR')}
                <span>/mes</span>
              </div>
            </div>

            <p className="pac-desc">{plan.description}</p>

            <ul className="pac-features">
              {parseFeatures(plan.features).map((f, i) => (
                <li key={i}>✓ {f}</li>
              ))}
            </ul>

            <div className="pac-actions">
              <button className="btn-verify btn-verify--pink" onClick={() => openEdit(plan)}>
                ✏️ Editar plan
              </button>
              <button
                className={`btn-verify ${plan.is_active ? 'btn-verify--ghost' : 'btn-verify--green'}`}
                onClick={() => toggleActive(plan)}
              >
                {plan.is_active ? '🙈 Desactivar' : '✅ Activar'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* ── Modal edición ── */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && closeModal()}>
          <div className="modal-box plans-modal">
            <div className="plans-modal-header">
              <h3>✏️ Editar — {modal.name || 'Plan'}</h3>
              <button className="plans-modal-close" onClick={closeModal}>✕</button>
            </div>

            <div className="plans-form">

              {/* Nombre */}
              <div className="plans-field">
                <label>Nombre del plan <span className="form-req">*</span></label>
                <input
                  type="text"
                  value={modal.name}
                  onChange={e => setModal(m => ({ ...m, name: e.target.value }))}
                  placeholder="Ej: Plan Classic"
                />
              </div>

              {/* Descripción */}
              <div className="plans-field">
                <label>Descripción</label>
                <textarea
                  rows={3}
                  value={modal.description}
                  onChange={e => setModal(m => ({ ...m, description: e.target.value }))}
                  placeholder="Descripción breve visible en la landing..."
                />
              </div>

              {/* Precio */}
              <div className="plans-field">
                <label>Precio mensual (ARS) <span className="form-req">*</span></label>
                <div className="plans-price-input">
                  <span>$</span>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={modal.price_monthly}
                    onChange={e => setModal(m => ({ ...m, price_monthly: e.target.value }))}
                    placeholder="0"
                  />
                </div>
                <small>
                  Precio actual:{' '}
                  <strong>${Number(modal.price_monthly || 0).toLocaleString('es-AR')}/mes</strong>
                </small>
              </div>

              {/* Estado */}
              <div className="plans-field plans-field--check">
                <label>
                  <input
                    type="checkbox"
                    checked={!!modal.is_active}
                    onChange={e => setModal(m => ({ ...m, is_active: e.target.checked ? 1 : 0 }))}
                  />
                  Plan activo (visible en la landing)
                </label>
              </div>

              {/* Features */}
              <div className="plans-field">
                <label>Características del plan</label>
                <small style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>
                  Estas aparecen como lista en la card del plan. Podés reordenarlas.
                </small>

                {/* Lista editable */}
                <div className="feature-list">
                  {modal.features.length === 0 && (
                    <div className="feature-empty">Sin características. Agregá la primera abajo.</div>
                  )}
                  {modal.features.map((f, i) => (
                    <div className="feature-item" key={i}>
                      <div className="feature-order">
                        <button
                          type="button"
                          className="feature-move"
                          onClick={() => moveFeature(i, -1)}
                          disabled={i === 0}
                        >▲</button>
                        <button
                          type="button"
                          className="feature-move"
                          onClick={() => moveFeature(i, 1)}
                          disabled={i === modal.features.length - 1}
                        >▼</button>
                      </div>
                      <input
                        type="text"
                        className="feature-input"
                        value={f}
                        onChange={e => updateFeature(i, e.target.value)}
                      />
                      <button
                        type="button"
                        className="feature-remove"
                        onClick={() => removeFeature(i)}
                      >✕</button>
                    </div>
                  ))}
                </div>

                {/* Agregar feature */}
                <div className="feature-add">
                  <input
                    type="text"
                    placeholder="Ej: Envío mensual incluido"
                    value={newFeature}
                    onChange={e => setNewFeature(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addFeature())}
                  />
                  <button
                    type="button"
                    className="btn-verify btn-verify--green"
                    onClick={addFeature}
                    disabled={!newFeature.trim()}
                  >+ Agregar</button>
                </div>
              </div>

            </div>

            {/* Preview */}
            <div className="plans-preview">
              <div className="plans-preview-label">👁 Preview de la landing</div>
              <div className="plans-preview-card">
                <div className="plans-preview-emoji">{SLUG_EMOJI[modal.slug] || '🐱'}</div>
                <div className="plans-preview-name">{modal.name || 'Nombre del plan'}</div>
                <div className="plans-preview-price">
                  ${Number(modal.price_monthly || 0).toLocaleString('es-AR')}
                  <span>/mes</span>
                </div>
                <div className="plans-preview-desc">{modal.description || 'Descripción del plan'}</div>
                <ul className="plans-preview-features">
                  {modal.features.filter(f => f.trim()).map((f, i) => (
                    <li key={i}>✓ {f}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="modal-actions" style={{ marginTop: 24 }}>
              <button
                className="btn-verify btn-verify--green"
                disabled={saving}
                onClick={save}
              >
                {saving ? '⏳ Guardando...' : '💾 Guardar cambios'}
              </button>
              <button className="btn-verify btn-verify--ghost" onClick={closeModal}>
                Cancelar
              </button>
            </div>

            <p className="plans-modal-note">
              💡 Los cambios se reflejan en la landing inmediatamente al guardar.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}