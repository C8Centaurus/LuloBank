import {
  getAccountsByUser,
  getAccountById,
  getAccountByNumber,
  updateAccount,
  createTransaction,
} from "./api.js";

// --- 1. SESIÓN (Temporal mientras yesi termina auth.js) ---
function getActiveUser() {
  const stored =
    localStorage.getItem("user") || sessionStorage.getItem("user");
  if (stored) {
    return JSON.parse(stored);
  }
  // Usuario de prueba del db.json (Laura Gómez, id: 1) mientras espero el auth.js
  return { id: 1, name: "Laura Gómez" };
}

// --- 2. UTILIDADES DE FORMATO Y ALERTAS ---
function formatCOP(value) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(value));
}

function showError(message) {
  Swal.fire({
    icon: "error",
    title: "Operación no permitida",
    text: message,
    confirmButtonColor: "#E8FF00",
    background: "#202538",
    color: "#FFFFFF",
  });
}

async function confirmDeposit(account, amount, description) {
  const result = await Swal.fire({
    title: "Confirmar depósito",
    html: `
      <p class="text-[#A0AEC0] text-sm">Cuenta destino: <strong class="text-white">${account.number}</strong></p>
      <p class="text-[#A0AEC0] text-sm mt-1">Concepto: <span class="text-white">${description}</span></p>
      <p class="text-[#E8FF00] text-2xl font-bold mt-3">${formatCOP(amount)}</p>
    `,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Confirmar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#E8FF00",
    cancelButtonColor: "#303952",
    background: "#202538",
    color: "#FFFFFF",
    customClass: {
      confirmButton: "!text-[#141824] font-semibold",
      cancelButton: "!text-[#E2E8F0]",
    },
  });
  return result.isConfirmed;
}

// --- 3. CARGAR CUENTAS DEL USUARIO EN LOS SELECTS ---
async function loadUserAccounts() {
  const user = getActiveUser();
  const accounts = await getAccountsByUser(user.id);

  const selects = document.querySelectorAll(".account-select");
  selects.forEach((select) => {
    select.innerHTML = `<option value="" class="bg-[#202538]">Selecciona una cuenta...</option>`;
    accounts.forEach((acc) => {
      const labelType = acc.type === "savings" ? "Ahorros" : "Corriente";
      const statusTag = acc.status !== "active" ? " [BLOQUEADA]" : "";
      const option = document.createElement("option");
      option.value = acc.id;
      option.className = "bg-[#202538]";
      option.textContent = `${labelType} • ${acc.number} (${formatCOP(acc.balance)})${statusTag}`;
      select.appendChild(option);
    });
  });
}

