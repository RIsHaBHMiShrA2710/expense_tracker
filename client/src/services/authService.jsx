import axios from "axios";
const API_URL = 'http://localhost:8080';

export const registerUser = async (formData) => {
    try {
        const response = await axios.post(`${API_URL}/register`, formData);
        return response;
    } catch (error) {
        console.error("Error during registration:", error);
        throw error;
    }
}

export const logInUser = async (formData) => {
    try {
        const response = await axios.post(`${API_URL}/login`, formData);
        return response;
    } catch (error) {
        console.error("Error during login:", error);
        throw error;
    }
}

// Initiate Google OAuth login
export const initiateGoogleLogin = () => {
    // Redirect to your backend OAuth endpoint
    window.location.href = `${API_URL}/oauth2/authorize/google`;
}

// Handle OAuth callback
export const handleOAuthCallback = () => {
    try {
        // Get the current URL parameters
        const urlParams = new URLSearchParams(window.location.search);
        const token = urlParams.get('token');
        const userJson = urlParams.get('user');
        const error = urlParams.get('error');

        if (error) {
            throw new Error(error);
        }

        if (token && userJson) {
            return {
                user: JSON.parse(decodeURIComponent(userJson)),
                token: token
            };
        }

        return null;
    } catch (error) {
        console.error("Error during OAuth callback:", error);
        throw error;
    }
}