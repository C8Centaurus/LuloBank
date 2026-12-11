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
  return Swal.fire({
    icon: "error",
    title: "Operación no permitida",
    text: message,
    confirmButtonText: "Entendido",
    confirmButtonColor: "#E8FF00",
    background: "#202538",
    color: "#FFFFFF",
    customClass: {
      confirmButton: "!text-[#141824] font-semibold",
    },
  });
}

function showSystemError(message) {
  return Swal.fire({
    icon: "warning",
    title: "Error de conexión o consistencia",
    text: message,
    confirmButtonText: "Entendido",
    confirmButtonColor: "#E8FF00",
    background: "#202538",
    color: "#FFFFFF",
    customClass: {
      confirmButton: "!text-[#141824] font-semibold",
    },
  });
}

function showToast(title, icon = "success") {
  Swal.fire({
    toast: true,
    position: "top-end",
    icon,
    title,
    showConfirmButton: false,
    timer: 2400,
    timerProgressBar: true,
    background: "#202538",
    color: "#FFFFFF",
  });
}

async function runWithSubmitLock(form, taskFn) {
  const submitBtn = form?.querySelector('button[type="submit"]');
  if (form?.dataset.submitting === "true") return;

  if (form) form.dataset.submitting = "true";
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.classList.add("opacity-60", "cursor-not-allowed");
  }

  try {
    await taskFn();
  } finally {
    if (form) form.dataset.submitting = "false";
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.classList.remove("opacity-60", "cursor-not-allowed");
    }
  }
}

