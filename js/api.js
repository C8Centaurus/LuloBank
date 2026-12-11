import { API_URL } from "./config.js";

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error("Error al comunicarse con el servidor");
  return res.json();
}

export const getAccountsByUser = (userId) => request(`/accounts?userId=${userId}`);
export const getAccountById = (id) => request(`/accounts/${id}`);
export const getAccountByNumber = async (number) => {
  const list = await request("/accounts");
  return list.find((acc) => String(acc.number).trim() === String(number).trim()) || null;
};
export const createAccount = (account) =>
  request("/accounts", { method: "POST", body: JSON.stringify(account) });
export const updateAccount = (id, data) =>
  request(`/accounts/${id}`, { method: "PATCH", body: JSON.stringify(data) });
export const getTransactionsByAccount = (accountId) =>
  request(`/transactions?accountId=${accountId}&_sort=date&_order=desc`);
export const createTransaction = (transaction) =>
  request("/transactions", { method: "POST", body: JSON.stringify(transaction) });