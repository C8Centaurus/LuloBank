import { getAccountsByUser, getAccountByNumber, createAccount, updateAccount } from "./api.js";

const session = JSON.parse(localStorage.getItem("session"));
if (!session) {
  location.href = "login.html";
}

function formatCOP(amount) {
  return Number(amount || 0).toLocaleString("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  });
}

async function generateUniqueNumber() {
  let number;
  do {
    number = "400" + Math.floor(1000000 + Math.random() * 9000000);
  } while (await getAccountByNumber(number));
  return number;
}

const luloModal = Swal.mixin({
  background: "#202538",
  color: "#FFFFFF",
  buttonsStyling: false,
  customClass: {
    popup: "rounded-2xl border border-white/10 p-6 shadow-2xl",
    title: "text-xl font-bold text-white",
    htmlContainer: "text-[#E2E8F0] mt-2",
    actions: "gap-3 mt-6",
    confirmButton:
      "px-5 py-2.5 rounded-xl bg-[#E8FF00] text-[#111521] font-semibold text-sm hover:brightness-95 transition cursor-pointer",
    cancelButton:
      "px-5 py-2.5 rounded-xl bg-white/10 text-white font-semibold text-sm hover:bg-white/15 transition cursor-pointer"
  }
});

export async function openAccount(type) {
  const { isConfirmed } = await luloModal.fire({
    title: "¿Abrir cuenta?",
    text: `Tipo: ${type === "savings" ? "Ahorros" : "Corriente"}`,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Abrir",
    cancelButtonText: "Cancelar"
  });
  if (!isConfirmed) return;

  try {
    await createAccount({
      userId: session.id,
      number: await generateUniqueNumber(),
      type,
      balance: 0,
      status: "active",
      createdAt: new Date().toISOString()
    });
    await luloModal.fire("Listo", "Cuenta creada", "success");
    renderAccounts();
  } catch (e) {
    luloModal.fire("Error", e.message, "error");
  }
}

async function openAccountDetail(account) {
  await luloModal.fire({
    title: account.type === "savings" ? "Cuenta de Ahorros" : "Cuenta Corriente",
    html: `
      <div class="text-left text-sm space-y-2 text-[#E2E8F0]">
        <div class="flex items-center justify-between py-1.5 border-b border-white/10">
          <span class="text-[#A0AEC0]">Número</span>
          <span class="font-medium text-white">${account.number}</span>
        </div>
        <div class="flex items-center justify-between py-1.5 border-b border-white/10">
          <span class="text-[#A0AEC0]">Saldo</span>
          <span class="font-bold text-[#E8FF00]">${formatCOP(account.balance)}</span>
        </div>
        <div class="flex items-center justify-between py-1.5 border-b border-white/10">
          <span class="text-[#A0AEC0]">Estado</span>
          <span class="font-medium ${account.status === "active" ? "text-emerald-300" : "text-red-300"}">
            ${account.status === "active" ? "Activa" : "Bloqueada"}
          </span>
        </div>
        ${account.createdAt ? `
          <div class="flex items-center justify-between py-1.5">
            <span class="text-[#A0AEC0]">Creada</span>
            <span class="font-medium text-white">${new Date(account.createdAt).toLocaleDateString("es-CO")}</span>
          </div>
        ` : ""}
      </div>
    `,
    confirmButtonText: "Cerrar"
  });
}

export async function toggleBlock(account) {
  const blocking = account.status === "active";
  const { isConfirmed } = await luloModal.fire({
    title: blocking ? "¿Bloquear cuenta?" : "¿Desbloquear cuenta?",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: blocking ? "Bloquear" : "Desbloquear",
    cancelButtonText: "Cancelar"
  });
  if (!isConfirmed) return;

  try {
    await updateAccount(account.id, { status: blocking ? "blocked" : "active" });
    renderAccounts();
  } catch (e) {
    luloModal.fire("Error", e.message, "error");
  }
}

async function renderAccounts() {
  const list = document.querySelector("#accounts-list");
  const totalEl = document.querySelector("#total-balance");
  if (!session || !list) return;

  try {
    const accounts = await getAccountsByUser(session.id);

    if (totalEl) {
      const total = accounts.reduce((acc, item) => acc + Number(item.balance || 0), 0);
      totalEl.textContent = formatCOP(total);
    }

    if (!accounts.length) {
      list.innerHTML = `<p class="text-[14px] text-[#A0AEC0]">Aún no tienes cuentas registradas.</p>`;
      return;
    }

    list.innerHTML = accounts.map((a) => `
      <article class="lulo-card p-5 flex flex-col justify-between gap-4">
        <div class="flex items-start justify-between gap-2">
          <div>
            <p class="text-sm text-[#A0AEC0]">${a.type === "savings" ? "Ahorros" : "Corriente"} · ••••${String(a.number).slice(-4)}</p>
            <p class="text-2xl font-bold mt-1">${formatCOP(a.balance)}</p>
          </div>
          <span class="text-xs px-2.5 py-1 rounded-full ${a.status === "active" ? "bg-emerald-500/15 text-emerald-300" : "bg-red-500/15 text-red-300"}">
            ${a.status === "active" ? "Activa" : "Bloqueada"}
          </span>
        </div>

        <div class="flex items-center justify-between gap-3 pt-2 border-t border-white/10 text-sm">
          <button type="button" data-id="${a.id}" class="view-detail text-[#E8FF00] hover:underline cursor-pointer">
  Ver detalle
</button>
          <button type="button" data-id="${a.id}" class="toggle btn-secondary px-3 py-1.5 text-xs cursor-pointer">
            ${a.status === "active" ? "Bloquear" : "Desbloquear"}
          </button>
        </div>
      </article>`).join("");

   list.querySelectorAll(".toggle").forEach((btn, i) => {
  btn.addEventListener("click", () => toggleBlock(accounts[i]));
});

list.querySelectorAll(".view-detail").forEach((btn, i) => {
  btn.addEventListener("click", () => openAccountDetail(accounts[i]));
});
  } catch (e) {
    Swal.fire("Error", e.message, "error");
  }
}

const menuBtn = document.querySelector("#menu-button");
const navEl = document.querySelector("#navigation");
menuBtn?.addEventListener("click", () => {
  const isHidden = navEl?.classList.toggle("hidden");
  menuBtn.setAttribute("aria-expanded", String(!isHidden));
});

document.querySelector("#logout")?.addEventListener("click", () => {
  localStorage.removeItem("session");
  location.href = "login.html";
});

document.querySelector("#open-savings")?.addEventListener("click", () => openAccount("savings"));
document.querySelector("#open-checking")?.addEventListener("click", () => openAccount("checking"));
renderAccounts();