// --- 3. CONFIRMACIÓN UNIFICADA ---
async function confirmOperation({
  title,
  originLabel,
  originNumber,
  targetLabel,
  targetNumber,
  description,
  amount,
}) {
  const originHtml = originNumber
    ? `<p style="color: #E2E8F0;" class="text-sm mt-1">${originLabel || "Cuenta origen"}: <strong style="color: #FFFFFF;">${originNumber}</strong></p>`
    : "";

  const targetHtml = targetNumber
    ? `<p style="color: #E2E8F0;" class="text-sm mt-1">${targetLabel || "Cuenta destino"}: <strong style="color: #FFFFFF;">${targetNumber}</strong></p>`
    : "";

  const result = await Swal.fire({
    title,
    html: `
      ${originHtml}
      ${targetHtml}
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

// --- 4. CARGAR CUENTAS DEL USUARIO EN LOS SELECTS ---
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

// --- 5. COMPROBANTE Y MOVIMIENTOS RECIENTES ---
function buildReceiptPlainText(receipt) {
  const lines = [
    "LULO BANK - COMPROBANTE DE OPERACIÓN",
    `Referencia: #${receipt.reference}`,
    `Tipo: ${receipt.typeLabel}`,
  ];
  if (receipt.originNumber) lines.push(`Cuenta origen: ${receipt.originNumber}`);
  if (receipt.targetNumber) lines.push(`Cuenta destino: ${receipt.targetNumber}`);
  lines.push(
    `Concepto: ${receipt.description}`,
    `Monto: ${formatCOP(receipt.amount)}`,
    `Nuevo saldo: ${formatCOP(receipt.balanceAfter)}`,
    `Fecha: ${new Date(receipt.date).toLocaleString("es-CO")}`
  );
  return lines.join("\n");
}

function renderReceiptCard(receipt) {
  const receiptWrapper = document.getElementById("receipt-wrapper");
  const receiptContainer = document.getElementById("receipt-container");
  if (!receiptWrapper || !receiptContainer) return;

  receiptWrapper.classList.remove("hidden");

  const originRow = receipt.originNumber
    ? `<div class="flex justify-between">
         <span style="color: #CBD5E1;">Cuenta origen:</span>
         <span class="font-medium text-white">${receipt.originNumber}</span>
       </div>`
    : "";

  const targetRow = receipt.targetNumber
    ? `<div class="flex justify-between">
         <span style="color: #CBD5E1;">Cuenta destino:</span>
         <span class="font-medium text-white">${receipt.targetNumber}</span>
       </div>`
    : "";

  receiptContainer.innerHTML = `
    <div class="space-y-2 text-[14px] animate__animated animate__fadeIn">
      <div class="flex justify-between pb-2 border-b border-white/10">
        <span style="color: #CBD5E1;">Estado:</span>
        <span class="font-semibold text-[#22C55E]">Exitosa • Ref #${receipt.reference}</span>
      </div>
      <div class="flex justify-between">
        <span style="color: #CBD5E1;">Tipo:</span>
        <span class="font-semibold text-[#E8FF00]">${receipt.typeLabel}</span>
      </div>
      ${originRow}
      ${targetRow}
      <div class="flex justify-between">
        <span style="color: #CBD5E1;">Concepto:</span>
        <span class="font-medium text-white">${receipt.description}</span>
      </div>
      <div class="flex justify-between">
        <span style="color: #CBD5E1;">Monto:</span>
        <span class="font-bold text-white">${formatCOP(receipt.amount)}</span>
      </div>
      <div class="flex justify-between">
        <span style="color: #CBD5E1;">Nuevo saldo:</span>
        <span class="font-semibold text-[#E8FF00]">${formatCOP(receipt.balanceAfter)}</span>
      </div>
      <div class="flex justify-between">
        <span style="color: #CBD5E1;">Fecha:</span>
        <span class="text-white">${new Date(receipt.date).toLocaleString("es-CO")}</span>
      </div>
      <div class="pt-2.5 border-t border-white/10 flex justify-end">
        <button type="button" id="btn-copy-receipt"
          class="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white transition cursor-pointer">
          <i data-lucide="copy" class="w-3.5 h-3.5 text-[#E8FF00]"></i>
          Copiar comprobante
        </button>
      </div>
    </div>
  `;

  document.getElementById("btn-copy-receipt")?.addEventListener("click", async () => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard no disponible");
      }
      await navigator.clipboard.writeText(buildReceiptPlainText(receipt));
      showToast("Comprobante copiado");
    } catch {
      showToast("No se pudo copiar en este navegador", "warning");
    }
  });

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function renderOperationResult(receipt) {
  renderReceiptCard(receipt);

  const recentList = document.getElementById("recent-operations-list");
  if (recentList) {
    if (recentList.querySelector("p")) {
      recentList.innerHTML = "";
    }

    const isPositive = receipt.sign === "+";
    const amountColor = isPositive ? "text-[#E8FF00]" : "text-white";
    const badgeClass = isPositive ? "lulo-badge--lavender" : "lulo-badge--lime";

    const item = document.createElement("button");
    item.type = "button";
    item.title = "Ver comprobante";
    item.className =
      "w-full text-left flex items-center justify-between py-3 px-2 -mx-2 rounded-xl hover:bg-white/5 transition cursor-pointer animate__animated animate__fadeInDown";
    item.innerHTML = `
      <div class="flex items-center gap-4">
        <div class="lulo-badge ${badgeClass}">
          <i data-lucide="${receipt.icon}" class="w-5 h-5"></i>
        </div>
        <div>
          <p class="text-[16px] font-semibold text-white">${receipt.typeLabel}</p>
          <p class="text-[14px]" style="color: #CBD5E1;">${receipt.description} • ${receipt.subtitleAccount}</p>
        </div>
      </div>
      <div class="text-right">
        <p class="text-[16px] font-semibold ${amountColor}">${receipt.sign} ${formatCOP(receipt.amount)}</p>
        <p class="text-[14px]" style="color: #CBD5E1;">${new Date(receipt.date).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}</p>
      </div>
    `;

    item.addEventListener("click", () => {
      renderReceiptCard(receipt);
      document
        .getElementById("receipt-wrapper")
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });

    recentList.prepend(item);
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// --- 6. DEPÓSITOS (BANK-25 + BANK-30) ---
const depositForm = document.getElementById("form-deposit");

depositForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  runWithSubmitLock(depositForm, async () => {
    const accountId = document.getElementById("deposit-account").value;
    const rawAmount = document.getElementById("deposit-amount").value.trim();
    const rawDescription = document.getElementById("deposit-description").value.trim();

    if (!accountId) {
      await showError("Debes seleccionar una cuenta destino.");
      return;
    }

    const amount = Number(rawAmount);
    if (!rawAmount || !Number.isFinite(amount) || amount <= 0) {
      await showError("Ingresa un monto válido mayor a $0.");
      return;
    }

    const description = rawDescription || "Depósito a cuenta";

    try {
      const account = await getAccountById(accountId);
      if (!account) {
        await showError("La cuenta seleccionada no existe.");
        return;
      }

      if (account.status !== "active") {
        await showError("Esta cuenta se encuentra bloqueada y no permite depósitos.");
        return;
      }

      const confirmed = await confirmOperation({
        title: "Confirmar depósito",
        targetLabel: "Cuenta destino",
        targetNumber: account.number,
        description,
        amount,
      });
      if (!confirmed) return;

      const newBalance = Number(account.balance) + amount;
      const now = new Date().toISOString();

      await updateAccount(account.id, { balance: newBalance });

      let createdTx = null;
      try {
        createdTx = await createTransaction({
          accountId: account.id,
          type: "deposit",
          amount,
          description,
          targetAccount: null,
          balanceAfter: newBalance,
          date: now,
        });
      } catch {
        await loadUserAccounts().catch(() => {});
        await showSystemError(
          "El saldo se actualizó, pero hubo un error al registrar el movimiento. Verifica el historial."
        );
        return;
      }

      await loadUserAccounts();
      renderOperationResult({
        reference: createdTx?.id || Date.now().toString(36).toUpperCase(),
        typeLabel: "Depósito",
        icon: "arrow-down",
        sign: "+",
        targetNumber: account.number,
        subtitleAccount: `Cuenta ${account.number}`,
        description,
        amount,
        balanceAfter: newBalance,
        date: now,
      });
      depositForm.reset();
    } catch (error) {
      await showSystemError(
        error?.message || "No se pudo completar el depósito por un problema de conexión."
      );
    }
  });
});