// --- 4. PINTAR COMPROBANTE Y MOVIMIENTO RECIENTE EN PANTALLA ---
function renderDepositResult({ account, amount, description, balanceAfter, date }) {
  const receiptWrapper = document.getElementById("receipt-wrapper");
  const receiptContainer = document.getElementById("receipt-container");

  if (receiptWrapper && receiptContainer) {
    receiptWrapper.classList.remove("hidden");
    receiptContainer.innerHTML = `
      <div class="space-y-2 text-[14px] animate__animated animate__fadeIn">
        <div class="flex justify-between">
          <span class="text-[#A0AEC0]">Tipo:</span>
          <span class="font-semibold text-[#E8FF00]">Depósito</span>
        </div>
        <div class="flex justify-between">
          <span class="text-[#A0AEC0]">Cuenta destino:</span>
          <span class="font-medium">${account.number}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-[#A0AEC0]">Monto:</span>
          <span class="font-bold text-white">${formatCOP(amount)}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-[#A0AEC0]">Nuevo saldo:</span>
          <span class="font-semibold text-[#22C55E]">${formatCOP(balanceAfter)}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-[#A0AEC0]">Fecha:</span>
          <span>${new Date(date).toLocaleString("es-CO")}</span>
        </div>
      </div>
    `;
  }

  const recentList = document.getElementById("recent-operations-list");
  if (recentList) {
    if (recentList.querySelector("p")) {
      recentList.innerHTML = "";
    }
    const item = document.createElement("div");
    item.className =
      "flex items-center justify-between py-3 first:pt-0 last:pb-0 animate__animated animate__fadeInDown";
    item.innerHTML = `
      <div class="flex items-center gap-4">
        <div class="lulo-badge lulo-badge--lavender">
          <i data-lucide="arrow-down" class="w-5 h-5"></i>
        </div>
        <div>
          <p class="text-[16px] font-semibold">Depósito</p>
          <p class="text-[14px] text-[#A0AEC0]">${description} • Cuenta ${account.number}</p>
        </div>
      </div>
      <div class="text-right">
        <p class="text-[16px] font-semibold text-[#E8FF00]">+ ${formatCOP(amount)}</p>
        <p class="text-[14px] text-[#A0AEC0]">${new Date(date).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}</p>
      </div>
    `;
    recentList.prepend(item);
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// --- 5. MANEJADOR DEL FORMULARIO DE DEPÓSITO (BANK-25) ---
const depositForm = document.getElementById("form-deposit");

depositForm?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const accountId = document.getElementById("deposit-account").value;
  const rawAmount = document.getElementById("deposit-amount").value.trim();
  const rawDescription = document.getElementById("deposit-description").value.trim();

  // Validaciones de rúbrica
  if (!accountId) {
    showError("Debes seleccionar una cuenta destino.");
    return;
  }

  const amount = Number(rawAmount);
  if (!rawAmount || !Number.isFinite(amount) || amount <= 0) {
    showError("Ingresa un monto válido mayor a $0.");
    return;
  }

  const description = rawDescription || "Depósito a cuenta";

  try {
    // Consultar el estado actual de la cuenta en el servidor
    const account = await getAccountById(accountId);

    if (account.status !== "active") {
      showError("Esta cuenta se encuentra bloqueada y no permite depósitos.");
      return;
    }

    // Confirmación con SweetAlert2 antes de ejecutar
    const confirmed = await confirmDeposit(account, amount, description);
    if (!confirmed) return;

    const newBalance = Number(account.balance) + amount;
    const now = new Date().toISOString();

    // 1. Actualizar saldo en JSON Server
    await updateAccount(account.id, { balance: newBalance });

    // 2. Registrar movimiento en transactions
    await createTransaction({
      accountId: account.id,
      type: "deposit",
      amount,
      description,
      targetAccount: null,
      balanceAfter: newBalance,
      date: now,
    });

    // 3. Actualizar interfaz sin recargar
    await loadUserAccounts();
    renderDepositResult({
      account,
      amount,
      description,
      balanceAfter: newBalance,
      date: now,
    });
    depositForm.reset();
  } catch (error) {
    showError(error.message || "Ocurrió un error al procesar el depósito.");
  }
});

// ------------------------------------------------------- 6. NAVEGACIÓN DE PESTAÑAS Y MENÚ MÓVIL ---
function setupNavigation() {
  const tabButtons = document.querySelectorAll("[data-op-tab]");
  const triggerButtons = document.querySelectorAll("[data-op-trigger]");
  const opPanels = document.querySelectorAll("[data-op-panel]");

  function switchTab(targetTab) {
    tabButtons.forEach((btn) => {
      const isActive = btn.dataset.opTab === targetTab;
      btn.classList.toggle("bg-[#E8FF00]", isActive);
      btn.classList.toggle("text-[#141824]", isActive);
      btn.classList.toggle("text-[#A0AEC0]", !isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
    opPanels.forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.opPanel !== targetTab);
    });
  }

  tabButtons.forEach((btn) =>
    btn.addEventListener("click", () => switchTab(btn.dataset.opTab))
  );
  triggerButtons.forEach((btn) =>
    btn.addEventListener("click", () => switchTab(btn.dataset.opTrigger))
  );

  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const sidebarNav = document.getElementById("sidebar-nav");
  mobileMenuBtn?.addEventListener("click", () => {
    sidebarNav?.classList.toggle("hidden");
    sidebarNav?.classList.toggle("flex");
  });
}

// --- INICIALIZACIÓN ---
document.addEventListener("DOMContentLoaded", async () => {
  if (window.lucide) window.lucide.createIcons();
  setupNavigation();
  try {
    await loadUserAccounts();
  } catch (error) {
    showError("No se pudieron cargar tus cuentas. Verifica que JSON Server esté encendido.");
  }
});
// ------------------------------------------------------------------------------------------ Implementacion de Retiros ---
async function confirmWithdrawal(account, amount, description) {
  const result = await Swal.fire({
    title: "Confirmar retiro",
    html: `
      <p style="color: #E2E8F0;" class="text-sm">Cuenta origen: <strong style="color: #FFFFFF;">${account.number}</strong></p>
      <p style="color: #E2E8F0;" class="text-sm mt-1">Concepto: <span style="color: #FFFFFF;">${description}</span></p>
      <p style="color: #E8FF00;" class="text-2xl font-bold mt-3">${formatCOP(amount)}</p>
    `,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Confirmar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#E8FF00",
    cancelButtonColor: "#303952",
    background: "#202538",
    color: "#FFFFFF",
    customClass: {
      confirmButton: "!text-[#141824] font-semibold",
      cancelButton: "!text-[#E2E8F0]",
    },
  });
  return result.isConfirmed;
}

