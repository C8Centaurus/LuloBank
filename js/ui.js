// Muestra una alerta de SweetAlert2 con los colores del proyecto
export function mostrarAlerta(icono, titulo, texto, textoBoton = "Entendido") {
  return Swal.fire({
    icon: icono,
    title: titulo,
    text: texto,
    confirmButtonText: textoBoton,
    background: "#303952",
    color: "#FFFFFF",
    confirmButtonColor: "#E8FF00",
  });
}

// Pregunta "¿Seguro?" y devuelve true si la persona confirma, o false si cancela
export async function pedirConfirmacion(titulo, texto, textoBoton) {
  const resultado = await Swal.fire({
    icon: "question",
    title: titulo,
    text: texto,
    showCancelButton: true,
    confirmButtonText: textoBoton,
    cancelButtonText: "Cancelar",
    background: "#303952",
    color: "#FFFFFF",
    confirmButtonColor: "#E8FF00",
  });
  return resultado.isConfirmed;
}
