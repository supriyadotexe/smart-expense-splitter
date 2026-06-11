import api from './api';

export const settleUp = (data) => api.post('/settlement', data);
export const getGroupSettlements = (groupId) => api.get(`/settlement/group/${groupId}`);