function renderWithdrawalResult({ account, amount, description, balanceAfter, date }) {
  const receiptWrapper = document.getElementById("receipt-wrapper");
  const receiptContainer = document.getElementById("receipt-container");

  if (receiptWrapper && receiptContainer) {
    receiptWrapper.classList.remove("hidden");
    receiptContainer.innerHTML = `
      <div class="space-y-2 text-[14px] animate__animated animate__fadeIn">
        <div class="flex justify-between">
          <span style="color: #CBD5E1;">Tipo:</span>
          <span class="font-semibold text-[#E8FF00]">Retiro</span>
        </div>
        <div class="flex justify-between">
          <span style="color: #CBD5E1;">Cuenta origen:</span>
          <span class="font-medium">${account.number}</span>
        </div>
        <div class="flex justify-between">
          <span style="color: #CBD5E1;">Monto:</span>
          <span class="font-bold text-white">${formatCOP(amount)}</span>
        </div>
        <div class="flex justify-between">
          <span style="color: #CBD5E1;">Nuevo saldo:</span>
          <span class="font-semibold text-[#E8FF00]">${formatCOP(balanceAfter)}</span>
        </div>
        <div class="flex justify-between">
          <span style="color: #CBD5E1;">Fecha:</span>
          <span>${new Date(date).toLocaleString("es-CO")}</span>
        </div>
      </div>
    `;
  }

  const recentList = document.getElementById("recent-operations-list");
  if (recentList) {
    if (recentList.querySelector("p")) {
      recentList.innerHTML = "";
    }
    const item = document.createElement("div");
    item.className =
      "flex items-center justify-between py-3 first:pt-0 last:pb-0 animate__animated animate__fadeInDown";
    item.innerHTML = `
      <div class="flex items-center gap-4">
        <div class="lulo-badge lulo-badge--lavender">
          <i data-lucide="arrow-up" class="w-5 h-5"></i>
        </div>
        <div>
          <p class="text-[16px] font-semibold">Retiro</p>
          <p class="text-[14px]" style="color: #CBD5E1;">${description} • Cuenta ${account.number}</p>
        </div>
      </div>
      <div class="text-right">
        <p class="text-[16px] font-semibold text-white">- ${formatCOP(amount)}</p>
        <p class="text-[14px]" style="color: #CBD5E1;">${new Date(date).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}</p>
      </div>
    `;
    recentList.prepend(item);
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

const withdrawForm = document.getElementById("form-withdraw");

withdrawForm?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const accountId = document.getElementById("withdraw-account").value;
  const rawAmount = document.getElementById("withdraw-amount").value.trim();
  const rawDescription = document.getElementById("withdraw-description").value.trim();

  if (!accountId) {
    showError("Debes seleccionar una cuenta origen.");
    return;
  }

  const amount = Number(rawAmount);
  if (!rawAmount || !Number.isFinite(amount) || amount <= 0) {
    showError("Ingresa un monto válido mayor a $0.");
    return;
  }

  const description = rawDescription || "Retiro de cuenta";

  try {
    const account = await getAccountById(accountId);

    if (account.status !== "active") {
      showError("Esta cuenta se encuentra bloqueada y no permite retiros.");
      return;
    }

    const currentBalance = Number(account.balance);
    if (amount > currentBalance) {
      showError(`Saldo insuficiente. Tu saldo disponible es ${formatCOP(currentBalance)}.`);
      return;
    }

    const confirmed = await confirmWithdrawal(account, amount, description);
    if (!confirmed) return;

    const newBalance = currentBalance - amount;
    const now = new Date().toISOString();

    await updateAccount(account.id, { balance: newBalance });

    await createTransaction({
      accountId: account.id,
      type: "withdrawal",
      amount,
      description,
      targetAccount: null,
      balanceAfter: newBalance,
      date: now,
    });

    await loadUserAccounts();
    renderWithdrawalResult({
      account,
      amount,
      description,
      balanceAfter: newBalance,
      date: now,
    });
    withdrawForm.reset();
  } catch (error) {
    showError(error.message || "Ocurrió un error al procesar el retiro.");
  }
});

// -------------------------------------------------------------------------------------- Implementacion de transferencias ---

