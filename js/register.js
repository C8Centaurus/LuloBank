import { createUser, getUserByDocument, getUserByEmail } from "./api.js";
import { mostrarAlerta } from "./ui.js";
import { validarEdad, validarRegistro } from "./validators.js";

const form = document.querySelector("#register-form");
const mensaje = document.querySelector("#register-message");
const boton = form.querySelector("button[type='submit']");

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // evita que la página se recargue
  mensaje.textContent = "";

  // 1. Leer lo que escribió la persona
  const datos = {
    name: document.querySelector("#name").value.trim(),
    document: document.querySelector("#document").value.trim(),
    birthDate: document.querySelector("#birthDate").value,
    email: document.querySelector("#email").value.trim().toLowerCase(),
    phone: document.querySelector("#phone").value.trim(),
    password: document.querySelector("#password").value,
    confirmPassword: document.querySelector("#confirmPassword").value,
    terms: document.querySelector("#terms").checked,
  };

  // 2. Validar los datos (las reglas están en validators.js)
  const resultado = validarRegistro(datos);
  if (!resultado.ok) {
    mensaje.textContent = resultado.mensaje;
    return;
  }

  // 3. Validar que sea mayor de edad
  const edad = validarEdad(datos.birthDate);
  if (!edad.ok) {
    await mostrarAlerta("warning", "No pudimos crear tu cuenta", edad.mensaje);
    return;
  }

  // 4. Revisar que no exista y crear el usuario
  boton.disabled = true; // evita crear dos usuarios si dan doble clic
  try {
    const usuarioConCorreo = await getUserByEmail(datos.email);
    if (usuarioConCorreo) {
      await mostrarAlerta("error", "Correo ya registrado", "Ya existe una cuenta con ese correo electrónico.");
      return;
    }

    const usuarioConDocumento = await getUserByDocument(datos.document);
    if (usuarioConDocumento) {
      await mostrarAlerta("error", "Documento ya registrado", "Ya existe una cuenta con ese número de documento.");
      return;
    }

    await createUser({
      name: datos.name,
      document: datos.document,
      birthDate: datos.birthDate,
      email: datos.email,
      phone: datos.phone,
      password: datos.password,
      role: "client",
      createdAt: new Date().toISOString(),
    });

    await mostrarAlerta(
      "success",
      "¡Cuenta creada!",
      "Ya puedes iniciar sesión con tu correo y tu contraseña.",
      "Ir a iniciar sesión",
    );
    window.location.href = "../index.html";
  } catch (error) {
    await mostrarAlerta("error", "Algo salió mal", error.message);
  } finally {
    boton.disabled = false;
  }
});
