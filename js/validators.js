// Cada función devuelve un objeto: { ok: true o false, mensaje: "texto del error" }

const MAYORIA_DE_EDAD = 18;

// Devuelve la fecha de hoy en formato AAAA-MM-DD (el mismo del input de fecha)
function fechaDeHoy() {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, "0");
  const dia = String(hoy.getDate()).padStart(2, "0");
  return hoy.getFullYear() + "-" + mes + "-" + dia;
}

// Calcula la edad teniendo en cuenta el día y el mes.
// El parámetro "hoy" es opcional: sirve para probar con otras fechas.
export function calcularEdad(fechaNacimiento, hoy = new Date()) {
  const partes = fechaNacimiento.split("-"); // ["2000", "05", "14"]
  const anio = Number(partes[0]);
  const mes = Number(partes[1]);
  const dia = Number(partes[2]);

  let edad = hoy.getFullYear() - anio;

  // Si todavía no ha llegado su cumpleaños este año, aún no cumple esa edad
  const mesActual = hoy.getMonth() + 1;
  const aunNoCumple = mesActual < mes || (mesActual === mes && hoy.getDate() < dia);
  if (aunNoCumple) {
    edad = edad - 1;
  }

  return edad;
}

// Revisa los datos del formulario de registro (menos la mayoría de edad)
export function validarRegistro(datos) {
  if (
    datos.name === "" ||
    datos.document === "" ||
    datos.birthDate === "" ||
    datos.email === "" ||
    datos.phone === "" ||
    datos.password === "" ||
    datos.confirmPassword === ""
  ) {
    return { ok: false, mensaje: "Todos los campos son obligatorios." };
  }

  if (datos.name.length < 3) {
    return { ok: false, mensaje: "Escribe tu nombre completo." };
  }

  // Solo números y entre 6 y 10 dígitos
  if (!/^[0-9]{6,10}$/.test(datos.document)) {
    return { ok: false, mensaje: "El documento debe tener entre 6 y 10 números." };
  }

  // Algo, una @, algo, un punto y algo (sin espacios)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.email)) {
    return { ok: false, mensaje: "Escribe un correo electrónico válido." };
  }

  // 10 números y empieza por 3
  if (!/^3[0-9]{9}$/.test(datos.phone)) {
    return { ok: false, mensaje: "El celular debe tener 10 números y empezar por 3." };
  }

  // Las fechas AAAA-MM-DD se pueden comparar como texto
  if (datos.birthDate > fechaDeHoy()) {
    return { ok: false, mensaje: "La fecha de nacimiento no puede ser futura." };
  }
  if (datos.birthDate < "1900-01-01") {
    return { ok: false, mensaje: "Escribe una fecha de nacimiento válida." };
  }

  if (
    datos.password.length < 8 ||
    !/[A-Za-z]/.test(datos.password) ||
    !/[0-9]/.test(datos.password)
  ) {
    return { ok: false, mensaje: "La contraseña debe tener mínimo 8 caracteres, con letras y números." };
  }

  if (datos.password !== datos.confirmPassword) {
    return { ok: false, mensaje: "Las contraseñas no coinciden." };
  }

  if (!datos.terms) {
    return { ok: false, mensaje: "Debes aceptar los términos y condiciones." };
  }

  return { ok: true, mensaje: "" };
}

// Revisa que la persona sea mayor de edad
export function validarEdad(fechaNacimiento) {
  if (calcularEdad(fechaNacimiento) < MAYORIA_DE_EDAD) {
    return {
      ok: false,
      mensaje: "Para crear una cuenta debes ser mayor de 18 años. Acércate a la oficina más cercana para recibir asesoría.",
    };
  }
  return { ok: true, mensaje: "" };
}

// Revisa el formulario de inicio de sesión
export function validarLogin(correo, contrasena) {
  if (correo === "" || contrasena === "") {
    return { ok: false, mensaje: "Escribe tu correo y tu contraseña." };
  }
  return { ok: true, mensaje: "" };
}

// Revisa el formulario de datos personales.
// El documento y la fecha de nacimiento no se editan, por eso no se revisan aquí.
export function validarPerfil(datos) {
  if (datos.name === "" || datos.email === "" || datos.phone === "") {
    return { ok: false, mensaje: "Todos los campos son obligatorios." };
  }

  if (datos.name.length < 3) {
    return { ok: false, mensaje: "Escribe tu nombre completo." };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.email)) {
    return { ok: false, mensaje: "Escribe un correo electrónico válido." };
  }

  if (!/^3[0-9]{9}$/.test(datos.phone)) {
    return { ok: false, mensaje: "El celular debe tener 10 números y empezar por 3." };
  }

  return { ok: true, mensaje: "" };
}

// Revisa el formulario de cambio de contraseña.
// Que la contraseña actual sea la correcta se revisa en profile.js, preguntándole al servidor.
export function validarCambioContrasena(datos) {
  if (datos.currentPassword === "" || datos.newPassword === "" || datos.confirmNewPassword === "") {
    return { ok: false, mensaje: "Todos los campos son obligatorios." };
  }

  if (
    datos.newPassword.length < 8 ||
    !/[A-Za-z]/.test(datos.newPassword) ||
    !/[0-9]/.test(datos.newPassword)
  ) {
    return { ok: false, mensaje: "La nueva contraseña debe tener mínimo 8 caracteres, con letras y números." };
  }

  if (datos.newPassword !== datos.confirmNewPassword) {
    return { ok: false, mensaje: "Las contraseñas nuevas no coinciden." };
  }

  if (datos.newPassword === datos.currentPassword) {
    return { ok: false, mensaje: "La nueva contraseña debe ser diferente a la actual." };
  }

  return { ok: true, mensaje: "" };
}
