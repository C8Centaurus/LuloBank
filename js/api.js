import { API_URL } from "./config.js";

async function request(path, options = {}) {
  let res;
  try {
    // Si el servidor está apagado, fetch lanza un error y mostramos un mensaje claro
    res = await fetch(`${API_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    throw new Error("No pudimos conectar con el servidor");
  }
  if (!res.ok) throw new Error("Error al comunicarse con el servidor");
  return res.json();
}

export async function getUserByEmail(email) {
  const list = await request(`/users?email=${encodeURIComponent(email)}`);
  return list[0] || null;
}

export async function getUserByDocument(document) {
  const list = await request(`/users?document=${encodeURIComponent(document)}`);
  return list[0] || null;
}

export const createUser = (user) =>
  request("/users", { method: "POST", body: JSON.stringify(user) });

export const getUserById = (id) => request(`/users/${id}`);

export const updateUser = (id, data) =>
  request(`/users/${id}`, { method: "PATCH", body: JSON.stringify(data) });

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
export const getTransactionsByAccount = async (accountId) => {
  const transactions = await request("/transactions");

  return transactions
    .filter((transaction) => String(transaction.accountId) === String(accountId))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
};
export const createTransaction = (transaction) =>
  request("/transactions", { method: "POST", body: JSON.stringify(transaction) });