// --- 7. RETIROS (BANK-26 + BANK-30) ---
const withdrawForm = document.getElementById("form-withdraw");

withdrawForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  runWithSubmitLock(withdrawForm, async () => {
    const accountId = document.getElementById("withdraw-account").value;
    const rawAmount = document.getElementById("withdraw-amount").value.trim();
    const rawDescription = document.getElementById("withdraw-description").value.trim();

    if (!accountId) {
      await showError("Debes seleccionar una cuenta origen.");
      return;
    }

    const amount = Number(rawAmount);
    if (!rawAmount || !Number.isFinite(amount) || amount <= 0) {
      await showError("Ingresa un monto válido mayor a $0.");
      return;
    }

    const description = rawDescription || "Retiro de cuenta";

    try {
      const account = await getAccountById(accountId);
      if (!account) {
        await showError("La cuenta seleccionada no existe.");
        return;
      }

      if (account.status !== "active") {
        await showError("Esta cuenta se encuentra bloqueada y no permite retiros.");
        return;
      }

      const currentBalance = Number(account.balance);
      if (amount > currentBalance) {
        await showError(`Saldo insuficiente. Tu saldo disponible es ${formatCOP(currentBalance)}.`);
        return;
      }

      const confirmed = await confirmOperation({
        title: "Confirmar retiro",
        originLabel: "Cuenta origen",
        originNumber: account.number,
        description,
        amount,
      });
      if (!confirmed) return;

      const newBalance = currentBalance - amount;
      const now = new Date().toISOString();

      await updateAccount(account.id, { balance: newBalance });

      let createdTx = null;
      try {
        createdTx = await createTransaction({
          accountId: account.id,
          type: "withdrawal",
          amount,
          description,
          targetAccount: null,
          balanceAfter: newBalance,
          date: now,
        });
      } catch {
        await loadUserAccounts().catch(() => {});
        await showSystemError(
          "El saldo se actualizó, pero hubo un error al registrar el movimiento. Verifica el historial."
        );
        return;
      }

      await loadUserAccounts();
      renderOperationResult({
        reference: createdTx?.id || Date.now().toString(36).toUpperCase(),
        typeLabel: "Retiro",
        icon: "arrow-up",
        sign: "-",
        originNumber: account.number,
        subtitleAccount: `Cuenta ${account.number}`,
        description,
        amount,
        balanceAfter: newBalance,
        date: now,
      });
      withdrawForm.reset();
    } catch (error) {
      await showSystemError(
        error?.message || "No se pudo completar el retiro por un problema de conexión."
      );
    }
  });
});

