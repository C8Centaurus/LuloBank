import { getAccountsByUser, getTransactionsByAccount } from "./api.js";

export function activeUser() {
    for (const storage of [localStorage, sessionStorage]) {
        for (const key of ["session", "user"]) {
            try {
                const data = JSON.parse(storage.getItem(key));
                const user = data?.user || data;
                if (user?.id != null) return user;
            } catch { /* Ignorar una sesión inválida. */ }
        }
    }
    return null;
}
export function requireUser() {
    const user = activeUser();
    if (!user) location.replace("../index.html");
    return user;
}
export function setupPage() {
    const menu = document.querySelector("#menu-button");
    menu?.addEventListener("click", () => {
        const nav = document.querySelector("#navigation");
        const hidden = nav.classList.toggle("hidden");
        menu.setAttribute("aria-expanded", String(!hidden));
    });
    document.querySelector("#logout")?.addEventListener("click", () => {
        for (const storage of [localStorage, sessionStorage]) {
            storage.removeItem("session"); storage.removeItem("user");
        }
        location.replace("../index.html");
    });
    window.lucide?.createIcons();
}
export const money = value => new Intl.NumberFormat("es-CO", {style:"currency", currency:"COP", maximumFractionDigits:0}).format(Number(value));
export const accountName = account => account.type === "savings" ? "Ahorros" : "Corriente";
export const typeName = type => ({deposit:"Depósito", withdrawal:"Retiro", transfer:"Transferencia"})[type] || type;
export async function loadData(user) {
    const accounts = await getAccountsByUser(user.id);
    const lists = await Promise.all(accounts.map(async account => {
        const transactions = await getTransactionsByAccount(account.id);
        return transactions.map(tx => ({...tx, account}));
    }));
    const transactions = lists.flat().sort((a,b) => new Date(b.date) - new Date(a.date));
    return {accounts, transactions};
}
export function element(tag, classes, text) {
    const item = document.createElement(tag);
    item.className = classes;
    if (text != null) item.textContent = text;
    return item;
}
export function renderTransactions(container, transactions) {
    container.replaceChildren();
    if (!transactions.length) {
        container.append(element("p", "text-slate-300 py-4", "No hay movimientos para mostrar.")); return;
    }
    for (const tx of transactions) {
        const row = element("article", "flex flex-wrap items-center justify-between gap-3 py-4 border-b border-white/10 last:border-0");
        const info = element("div", "min-w-0 flex-1");
        const date = new Date(tx.date).toLocaleString("es-CO", {dateStyle:"medium", timeStyle:"short"});
        info.append(element("p", "font-semibold break-words", tx.description || typeName(tx.type)), element("p", "text-sm text-slate-300", `${typeName(tx.type)} · ${accountName(tx.account)} ••••${String(tx.account.number).slice(-4)} · ${date}`));
        const income = tx.type === "deposit";
        const amount = element("p", income ? "font-bold text-[#E8FF00]" : "font-bold", `${income ? "+" : "−"} ${money(tx.amount)}`);
        row.append(info, amount); container.append(row);
    }
}
