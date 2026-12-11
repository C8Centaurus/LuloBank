import { getAccountsByUser, getAccountByNumber, createAccount, updateAccount } from "./api.js";

const session = JSON.parse(localStorage.getItem("session")); // confirma con Yesica la clave
if (!session) location.href = "login.html";

async function generateUniqueNumber() {
  let number;
  do {
    number = "400" + Math.floor(1000000 + Math.random() * 9000000);
  } while (await getAccountByNumber(number));
  return number;
}

export async function openAccount(type) {
  const { isConfirmed } = await Swal.fire({
    title: "¿Abrir cuenta?",
    text: `Tipo: ${type === "savings" ? "Ahorros" : "Corriente"}`,
    icon: "question",
    showCancelButton: true,
  });
  if (!isConfirmed) return;
  try {
    await createAccount({
      userId: session.id,
      number: await generateUniqueNumber(),
      type,
      balance: 0,
      status: "active",
      createdAt: new Date().toISOString(),
    });
    await Swal.fire("Listo", "Cuenta creada", "success");
    renderAccounts();
  } catch (e) {
    Swal.fire("Error", e.message, "error");
  }
}

export async function toggleBlock(account) {
  const blocking = account.status === "active";
  const { isConfirmed } = await Swal.fire({
    title: blocking ? "¿Bloquear cuenta?" : "¿Desbloquear cuenta?",
    icon: "warning",
    showCancelButton: true,
  });
  if (!isConfirmed) return;
  try {
    await updateAccount(account.id, { status: blocking ? "blocked" : "active" });
    renderAccounts();
  } catch (e) {
    Swal.fire("Error", e.message, "error");
  }
}

async function renderAccounts() {
  const list = document.querySelector("#accounts-list");
  try {
    const accounts = await getAccountsByUser(session.id);
    list.innerHTML = accounts.map((a) => `
      <article class="rounded-lg border p-4">
        <p>${a.type === "savings" ? "Ahorros" : "Corriente"} · ****${a.number.slice(-4)}</p>
        <p class="text-xl font-bold">${a.balance.toLocaleString("es-CO", { style: "currency", currency: "COP" })}</p>
        <p>${a.status === "active" ? "Activa" : "Bloqueada"}</p>
        <a href="account-detail.html?id=${a.id}">Ver detalle</a>
        <button data-id="${a.id}" class="toggle">${a.status === "active" ? "Bloquear" : "Desbloquear"}</button>
      </article>`).join("");
    list.querySelectorAll(".toggle").forEach((btn, i) =>
      btn.addEventListener("click", () => toggleBlock(accounts[i])));
  } catch (e) {
    Swal.fire("Error", e.message, "error");
  }
}

document.querySelector("#open-savings")?.addEventListener("click", () => openAccount("savings"));
document.querySelector("#open-checking")?.addEventListener("click", () => openAccount("checking"));
renderAccounts();