// --- 8. TRANSFERENCIAS ENTRE CUENTAS PROPIAS (BANK-27 + BANK-30) ---
const ownTransferForm = document.getElementById("form-transfer-own");

ownTransferForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  runWithSubmitLock(ownTransferForm, async () => {
    const originAccountId = document.getElementById("own-from-account").value;
    const targetAccountId = document.getElementById("own-to-account").value;
    const rawAmount = document.getElementById("own-amount").value.trim();
    const rawDescription = document.getElementById("own-description").value.trim();

    if (!originAccountId) {
      await showError("Debes seleccionar una cuenta origen.");
      return;
    }

    if (!targetAccountId) {
      await showError("Debes seleccionar una cuenta destino.");
      return;
    }

    if (originAccountId === targetAccountId) {
      await showError("La cuenta destino debe ser diferente a la cuenta origen.");
      return;
    }

    const amount = Number(rawAmount);
    if (!rawAmount || !Number.isFinite(amount) || amount <= 0) {
      await showError("Ingresa un monto válido mayor a $0.");
      return;
    }

    const description = rawDescription || "Transferencia entre mis cuentas";

    try {
      const [originAccount, targetAccount] = await Promise.all([
        getAccountById(originAccountId),
        getAccountById(targetAccountId),
      ]);

      if (!originAccount || !targetAccount) {
        await showError("Una de las cuentas seleccionadas no existe.");
        return;
      }

      if (String(originAccount.userId) !== String(targetAccount.userId)) {
        await showError("Solo puedes realizar transferencias entre tus propias cuentas.");
        return;
      }

      if (originAccount.status !== "active") {
        await showError("Tu cuenta origen está bloqueada y no permite transferencias.");
        return;
      }

      if (targetAccount.status !== "active") {
        await showError("La cuenta destino está bloqueada y no puede recibir transferencias.");
        return;
      }

      const originBalance = Number(originAccount.balance);
      if (amount > originBalance) {
        await showError(`Saldo insuficiente. Tu saldo disponible es ${formatCOP(originBalance)}.`);
        return;
      }

      const confirmed = await confirmOperation({
        title: "Confirmar transferencia",
        originLabel: "Desde",
        originNumber: originAccount.number,
        targetLabel: "Hacia",
        targetNumber: targetAccount.number,
        description,
        amount,
      });
      if (!confirmed) return;

      const newOriginBalance = originBalance - amount;
      const newTargetBalance = Number(targetAccount.balance) + amount;
      const now = new Date().toISOString();

      await Promise.all([
        updateAccount(originAccount.id, { balance: newOriginBalance }),
        updateAccount(targetAccount.id, { balance: newTargetBalance }),
      ]);

      let createdOriginTx = null;
      try {
        const [originTx] = await Promise.all([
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
        createdOriginTx = originTx;
      } catch {
        await loadUserAccounts().catch(() => {});
        await showSystemError(
          "Los saldos se actualizaron, pero hubo un error al registrar los movimientos. Verifica el historial."
        );
        return;
      }

      await loadUserAccounts();
      renderOperationResult({
        reference: createdOriginTx?.id || Date.now().toString(36).toUpperCase(),
        typeLabel: "Transferencia entre cuentas",
        icon: "arrow-up-right",
        sign: "-",
        originNumber: originAccount.number,
        targetNumber: targetAccount.number,
        subtitleAccount: `A cuenta ${targetAccount.number}`,
        description,
        amount,
        balanceAfter: newOriginBalance,
        date: now,
      });
      ownTransferForm.reset();
    } catch (error) {
      await loadUserAccounts().catch(() => {});
      await showSystemError(
        error?.message || "No se pudo completar la transferencia por un problema de conexión."
      );
    }
  });
});