async function confirmOwnTransfer(originAccount, targetAccount, amount, description) {
  const result = await Swal.fire({
    title: "Confirmar transferencia",
    html: `
      <p style="color: #E2E8F0;" class="text-sm">Desde: <strong style="color: #FFFFFF;">${originAccount.number}</strong></p>
      <p style="color: #E2E8F0;" class="text-sm mt-1">Hacia: <strong style="color: #FFFFFF;">${targetAccount.number}</strong></p>
      <p style="color: #E2E8F0;" class="text-sm mt-1">Concepto: <span style="color: #FFFFFF;">${description}</span></p>
      <p style="color: #E8FF00;" class="text-2xl font-bold mt-3">${formatCOP(amount)}</p>
    `,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Confirmar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#E8FF00",
    cancelButtonColor: "#303952",
    background: "#202538",
    color: "#FFFFFF",
    customClass: {
      confirmButton: "!text-[#141824] font-semibold",
      cancelButton: "!text-[#E2E8F0]",
    },
  });
  return result.isConfirmed;
}

function renderOwnTransferResult({ originAccount, targetAccount, amount, description, balanceAfter, date }) {
  const receiptWrapper = document.getElementById("receipt-wrapper");
  const receiptContainer = document.getElementById("receipt-container");

  if (receiptWrapper && receiptContainer) {
    receiptWrapper.classList.remove("hidden");
    receiptContainer.innerHTML = `
      <div class="space-y-2 text-[14px] animate__animated animate__fadeIn">
        <div class="flex justify-between">
          <span style="color: #CBD5E1;">Tipo:</span>
          <span class="font-semibold text-[#E8FF00]">Transferencia entre cuentas</span>
        </div>
        <div class="flex justify-between">
          <span style="color: #CBD5E1;">Cuenta origen:</span>
          <span class="font-medium">${originAccount.number}</span>
        </div>
        <div class="flex justify-between">
          <span style="color: #CBD5E1;">Cuenta destino:</span>
          <span class="font-medium">${targetAccount.number}</span>
        </div>
        <div class="flex justify-between">
          <span style="color: #CBD5E1;">Monto:</span>
          <span class="font-bold text-white">${formatCOP(amount)}</span>
        </div>
        <div class="flex justify-between">
          <span style="color: #CBD5E1;">Nuevo saldo origen:</span>
          <span class="font-semibold text-[#E8FF00]">${formatCOP(balanceAfter)}</span>
        </div>
        <div class="flex justify-between">
          <span style="color: #CBD5E1;">Fecha:</span>
          <span>${new Date(date).toLocaleString("es-CO")}</span>
        </div>
      </div>
    `;
  }

  const recentList = document.getElementById("recent-operations-list");
  if (recentList) {
    if (recentList.querySelector("p")) {
      recentList.innerHTML = "";
    }
    const item = document.createElement("div");
    item.className =
      "flex items-center justify-between py-3 first:pt-0 last:pb-0 animate__animated animate__fadeInDown";
    item.innerHTML = `
      <div class="flex items-center gap-4">
        <div class="lulo-badge lulo-badge--lime">
          <i data-lucide="arrow-up-right" class="w-5 h-5"></i>
        </div>
        <div>
          <p class="text-[16px] font-semibold">Transferencia</p>
          <p class="text-[14px]" style="color: #CBD5E1;">${description} • A cuenta ${targetAccount.number}</p>
        </div>
      </div>
      <div class="text-right">
        <p class="text-[16px] font-semibold text-white">- ${formatCOP(amount)}</p>
        <p class="text-[14px]" style="color: #CBD5E1;">${new Date(date).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}</p>
      </div>
    `;
    recentList.prepend(item);
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

const ownTransferForm = document.getElementById("form-transfer-own");

ownTransferForm?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const originAccountId = document.getElementById("own-from-account").value;
  const targetAccountId = document.getElementById("own-to-account").value;
  const rawAmount = document.getElementById("own-amount").value.trim();
  const rawDescription = document.getElementById("own-description").value.trim();

  if (!originAccountId) {
    showError("Debes seleccionar una cuenta origen.");
    return;
  }

  if (!targetAccountId) {
    showError("Debes seleccionar una cuenta destino.");
    return;
  }

  if (originAccountId === targetAccountId) {
    showError("La cuenta destino debe ser diferente a la cuenta origen.");
    return;
  }

  const amount = Number(rawAmount);
  if (!rawAmount || !Number.isFinite(amount) || amount <= 0) {
    showError("Ingresa un monto válido mayor a $0.");
    return;
  }

  const description = rawDescription || "Transferencia entre mis cuentas";

  try {
    const [originAccount, targetAccount] = await Promise.all([
      getAccountById(originAccountId),
      getAccountById(targetAccountId),
    ]);

    if (String(originAccount.userId) !== String(targetAccount.userId)) {
      showError("Solo puedes realizar transferencias entre tus propias cuentas.");
      return;
    }

    if (originAccount.status !== "active") {
      showError("Tu cuenta origen está bloqueada y no permite transferencias.");
      return;
    }

    if (targetAccount.status !== "active") {
      showError("La cuenta destino está bloqueada y no puede recibir transferencias.");
      return;
    }

    const originBalance = Number(originAccount.balance);
    if (amount > originBalance) {
      showError(`Saldo insuficiente. Tu saldo disponible es ${formatCOP(originBalance)}.`);
      return;
    }

    const confirmed = await confirmOwnTransfer(originAccount, targetAccount, amount, description);
    if (!confirmed) return;

    const newOriginBalance = originBalance - amount;
    const newTargetBalance = Number(targetAccount.balance) + amount;
    const now = new Date().toISOString();

    await Promise.all([
      updateAccount(originAccount.id, { balance: newOriginBalance }),
      updateAccount(targetAccount.id, { balance: newTargetBalance }),
    ]);

    await Promise.all([
      createTransaction({
        accountId: originAccount.id,
        type: "transfer",
        amount,
        description,
        targetAccount: targetAccount.number,
        balanceAfter: newOriginBalance,
        date: now,
      }),
      createTransaction({
        accountId: targetAccount.id,
        type: "deposit",
        amount,
        description: `Transferencia desde ${originAccount.number}`,
        targetAccount: originAccount.number,
        balanceAfter: newTargetBalance,
        date: now,
      }),
    ]);

    await loadUserAccounts();
    renderOwnTransferResult({
      originAccount,
      targetAccount,
      amount,
      description,
      balanceAfter: newOriginBalance,
      date: now,
    });
    ownTransferForm.reset();
  } catch (error) {
    showError(error.message || "Ocurrió un error al procesar la transferencia.");
  }
});

