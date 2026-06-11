import api from './api';

export const addExpense = (data) => api.post('/expense', data);
export const updateExpense = (expenseId, data) => api.put(`/expense/${expenseId}`, data);
export const deleteExpense = (expenseId) => api.delete(`/expense/${expenseId}`);
export const getCategories = () => api.get('/expense/categories');
export const getGroupExpenses = (groupId) => api.get(`/expense/group/${groupId}`);
export const getGroupBalances = (groupId) => api.get(`/expense/group/${groupId}/balances`);
export const getCategoryBreakdown = (groupId, params) => api.get(`/expense/group/${groupId}/category-breakdown`, { params });
export const getMonthlySpending = (groupId, params) => api.get(`/expense/group/${groupId}/monthly-spending`, { params });
export const getUserBalances = () => api.get('/expense/user-balances');