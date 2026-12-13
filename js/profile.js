// Página de perfil: muestra los datos del usuario que inició sesión y deja editarlos.
import { getSession, updateSessionName } from "./auth.js";
import { getUserByEmail, getUserById, updateUser } from "./api.js";
import { mostrarAlerta } from "./ui.js";
import { validarPerfil } from "./validators.js";

// Aquí se guardan los datos del usuario tal como están en el servidor
let usuarioActual = null;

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
    usuarioActual = await getUserById(sesion.id);
    mostrarPerfil(usuarioActual);
  } catch (error) {
    mostrarAlerta("error", "No pudimos cargar tu perfil", error.message);
  }
}

cargarPerfil();

// --- Editar datos personales ---
const formDatos = document.querySelector("#profile-form");
const mensajeDatos = document.querySelector("#profile-message");
const botonDatos = formDatos.querySelector("button[type='submit']");

formDatos.addEventListener("submit", async (event) => {
  event.preventDefault(); // evita que la página se recargue
  mensajeDatos.textContent = "";

  // Si los datos no cargaron (por ejemplo, el servidor estaba apagado), no hay nada que guardar
  if (usuarioActual === null) {
    await mostrarAlerta("error", "No pudimos guardar", "Recarga la página e inténtalo de nuevo.");
    return;
  }

  // 1. Leer lo que escribió la persona (el documento y la fecha de nacimiento no se leen)
  const datos = {
    name: document.querySelector("#name").value.trim(),
    email: document.querySelector("#email").value.trim().toLowerCase(),
    phone: document.querySelector("#phone").value.trim(),
  };

  // 2. Validar los datos (las reglas están en validators.js)
  const resultado = validarPerfil(datos);
  if (!resultado.ok) {
    mensajeDatos.textContent = resultado.mensaje;
    return;
  }

  // 3. Si no cambió nada, no hace falta guardar
  if (
    datos.name === usuarioActual.name &&
    datos.email === usuarioActual.email &&
    datos.phone === usuarioActual.phone
  ) {
    await mostrarAlerta("info", "Sin cambios", "No modificaste ningún dato.");
    return;
  }

  // 4. Guardar
  botonDatos.disabled = true; // evita guardar dos veces si dan doble clic
  try {
    // Solo si cambió el correo, revisar que no lo tenga otra persona
    if (datos.email !== usuarioActual.email) {
      const usuarioConCorreo = await getUserByEmail(datos.email);
      if (usuarioConCorreo) {
        await mostrarAlerta("error", "Correo ya registrado", "Ya existe una cuenta con ese correo electrónico.");
        return;
      }
    }

    usuarioActual = await updateUser(usuarioActual.id, datos);
    updateSessionName(usuarioActual.name); // para que el menú y las demás páginas muestren el nombre nuevo
    mostrarPerfil(usuarioActual);

    await mostrarAlerta("success", "Datos actualizados", "Tus datos personales se guardaron correctamente.");
  } catch (error) {
    await mostrarAlerta("error", "Algo salió mal", error.message);
  } finally {
    botonDatos.disabled = false;
  }
});

// Por ahora este formulario no guarda nada.
// BANK-39 completa el cambio de contraseña.
document.querySelector("#password-form").addEventListener("submit", (event) => {
  event.preventDefault();
});
