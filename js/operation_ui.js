lucide.createIcons();


const menuBtn = document.getElementById("mobile-menu-btn");
const sidebarNav = document.getElementById("sidebar-nav");
menuBtn.addEventListener("click", () => {
  sidebarNav.classList.toggle("hidden");
  sidebarNav.classList.toggle("flex");
});

const form = document.getElementById("quick-transfer-form");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const cuenta = document.getElementById("cuenta");
  const valor = document.getElementById("valor");
  const fieldCuenta = document.getElementById("field-cuenta");
  const fieldValor = document.getElementById("field-valor");
  const errorCuenta = document.getElementById("error-cuenta");
  const errorValor = document.getElementById("error-valor");
  const successMsg = document.getElementById("transfer-success");

  let valid = true;
  successMsg.classList.add("hidden");

  if (!cuenta.value.trim()) {
    fieldCuenta.classList.add("lulo-field--error");
    errorCuenta.classList.remove("hidden");
    valid = false;
  } else {
    fieldCuenta.classList.remove("lulo-field--error");
    errorCuenta.classList.add("hidden");
  }

  if (!valor.value || Number(valor.value) <= 0) {
    fieldValor.classList.add("lulo-field--error");
    errorValor.classList.remove("hidden");
    valid = false;
  } else {
    fieldValor.classList.remove("lulo-field--error");
    errorValor.classList.add("hidden");
  }

  if (valid) {
    fieldCuenta.classList.add("lulo-field--success");
    fieldValor.classList.add("lulo-field--success");
    successMsg.classList.remove("hidden");
  }
});
