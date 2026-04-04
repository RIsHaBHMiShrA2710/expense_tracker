import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ──────────────────────────────────────────────
//  IMPORTANT: Replace with your machine's LAN IP
//  Find it by running `ipconfig` on Windows.
//  Example: 192.168.1.5
// ──────────────────────────────────────────────
const BASE_URL = 'https://slimy-pears-write.loca.lt'; // localtunnel https proxy

const api = axios.create({
    baseURL: BASE_URL,
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' },
});

// Attach JWT to every request
api.interceptors.request.use(async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// ── Auth ────────────────────────────────────────

export const loginUser = async (email, password) => {
    const response = await api.post('/api/auth/login', { email, password });
    return response.data;
};

export const registerUser = async (name, email, password) => {
    const response = await api.post('/api/auth/register', { name, email, password });
    return response.data;
};

// ── Transactions ────────────────────────────────

export const getTransactions = async () => {
    const response = await api.get('/api/transactions');
    return response.data;
};

// ── Sync ─────────────────────────────────────────

export const startSync = async (timeRange = '1M') => {
    const response = await api.post(`/api/sync?timeRange=${timeRange}`);
    return response.data;
};

export const getSyncStatus = async () => {
    const response = await api.get('/api/sync/status');
    return response.data;
};

export default api;
