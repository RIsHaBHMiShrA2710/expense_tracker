import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loginUser, registerUser } from '../services/api';

// Base64 decode polyfill for Hermes engine (no native atob)
const base64Decode = (str) => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
    let output = '';
    str = str.replace(/=+$/, '');
    for (let i = 0; i < str.length; i += 4) {
        const a = chars.indexOf(str.charAt(i));
        const b = chars.indexOf(str.charAt(i + 1));
        const c = chars.indexOf(str.charAt(i + 2));
        const d = chars.indexOf(str.charAt(i + 3));
        const bitmap = (a << 18) | (b << 12) | (c << 6) | d;
        output += String.fromCharCode((bitmap >> 16) & 255);
        if (c !== 64) output += String.fromCharCode((bitmap >> 8) & 255);
        if (d !== 64) output += String.fromCharCode(bitmap & 255);
    }
    return decodeURIComponent(escape(output));
};

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [loading, setLoading] = useState(true);

    // ── Restore session on app launch ──
    useEffect(() => {
        const restoreSession = async () => {
            try {
                const storedUser = await AsyncStorage.getItem('user');
                const storedToken = await AsyncStorage.getItem('token');

                if (storedUser && storedToken) {
                    setUser(JSON.parse(storedUser));
                    setToken(storedToken);
                    setIsAuthenticated(true);
                }
            } catch (e) {
                console.error('Failed to restore session:', e);
            } finally {
                setLoading(false);
            }
        };
        restoreSession();
    }, []);

    // ── Login ──
    const login = async (email, password) => {
        const tokenValue = await loginUser(email, password);

        // Decode JWT to get user info
        const parts = tokenValue.split('.');
        if (parts.length === 3) {
            const payload = JSON.parse(base64Decode(parts[1]));
            const userObj = {
                email: payload.email || payload.sub,
                name: payload.name || (payload.email || payload.sub)?.split('@')[0],
            };

            setUser(userObj);
            setToken(tokenValue);
            setIsAuthenticated(true);

            await AsyncStorage.setItem('user', JSON.stringify(userObj));
            await AsyncStorage.setItem('token', tokenValue);
        }
    };

    // ── Register ──
    const register = async (name, email, password) => {
        await registerUser(name, email, password);
        await login(email, password);
    };

    // ── OAuth Login ──
    const oauthLogin = async (tokenValue, userJson) => {
        try {
            const userObj = JSON.parse(decodeURIComponent(userJson));
            setUser(userObj);
            setToken(tokenValue);
            setIsAuthenticated(true);
            await AsyncStorage.setItem('user', JSON.stringify(userObj));
            await AsyncStorage.setItem('token', tokenValue);
        } catch (e) {
            console.error('OAuth processing error:', e);
            throw e;
        }
    };

    // ── Logout ──
    const logout = async () => {
        setUser(null);
        setToken(null);
        setIsAuthenticated(false);
        await AsyncStorage.removeItem('user');
        await AsyncStorage.removeItem('token');
    };

    return (
        <AuthContext.Provider
            value={{ user, token, isAuthenticated, loading, login, register, oauthLogin, logout }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
