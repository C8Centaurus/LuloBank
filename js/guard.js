// Este archivo se agrega a cada página que solo puede ver alguien con sesión.
import { logout, requireAuth } from "./auth.js";
import { pedirConfirmacion } from "./ui.js";

// 1. Si no hay sesión, requireAuth manda al login
const sesion = requireAuth();

if (sesion !== null) {
  // 2. Poner el nombre del usuario en los elementos con data-user-name
  document.querySelectorAll("[data-user-name]").forEach((elemento) => {
    elemento.textContent = sesion.name;
  });

  // 3. Botones de "Cerrar sesión": piden confirmación antes de salir
  document.querySelectorAll("#logout-btn, [data-logout]").forEach((boton) => {
    boton.addEventListener("click", async (event) => {
      event.preventDefault();
      const confirmado = await pedirConfirmacion(
        "¿Cerrar sesión?",
        "Tendrás que iniciar sesión de nuevo para ver tus cuentas.",
        "Sí, cerrar sesión",
      );
      if (confirmado) {
        logout();
      }
    });
  });
}
