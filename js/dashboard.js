import {
    requireUser,
    setupPage,
    loadData,
    money,
    accountName,
    element,
    renderTransactions
} from "./bank-view.js";

const user = requireUser();

setupPage();

const total = document.querySelector("#total");
const toggle = document.querySelector("#toggle-balance");

let balance = 0;
let hidden = false;
let accountBalances = [];

toggle.disabled = true;

toggle.addEventListener("click", () => {
    hidden = !hidden;

    total.textContent = hidden ? "••••••" : money(balance);

    accountBalances.forEach(item => {
        item.node.textContent = hidden ? "••••••" : money(item.value);
    });

    toggle.setAttribute("aria-pressed", String(hidden));

    toggle.setAttribute(
        "aria-label",
        hidden ? "Mostrar saldo" : "Ocultar saldo"
    );

    toggle.innerHTML = `
        <i data-lucide="${hidden ? "eye-off" : "eye"}"></i>
    `;

    window.lucide?.createIcons();
});

async function init() {

    if (!user) return;

    document.querySelector("#greeting").textContent =
        `Hola, ${user.name || "bienvenido"}`;

    try {

        const { accounts, transactions } = await loadData(user);

        balance = accounts.reduce(
            (sum, account) => sum + Number(account.balance),
            0
        );

        total.textContent = money(balance);

        const list = document.querySelector("#accounts");

        if (!accounts.length) {
            list.append(
                element(
                    "p",
                    "text-slate-300",
                    "Todavía no tienes cuentas."
                )
            );
        }

        accounts.forEach(account => {

            const card = element(
                "article",
                "lulo-card space-y-3"
            );

            const amount = element(
                "p",
                "text-2xl font-bold break-all",
                money(account.balance)
            );

            accountBalances.push({
                node: amount,
                value: account.balance
            });

            card.append(
                element(
                    "p",
                    "text-slate-300",
                    `${accountName(account)} · ••••${String(account.number).slice(-4)}`
                ),
                amount,
                element(
                    "p",
                    "text-sm",
                    account.status === "active"
                        ? "Activa"
                        : "Bloqueada"
                )
            );

            list.append(card);
        });

        renderTransactions(
            document.querySelector("#recent"),
            transactions.slice(0, 5)
        );

        toggle.disabled = false;

        document.querySelector("#message").textContent = "";

    } catch (error) {

        document.querySelector("#message").textContent =
            error.message;
    }
}

init();