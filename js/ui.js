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
