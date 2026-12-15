import {
    requireUser,
    setupPage,
    loadData,
    accountName,
    renderTransactions
} from "./bank-view.js";

const user = requireUser();

setupPage();

const filterType = document.querySelector("#filter-type");
const filterAccount = document.querySelector("#filter-account");
const filterSearch = document.querySelector("#filter-search");
const resetFiltersBtn = document.querySelector("#reset-filters");
const transactionsList = document.querySelector("#transactions-list");
const resultsCount = document.querySelector("#results-count");
const messageEl = document.querySelector("#message");

const paginationEl = document.querySelector("#pagination");
const pageInfoEl = document.querySelector("#page-info");
const prevPageBtn = document.querySelector("#prev-page");
const nextPageBtn = document.querySelector("#next-page");

const ITEMS_PER_PAGE = 5;

let allTransactions = [];
let allAccounts = [];
let filteredTransactions = [];
let currentPage = 1;

function getTransactionAccountIds(tx) {
    return [
        tx.accountId,
        tx.fromAccountId,
        tx.toAccountId,
        tx.sourceAccountId,
        tx.destinationAccountId,
        tx.account?.id
    ].filter(Boolean).map(String);
}

function getTransactionType(tx) {
    return String(tx.type || tx.kind || tx.operation || "").toLowerCase();
}

function populateAccountFilter(accounts) {
    filterAccount.innerHTML = `<option value="all">Todas las cuentas</option>`;

    accounts.forEach((account) => {
        const option = document.createElement("option");
        option.value = String(account.id ?? account.number);
        const lastFour = String(account.number ?? account.id ?? "").slice(-4);
        option.textContent = `${accountName(account)}${lastFour ? ` · ••••${lastFour}` : ""}`;
        filterAccount.append(option);
    });
}

function renderCurrentPage() {
    const totalItems = filteredTransactions.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));

    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    if (resultsCount) {
        resultsCount.textContent =
            totalItems === 1
                ? "1 movimiento"
                : `${totalItems} movimientos`;
    }

    if (!totalItems) {
        transactionsList.innerHTML = `
            <p class="py-8 text-center text-sm text-[#A0AEC0]">
                No se encontraron movimientos con los filtros seleccionados.
            </p>
        `;
        paginationEl?.classList.add("hidden");
        return;
    }

    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const pageItems = filteredTransactions.slice(startIndex, startIndex + ITEMS_PER_PAGE);

    renderTransactions(transactionsList, pageItems);

    if (paginationEl && pageInfoEl && prevPageBtn && nextPageBtn) {
        paginationEl.classList.toggle("hidden", totalPages <= 1);
        pageInfoEl.textContent = `Página ${currentPage} de ${totalPages}`;
        prevPageBtn.disabled = currentPage === 1;
        nextPageBtn.disabled = currentPage === totalPages;
    }
}

function applyFilters() {
    const typeValue = filterType.value;
    const accountValue = filterAccount.value;
    const searchValue = filterSearch.value.trim().toLowerCase();

    filteredTransactions = allTransactions.filter((tx) => {
        const txType = getTransactionType(tx);
        const matchesType =
            typeValue === "all" ||
            txType === typeValue ||
            txType.includes(typeValue);

        const accountIds = getTransactionAccountIds(tx);
        const matchesAccount =
            accountValue === "all" ||
            accountIds.includes(accountValue);

        const searchableText = [
            tx.description,
            tx.concept,
            tx.note,
            tx.reference,
            tx.type,
            tx.status,
            tx.amount,
            tx.date,
            tx.createdAt
        ]
            .filter((val) => val !== undefined && val !== null)
            .join(" ")
            .toLowerCase();

        const matchesSearch =
            !searchValue || searchableText.includes(searchValue);

        return matchesType && matchesAccount && matchesSearch;
    });

    currentPage = 1;
    renderCurrentPage();
}

filterType?.addEventListener("change", applyFilters);
filterAccount?.addEventListener("change", applyFilters);
filterSearch?.addEventListener("input", applyFilters);

resetFiltersBtn?.addEventListener("click", () => {
    filterType.value = "all";
    filterAccount.value = "all";
    filterSearch.value = "";
    applyFilters();
});

prevPageBtn?.addEventListener("click", () => {
    if (currentPage > 1) {
        currentPage--;
        renderCurrentPage();
    }
});

nextPageBtn?.addEventListener("click", () => {
    const totalPages = Math.ceil(filteredTransactions.length / ITEMS_PER_PAGE);
    if (currentPage < totalPages) {
        currentPage++;
        renderCurrentPage();
    }
});

async function init() {
    if (!user) return;

    try {
        const { accounts, transactions } = await loadData(user);
        allAccounts = accounts || [];
        allTransactions = transactions || [];

        populateAccountFilter(allAccounts);
        applyFilters();

        if (messageEl) {
            messageEl.textContent = "";
        }
    } catch (error) {
        if (messageEl) {
            messageEl.textContent = error.message || "Error al cargar el historial.";
        }
    }
}

init();