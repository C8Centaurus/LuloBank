// La sesión se guarda en el navegador (localStorage) con esta clave.
// Dentro va un texto JSON como: { "id": 1, "name": "Laura Gómez", "loginAt": "..." }
const CLAVE_SESION = "session";

// import.meta.url es la ubicación de este archivo (js/auth.js),
// así "../index.html" apunta al login sin importar desde qué página se use.
const LOGIN_URL = new URL("../index.html", import.meta.url).href;

// Devuelve la sesión guardada, o null si no hay ninguna
export function getSession() {
  const texto = localStorage.getItem(CLAVE_SESION);
  if (texto === null) {
    return null;
  }
  try {
    return JSON.parse(texto);
  } catch {
    return null; // si el texto está dañado, lo tratamos como "sin sesión"
  }
}

// Se usa al inicio de las páginas internas: si no hay sesión, manda al login
export function requireAuth() {
  const sesion = getSession();
  if (sesion === null) {
    window.location.replace(LOGIN_URL);
  }
  return sesion;
}

// Borra la sesión y vuelve al login
export function logout() {
  localStorage.removeItem(CLAVE_SESION);
  window.location.replace(LOGIN_URL);
}
