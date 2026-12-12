// La sesión se guarda en el navegador (localStorage) con esta clave.
// Dentro va un texto JSON como: { "id": 1, "name": "Laura Gómez", "loginAt": "..." }
const CLAVE_SESION = "session";

// import.meta.url es la ubicación de este archivo (js/auth.js),
// así "../index.html" apunta al login sin importar desde qué página se use.
const LOGIN_URL = new URL("../index.html", import.meta.url).href;

// Página a la que se va después de iniciar sesión
export const HOME_URL = new URL("../pages/operations.html", import.meta.url).href;

// Guarda la sesión cuando el usuario inicia sesión.
// Nunca se guarda la contraseña.
export function saveSession(usuario) {
  const sesion = {
    id: usuario.id,
    name: usuario.name,
    loginAt: new Date().toISOString(), // fecha y hora en que inició sesión
  };
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
}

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

// Cambia solo el nombre guardado en la sesión (se usa cuando la persona edita su perfil)
export function updateSessionName(nombre) {
  const sesion = getSession();
  if (sesion === null) {
    return;
  }
  sesion.name = nombre;
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
}

// Se usa al inicio de las páginas internas: si no hay sesión, manda al login
export function requireAuth() {
  const sesion = getSession();
  if (sesion === null) {
    window.location.replace(LOGIN_URL);
  }
  return sesion;
}

// Se usa en el login: si ya hay sesión, no tiene sentido ver el login
export function redirectIfLogged() {
  if (getSession() !== null) {
    window.location.replace(HOME_URL);
  }
}

// Borra la sesión y vuelve al login
export function logout() {
  localStorage.removeItem(CLAVE_SESION);
  window.location.replace(LOGIN_URL);
}
