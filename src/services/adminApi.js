const BASE = 'https://club-michero-backend.onrender.com/api/admin';
 
const getSecret = () => sessionStorage.getItem('admin_secret') || '';
 
const headers = () => ({
  'Content-Type':   'application/json',
  'x-admin-secret': getSecret(),
});

const handle = async (res) => {
  const data = await res.json();
  if (res.status === 401) throw new Error('NO_AUTH');
  if (!data.ok) throw new Error(data.message || 'Error desconocido');
  return data;
};
 
export const adminApi = {
  login: async (secret) => {
    const res = await fetch(`${BASE}/dashboard`, {
      headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
    });
    if (res.status === 401) throw new Error('Credenciales inválidas');
    return res.json();
  },
 
  getDashboard: async () =>
    handle(await fetch(`${BASE}/dashboard`, { headers: headers() })),
 
  getSubscriptions: async () =>
    handle(await fetch(`${BASE}/subscriptions`, { headers: headers() })),
 
  // Todos los comprobantes (historial completo)
  getProofs: async () =>
    handle(await fetch(`${BASE}/proofs`, { headers: headers() })),
 

  // Solo pendientes (compatibilidad)
  getPendingProofs: async () =>
    handle(await fetch(`${BASE}/proofs/pending`, { headers: headers() })),
 
  verifyProof: async (id, status, notes = '') =>
    handle(await fetch(`${BASE}/proofs/${id}`, {
      method:  'PATCH',
      headers: headers(),
      body:    JSON.stringify({ status, admin_notes: notes }),
    })),
 
  // Activar suscripción manualmente sin comprobante (pago por WhatsApp, etc.)
  activateManual: async (subscriptionId, amount = null, notes = '') =>
    handle(await fetch(`${BASE}/subscriptions/${subscriptionId}/activate`, {
      method:  'POST',
      headers: headers(),
      body:    JSON.stringify({ amount_claimed: amount, admin_notes: notes }),
    })),

  getCandidates: async () =>
    handle(await fetch(`${BASE}/michi-del-mes/candidates`, { headers: headers() })),
 
  setWinner: async (catId) =>
    handle(await fetch(`${BASE}/michi-del-mes/winner`, {
      method:  'POST',
      headers: headers(),
      body:    JSON.stringify({ cat_id: catId }),
    })),
 
  getTestimonials: async (status = '') => {
    const q = status ? `?status=${status}` : '';
    return handle(await fetch(`${BASE}/testimonials${q}`, { headers: headers() }));
  },

  approveTestimonial: async (id) =>
    handle(await fetch(`${BASE}/testimonials/${id}`, {
      method:  'PATCH',
      headers: headers(),
      body:    JSON.stringify({ status: 'approved' }),
    })),
 
  rejectTestimonial: async (id) =>
    handle(await fetch(`${BASE}/testimonials/${id}`, {
      method:  'PATCH',
      headers: headers(),
      body:    JSON.stringify({ status: 'rejected', is_active: 0 }),
    })),
 
  toggleTestimonial: async (id, active) =>
    handle(await fetch(`${BASE}/testimonials/${id}`, {
      method:  'PATCH',
      headers: headers(),
      body:    JSON.stringify({ is_active: active }),
    })),

  getPlans: async () =>
    handle(await fetch(`${BASE}/plans`, { headers: headers() })),
 
  updatePlan: async (id, data) =>
    handle(await fetch(`${BASE}/plans/${id}`, {
      method:  'PATCH',
      headers: headers(),
      body:    JSON.stringify(data),
    })),
  // Upload manual de foto de gato (desde el admin, foto recibida por WhatsApp, etc.)
  uploadCatPhoto: async (catId, file) => {
    const formData = new FormData();
    formData.append('photo', file);
    const res = await fetch(`${BASE}/cats/${catId}/photo`, {
      method:  'PATCH',
      headers: { 'x-admin-secret': getSecret() }, // NO incluir Content-Type — fetch lo setea con boundary
      body:    formData,
    });
    return handle(res);
  },
};
