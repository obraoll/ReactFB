// "/api" est redirigé vers http://localhost:3000 par le proxy de Vite (vite.config.js)
const API_URL = '/api';

// Id de l'utilisateur connecté (session enregistrée par AuthContext), ou "" si visiteur
function idUtilisateur() {
  try {
    return String(JSON.parse(localStorage.getItem('utilisateur'))?.id ?? '');
  } catch {
    return '';
  }
}

async function request(route, options = {}) {
  let res;
  try {
    // Le serveur relit le rôle de cet utilisateur dans la base (Backend/middlewares/acces.js)
    const headers = { ...options.headers, 'X-Utilisateur-Id': idUtilisateur() };
    res = await fetch(`${API_URL}${route}`, { ...options, headers });
  } catch {
    throw new Error("Impossible de joindre le serveur. Le backend est-il lancé ?");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Une erreur est survenue.');
  return data;
}

// Envoie un objet en JSON avec la méthode demandée (POST, PUT)
function envoyer(methode, route, body) {
  return request(route, {
    method: methode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

// GET : renvoie les données ou lance une Error avec le message du serveur
export function get(route) {
  return request(route);
}

// POST JSON : idem
export function post(route, body) {
  return envoyer('POST', route, body);
}

// PUT JSON : modification
export function put(route, body) {
  return envoyer('PUT', route, body);
}

// PATCH JSON : modification partielle (une ligne du panier)
export function patch(route, body) {
  return envoyer('PATCH', route, body);
}

// DELETE : suppression
export function del(route) {
  return request(route, { method: 'DELETE' });
}
