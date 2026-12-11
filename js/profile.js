// Página de perfil: muestra los datos del usuario que inició sesión.
import { getSession } from "./auth.js";
import { getUserById } from "./api.js";
import { mostrarAlerta } from "./ui.js";

// Convierte "1998-05-14" en "14 de mayo de 1998"
function formatearFecha(texto) {
  return new Date(texto).toLocaleDateString("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

// Pone los datos del usuario en la página
function mostrarPerfil(usuario) {
  // Resumen de arriba
  document.querySelector("#perfil-inicial").textContent = usuario.name.charAt(0).toUpperCase();
  document.querySelector("#perfil-nombre").textContent = usuario.name;
  document.querySelector("#perfil-correo").textContent = usuario.email;
  if (usuario.createdAt) {
    document.querySelector("#perfil-desde").textContent =
      "Cliente desde " + formatearFecha(usuario.createdAt);
  }

  // Formulario de datos personales
  document.querySelector("#name").value = usuario.name;
  document.querySelector("#document").value = usuario.document;
  document.querySelector("#birthDate").value = usuario.birthDate;
  document.querySelector("#email").value = usuario.email;
  document.querySelector("#phone").value = usuario.phone;
}

async function cargarPerfil() {
  const sesion = getSession();
  if (sesion === null) {
    return; // guard.js ya mandó a la persona al login
  }

  try {
    const usuario = await getUserById(sesion.id);
    mostrarPerfil(usuario);
  } catch (error) {
    mostrarAlerta("error", "No pudimos cargar tu perfil", error.message);
  }
}

cargarPerfil();

// Por ahora los formularios no guardan nada.
// BANK-38 completa el de datos personales y BANK-39 el de contraseña.
document.querySelector("#profile-form").addEventListener("submit", (event) => {
  event.preventDefault();
});
document.querySelector("#password-form").addEventListener("submit", (event) => {
  event.preventDefault();
});
