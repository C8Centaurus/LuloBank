import { getUserByEmail } from "./api.js";
import { HOME_URL, redirectIfLogged, saveSession } from "./auth.js";
import { mostrarAlerta } from "./ui.js";
import { validarLogin } from "./validators.js";

// Si ya hay sesión, va directo a la página de inicio
redirectIfLogged();

const form = document.querySelector("#login-form");
const mensaje = document.querySelector("#login-message");
const boton = form.querySelector("button[type='submit']");

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // evita que la página se recargue
  mensaje.textContent = "";

  // 1. Leer lo que escribió la persona
  const correo = document.querySelector("#email").value.trim().toLowerCase();
  const contrasena = document.querySelector("#password").value;

  // 2. Validar que no estén vacíos (las reglas están en validators.js)
  const resultado = validarLogin(correo, contrasena);
  if (!resultado.ok) {
    mensaje.textContent = resultado.mensaje;
    return;
  }

  // 3. Buscar el usuario en la API y comparar la contraseña
  boton.disabled = true;
  try {
    const usuario = await getUserByEmail(correo);

    if (usuario === null || usuario.password !== contrasena) {
      await mostrarAlerta("error", "No pudimos iniciar sesión", "El correo o la contraseña no son correctos.");
      return;
    }

    // 4. Guardar la sesión e ir a la página de inicio
    saveSession(usuario);
    window.location.href = HOME_URL;
  } catch (error) {
    await mostrarAlerta("error", "Algo salió mal", error.message);
  } finally {
    boton.disabled = false;
  }
});