// --- 9. TRANSFERENCIAS A TERCEROS (BANK-28 + BANK-30) ---
const thirdTransferForm = document.getElementById("form-transfer-third");

thirdTransferForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  runWithSubmitLock(thirdTransferForm, async () => {
    const originAccountId = document.getElementById("third-from-account").value;
    const targetNumber = document.getElementById("third-target-number").value.trim();
    const rawAmount = document.getElementById("third-amount").value.trim();
    const rawDescription = document.getElementById("third-description").value.trim();

    if (!originAccountId) {
      await showError("Debes seleccionar una cuenta origen.");
      return;
    }

    if (!targetNumber) {
      await showError("Ingresa el número de cuenta destino.");
      return;
    }

    const amount = Number(rawAmount);
    if (!rawAmount || !Number.isFinite(amount) || amount <= 0) {
      await showError("Ingresa un monto válido mayor a $0.");
      return;
    }

    const description = rawDescription || "Transferencia a tercero";

    try {
      const [originAccount, targetAccount] = await Promise.all([
        getAccountById(originAccountId),
        getAccountByNumber(targetNumber),
      ]);

      if (!originAccount) {
        await showError("La cuenta origen seleccionada no existe.");
        return;
      }

      if (!targetAccount) {
        await showError("La cuenta destino no existe en Lulo Bank.");
        return;
      }

      if (String(targetAccount.userId) === String(originAccount.userId)) {
        await showError("Esa cuenta es tuya. Usa la opción 'Entre mis cuentas' para transferirte.");
        return;
      }

      if (originAccount.status !== "active") {
        await showError("Tu cuenta origen está bloqueada y no permite transferencias.");
        return;
      }

      if (targetAccount.status !== "active") {
        await showError("La cuenta destino está bloqueada y no puede recibir transferencias.");
        return;
      }

      const originBalance = Number(originAccount.balance);
      if (amount > originBalance) {
        await showError(`Saldo insuficiente. Tu saldo disponible es ${formatCOP(originBalance)}.`);
        return;
      }

      const confirmed = await confirmOperation({
        title: "Confirmar transferencia a tercero",
        originLabel: "Desde",
        originNumber: originAccount.number,
        targetLabel: "Cuenta destino",
        targetNumber: targetAccount.number,
        description,
        amount,
      });
      if (!confirmed) return;

      const newOriginBalance = originBalance - amount;
      const newTargetBalance = Number(targetAccount.balance) + amount;
      const now = new Date().toISOString();

      await Promise.all([
        updateAccount(originAccount.id, { balance: newOriginBalance }),
        updateAccount(targetAccount.id, { balance: newTargetBalance }),
      ]);

      let createdOriginTx = null;
      try {
        const [originTx] = await Promise.all([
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
        createdOriginTx = originTx;
      } catch {
        await loadUserAccounts().catch(() => {});
        await showSystemError(
          "Los saldos se actualizaron, pero hubo un error al registrar los movimientos. Verifica el historial."
        );
        return;
      }

      await loadUserAccounts();
      renderOperationResult({
        reference: createdOriginTx?.id || Date.now().toString(36).toUpperCase(),
        typeLabel: "Transferencia a tercero",
        icon: "send",
        sign: "-",
        originNumber: originAccount.number,
        targetNumber: targetAccount.number,
        subtitleAccount: `A cuenta ${targetAccount.number}`,
        description,
        amount,
        balanceAfter: newOriginBalance,
        date: now,
      });
      thirdTransferForm.reset();
    } catch (error) {
      await loadUserAccounts().catch(() => {});
      await showSystemError(
        error?.message || "No se pudo completar la transferencia por un problema de conexión."
      );
    }
  });
});

// --- 10. NAVEGACIÓN DE PESTAÑAS Y MENÚ MÓVIL ---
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

// --- 11. INICIALIZACIÓN ---
document.addEventListener("DOMContentLoaded", async () => {
  if (window.lucide) window.lucide.createIcons();
  setupNavigation();
  try {
    await loadUserAccounts();
  } catch {
    await showSystemError(
      "No se pudieron cargar tus cuentas. Verifica que JSON Server esté encendido."
    );
  }
});