// -------------------------------------------------------------------------------------- Implementacion de transferencias a terceros---

async function confirmThirdTransfer(originAccount, targetAccount, amount, description) {
  const result = await Swal.fire({
    title: "Confirmar transferencia a tercero",
    html: `
      <p style="color: #E2E8F0;" class="text-sm">Desde: <strong style="color: #FFFFFF;">${originAccount.number}</strong></p>
      <p style="color: #E2E8F0;" class="text-sm mt-1">Cuenta destino: <strong style="color: #FFFFFF;">${targetAccount.number}</strong></p>
      <p style="color: #E2E8F0;" class="text-sm mt-1">Concepto: <span style="color: #FFFFFF;">${description}</span></p>
      <p style="color: #E8FF00;" class="text-2xl font-bold mt-3">${formatCOP(amount)}</p>
    `,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Confirmar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#E8FF00",
    cancelButtonColor: "#303952",
    background: "#202538",
    color: "#FFFFFF",
    customClass: {
      confirmButton: "!text-[#141824] font-semibold",
      cancelButton: "!text-[#E2E8F0]",
    },
  });
  return result.isConfirmed;
}

function renderThirdTransferResult({ originAccount, targetAccount, amount, description, balanceAfter, date }) {
  const receiptWrapper = document.getElementById("receipt-wrapper");
  const receiptContainer = document.getElementById("receipt-container");

  if (receiptWrapper && receiptContainer) {
    receiptWrapper.classList.remove("hidden");
    receiptContainer.innerHTML = `
      <div class="space-y-2 text-[14px] animate__animated animate__fadeIn">
        <div class="flex justify-between">
          <span style="color: #CBD5E1;">Tipo:</span>
          <span class="font-semibold text-[#E8FF00]">Transferencia a tercero</span>
        </div>
        <div class="flex justify-between">
          <span style="color: #CBD5E1;">Cuenta origen:</span>
          <span class="font-medium">${originAccount.number}</span>
        </div>
        <div class="flex justify-between">
          <span style="color: #CBD5E1;">Cuenta destino:</span>
          <span class="font-medium">${targetAccount.number}</span>
        </div>
        <div class="flex justify-between">
          <span style="color: #CBD5E1;">Monto:</span>
          <span class="font-bold text-white">${formatCOP(amount)}</span>
        </div>
        <div class="flex justify-between">
          <span style="color: #CBD5E1;">Nuevo saldo origen:</span>
          <span class="font-semibold text-[#E8FF00]">${formatCOP(balanceAfter)}</span>
        </div>
        <div class="flex justify-between">
          <span style="color: #CBD5E1;">Fecha:</span>
          <span>${new Date(date).toLocaleString("es-CO")}</span>
        </div>
      </div>
    `;
  }

  const recentList = document.getElementById("recent-operations-list");
  if (recentList) {
    if (recentList.querySelector("p")) {
      recentList.innerHTML = "";
    }
    const item = document.createElement("div");
    item.className =
      "flex items-center justify-between py-3 first:pt-0 last:pb-0 animate__animated animate__fadeInDown";
    item.innerHTML = `
      <div class="flex items-center gap-4">
        <div class="lulo-badge lulo-badge--lime">
          <i data-lucide="send" class="w-5 h-5"></i>
        </div>
        <div>
          <p class="text-[16px] font-semibold">Transferencia a tercero</p>
          <p class="text-[14px]" style="color: #CBD5E1;">${description} • A cuenta ${targetAccount.number}</p>
        </div>
      </div>
      <div class="text-right">
        <p class="text-[16px] font-semibold text-white">- ${formatCOP(amount)}</p>
        <p class="text-[14px]" style="color: #CBD5E1;">${new Date(date).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}</p>
      </div>
    `;
    recentList.prepend(item);
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

const thirdTransferForm = document.getElementById("form-transfer-third");

thirdTransferForm?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const originAccountId = document.getElementById("third-from-account").value;
  const targetNumber = document.getElementById("third-target-number").value.trim();
  const rawAmount = document.getElementById("third-amount").value.trim();
  const rawDescription = document.getElementById("third-description").value.trim();

  if (!originAccountId) {
    showError("Debes seleccionar una cuenta origen.");
    return;
  }

  if (!targetNumber) {
    showError("Ingresa el número de cuenta destino.");
    return;
  }

  const amount = Number(rawAmount);
  if (!rawAmount || !Number.isFinite(amount) || amount <= 0) {
    showError("Ingresa un monto válido mayor a $0.");
    return;
  }

  const description = rawDescription || "Transferencia a tercero";

  try {
    const [originAccount, targetAccount] = await Promise.all([
      getAccountById(originAccountId),
      getAccountByNumber(targetNumber),
    ]);

    if (!targetAccount) {
      showError("La cuenta destino no existe en Lulo Bank.");
      return;
    }

    if (String(targetAccount.userId) === String(originAccount.userId)) {
      showError("Esa cuenta es tuya. Usa la opción 'Entre mis cuentas' para transferirte.");
      return;
    }

    if (originAccount.status !== "active") {
      showError("Tu cuenta origen está bloqueada y no permite transferencias.");
      return;
    }

    if (targetAccount.status !== "active") {
      showError("La cuenta destino está bloqueada y no puede recibir transferencias.");
      return;
    }

    const originBalance = Number(originAccount.balance);
    if (amount > originBalance) {
      showError(`Saldo insuficiente. Tu saldo disponible es ${formatCOP(originBalance)}.`);
      return;
    }

    const confirmed = await confirmThirdTransfer(originAccount, targetAccount, amount, description);
    if (!confirmed) return;

    const newOriginBalance = originBalance - amount;
    const newTargetBalance = Number(targetAccount.balance) + amount;
    const now = new Date().toISOString();

    await Promise.all([
      updateAccount(originAccount.id, { balance: newOriginBalance }),
      updateAccount(targetAccount.id, { balance: newTargetBalance }),
    ]);

    await Promise.all([
      createTransaction({
        accountId: originAccount.id,
        type: "transfer",
        amount,
        description,
        targetAccount: targetAccount.number,
        balanceAfter: newOriginBalance,
        date: now,
      }),
      createTransaction({
        accountId: targetAccount.id,
        type: "deposit",
        amount,
        description: `Transferencia recibida de ${originAccount.number}`,
        targetAccount: originAccount.number,
        balanceAfter: newTargetBalance,
        date: now,
      }),
    ]);

    await loadUserAccounts();
    renderThirdTransferResult({
      originAccount,
      targetAccount,
      amount,
      description,
      balanceAfter: newOriginBalance,
      date: now,
    });
    thirdTransferForm.reset();
  } catch (error) {
    showError(error.message || "Ocurrió un error al procesar la transferencia.");
  }
});
