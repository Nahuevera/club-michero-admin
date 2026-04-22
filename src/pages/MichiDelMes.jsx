import React, { useEffect, useState, useMemo, useRef } from 'react';
import { adminApi } from '../services/adminApi';
import './Dashboard.css';
import './Michidelmes.css';
// Agregar al inicio del archivo, después de los imports:
const BACKEND_URL = 'https://club-michero-backend.onrender.com';
const imgUrl = (url) => !url ? null : url.startsWith('http') ? url : `${BACKEND_URL}${url}`;

export default function MichiDelMes() {
  const [candidates, setCandidates] = useState([]);   // con foto → sorteo
  const [excluded,   setExcluded]   = useState([]);   // sin foto → advertencia
  const [loading,    setLoading]    = useState(true);
  const [winner,     setWinner]     = useState(null);
  const [spinning,   setSpinning]   = useState(false);
  const [confirmed,  setConfirmed]  = useState(false);

  // Upload manual de foto
  const [uploadingId, setUploadingId] = useState(null);
  const fileInputRef  = useRef(null);
  const pendingCatRef = useRef(null);

  const spinRef = useRef(null);

  const load = async () => {
    try {
      setLoading(true);
      setWinner(null);
      setConfirmed(false);
      const res = await adminApi.getCandidates();
      setCandidates(res.data     ?? []);
      setExcluded(res.excluded   ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);
  useEffect(() => () => clearTimeout(spinRef.current), []);

  // ── Sorteo ────────────────────────────────────────────────────
  const startSorteo = () => {
    if (spinning || candidates.length === 0) return;
    setSpinning(true);
    setWinner(null);
    setConfirmed(false);

    const steps = 18 + Math.floor(Math.random() * 8);
    let step = 0;

    const tick = () => {
      setWinner(candidates[step % candidates.length]);
      step++;
      const delay = step < steps - 6 ? 80 : step < steps - 2 ? 160 : 280;
      if (step < steps) {
        spinRef.current = setTimeout(tick, delay);
      } else {
        setWinner(candidates[Math.floor(Math.random() * candidates.length)]);
        setSpinning(false);
      }
    };
    tick();
  };

  const confirmWinner = async () => {
    if (!winner) return;
    if (!confirm(
      `¿Confirmar a "${winner.name}" como Michi del Mes?\n\n` +
      `Seleccionado por sorteo aleatorio entre ${candidates.length} participantes.\n` +
      `Se aplicará 1 mes gratis automáticamente.`
    )) return;

    try {
      const res = await adminApi.setWinner(winner.id);
      alert(res.message);
      setConfirmed(true);
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  // ── Upload manual de foto ─────────────────────────────────────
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
    } catch (err) {
      alert(err.message || 'Error al subir la foto');
    } finally {
      setUploadingId(null);
      pendingCatRef.current = null;
      e.target.value = '';
    }
  };

  // ── Helpers ───────────────────────────────────────────────────
  const getMedal = (i) => {
    if (i === 0) return '🥇';
    if (i === 1) return '🥈';
    if (i === 2) return '🥉';
    return `#${i + 1}`;
  };

  // Todos los participantes juntos para la tabla
  const allParticipants = useMemo(() => [
    ...candidates.map(c => ({ ...c, hasPhoto: true  })),
    ...excluded.map(c   => ({ ...c, hasPhoto: false })),
  ], [candidates, excluded]);

  if (loading) return <div className="page-loading">⏳ Cargando participantes...</div>;

  return (
    <div>
      {/* Input file oculto para upload manual */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      <div className="page-header">
        <div>
          <h1 className="page-title">🏆 Michi del Mes</h1>
          <p className="page-sub">
            El ganador se determina por sorteo aleatorio entre todos los participantes con foto
          </p>
        </div>
        <button className="btn-refresh" onClick={load}>🔄 Actualizar</button>
      </div>

      {/* ── Advertencia gatos sin foto ── */}
      {excluded.length > 0 && (
        <div className="alert-bar alert-bar--warning" style={{ marginBottom: 20 }}>
          <span className="alert-bar__dot" />
          <span>
            <strong>{excluded.length} gato{excluded.length !== 1 ? 's' : ''}</strong>
            {' '}no {excluded.length !== 1 ? 'participan' : 'participa'} del sorteo por no tener foto:{' '}
            <strong>{excluded.map(e => `${e.name} (${e.owner})`).join(', ')}</strong>.
            {' '}Podés subir la foto manualmente desde la tabla.
          </span>
        </div>
      )}

      {allParticipants.length === 0 ? (
        <div className="dashboard-card">
          <div className="page-loading">😿 No hay participantes todavía</div>
        </div>
      ) : (
        <>
          {/* ── Card de sorteo ── */}
          <div className="sorteo-card">
            <div className="sorteo-card-header">
              <div>
                <h2 className="sorteo-card-title">🎲 Sorteo del mes</h2>
                <p className="sorteo-card-sub">
                  {winner && !spinning
                    ? `Ganador sorteado entre ${candidates.length} participante${candidates.length !== 1 ? 's' : ''} con foto`
                    : `${candidates.length} de ${allParticipants.length} participante${allParticipants.length !== 1 ? 's' : ''} apto${candidates.length !== 1 ? 's' : ''} para el sorteo`
                  }
                </p>
              </div>

              <div className="sorteo-card-actions">
                <button
                  className={`btn-sorteo${spinning ? ' btn-sorteo--spinning' : ''}`}
                  onClick={startSorteo}
                  disabled={spinning || candidates.length === 0}
                >
                  <span className="sorteo-icon">🎲</span>
                  {spinning ? 'Sorteando...' : 'Realizar sorteo'}
                </button>

                {winner && !spinning && (
                  <button
                    className="winner-confirm-btn"
                    onClick={confirmWinner}
                    disabled={confirmed}
                  >
                    {confirmed ? '✅ Confirmado' : '✅ Confirmar ganador'}
                  </button>
                )}
              </div>
            </div>

            {winner && (
              <div className={`winner-reveal${spinning ? ' winner-reveal--spinning' : ''}`}>
                <div className="winner-photo">
                  <div className="winner-photo-inner">
                    {winner.photo_url
                      ? <img src={imgUrl(winner.photo_url)} alt={winner.name} />
                      : <span>🐱</span>
                    }
                  </div>
                  {!spinning && <span className="winner-crown">👑</span>}
                </div>
                <div className="winner-info">
                  <span className={`winner-label${spinning ? ' winner-label--spinning' : ''}`}>
                    {spinning ? 'Sorteando...' : 'Ganador del sorteo'}
                  </span>
                  <h2 className="winner-name">{winner.name}</h2>
                  <p className="winner-meta">{winner.owner} · {winner.city}</p>
                  {!spinning && (
                    <p className="winner-note">
                      Al confirmar se aplica 1 mes gratis automáticamente.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ── Tabla de TODOS los participantes ── */}
          <div className="dashboard-card">
            <div className="card-header">
              <h3>Todos los participantes</h3>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                {excluded.length > 0 && (
                  <span className="card-count" style={{ color: 'var(--golden)' }}>
                    ⚠️ {excluded.length} sin foto
                  </span>
                )}
                <span className="card-count">{allParticipants.length} total</span>
              </div>
            </div>
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Pos.</th>
                    <th>Michi</th>
                    <th>Dueño</th>
                    <th>Ciudad</th>
                    <th>Sorteo</th>
                    <th>Foto</th>
                  </tr>
                </thead>
                <tbody>
                  {allParticipants.map((cat, i) => (
                    <tr
                      key={cat.id}
                      className={
                        !spinning && winner?.id === cat.id && cat.hasPhoto
                          ? 'ranking-row--winner'
                          : spinning && winner?.id === cat.id
                          ? 'ranking-row--highlight'
                          : !cat.hasPhoto
                          ? 'ranking-row--excluded'
                          : ''
                      }
                    >
                      <td>
                        <span className="ranking-medal">
                          {cat.hasPhoto ? getMedal(i) : '—'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="ranking-photo">
                            {cat.photo_url
                              ? <img src={imgUrl(cat.photo_url)} alt={cat.name} />
                              : <span style={{ fontSize: '1.2rem' }}>🐱</span>
                            }
                          </div>
                          <strong>{cat.name}</strong>
                        </div>
                      </td>
                      <td className="text-muted">{cat.owner}</td>
                      <td className="text-muted">{cat.city}</td>
                      <td>
                        {cat.hasPhoto
                          ? <span className="status-pill status-active">Participa</span>
                          : <span className="status-pill status-pending_payment">Sin foto</span>
                        }
                      </td>
                      <td>
                        {cat.hasPhoto ? (
                          <button
                            className="btn-verify btn-verify--ghost"
                            onClick={() => triggerUpload(cat.id)}
                            disabled={uploadingId === cat.id}
                            title="Reemplazar foto"
                          >
                            {uploadingId === cat.id ? '⏳' : '🔄 Cambiar'}
                          </button>
                        ) : (
                          <button
                            className="btn-verify btn-verify--green"
                            onClick={() => triggerUpload(cat.id)}
                            disabled={uploadingId === cat.id}
                          >
                            {uploadingId === cat.id ? '⏳ Subiendo...' : '📷 Subir foto'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}