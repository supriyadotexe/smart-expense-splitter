import api from './api';

export const createGroup = (data) => api.post('/group', data);
export const getGroups = () => api.get('/group');
export const addMember = (groupId, email) => api.post(`/group/${groupId}/add`, { email });
export const removeMember = (groupId, memberId) => api.post(`/group/${groupId}/remove`, { memberId });
export const getGroup = (groupId) => api.get(`/group/${groupId}`);