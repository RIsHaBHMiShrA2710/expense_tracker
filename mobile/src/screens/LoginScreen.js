import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { useAuth } from '../context/AuthContext';
import { colors, spacing, borderRadius, typography, shadows } from '../theme';
import api from '../services/api';

WebBrowser.maybeCompleteAuthSession();

const LoginScreen = () => {
    const { login, register, oauthLogin } = useAuth();
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({ name: '', email: '', password: '' });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const updateField = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
        setError('');
    };

    const handleSubmit = async () => {
        if (!formData.email || !formData.password) {
            setError('Please fill in all fields');
            return;
        }
        if (!isLogin && !formData.name) {
            setError('Please enter your name');
            return;
        }

        setIsLoading(true);
        setError('');

        try {
            if (isLogin) {
                await login(formData.email, formData.password);
            } else {
                await register(formData.name, formData.email, formData.password);
            }
        } catch (err) {
            const message =
                err?.response?.data?.message ||
                err?.message ||
                'Something went wrong. Please try again.';
            setError(message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        try {
            setIsLoading(true);
            setError('');

            const redirectUri = Linking.createURL('oauth-success');
            const authUrl = `${api.defaults.baseURL}/api/auth/mobile/google?redirectUri=${encodeURIComponent(redirectUri)}`;

            const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);

            if (result.type === 'success' && result.url) {
                // Parse the URL: exp://IP/--/oauth-success?token=xyz&user=abc
                const { queryParams } = Linking.parse(result.url);
                if (queryParams.token && queryParams.user) {
                    await oauthLogin(queryParams.token, queryParams.user);
                } else {
                    setError('Google Login failed: Missing user data');
                }
            }
        } catch (err) {
            console.error(err);
            setError('Google Login failed or was cancelled.');
        } finally {
            setIsLoading(false);
        }
    };

    const switchMode = () => {
        setIsLogin(!isLogin);
        setFormData({ name: '', email: '', password: '' });
        setError('');
    };

    return (
        <View style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardView}
            >
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* Logo Section */}
                    <View style={styles.header}>
                        <LinearGradient
                            colors={['#10B981', '#059669', '#D97706']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.logoContainer}
                        >
                            <Text style={styles.logoIcon}>💰</Text>
                        </LinearGradient>

                        <Text style={styles.title}>
                            {isLogin ? 'Welcome Back!' : 'Join ExpenseTracker'}
                        </Text>
                        <Text style={styles.subtitle}>
                            {isLogin
                                ? 'Continue managing your finances'
                                : 'Start your financial journey'}
                        </Text>
                    </View>

                    {/* Form Card */}
                    <View style={styles.card}>
                        {/* Error Message */}
                        {error ? (
                            <View style={styles.errorBox}>
                                <Text style={styles.errorText}>{error}</Text>
                            </View>
                        ) : null}

                        {/* Name Input (Register only) */}
                        {!isLogin && (
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Full Name</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="John Doe"
                                    placeholderTextColor={colors.text.muted}
                                    value={formData.name}
                                    onChangeText={(v) => updateField('name', v)}
                                    autoCapitalize="words"
                                />
                            </View>
                        )}

                        {/* Email Input */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Email Address</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="you@example.com"
                                placeholderTextColor={colors.text.muted}
                                value={formData.email}
                                onChangeText={(v) => updateField('email', v)}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                        </View>

                        {/* Password Input */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Password</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="••••••••"
                                placeholderTextColor={colors.text.muted}
                                value={formData.password}
                                onChangeText={(v) => updateField('password', v)}
                                secureTextEntry
                            />
                        </View>

                        {/* Submit Button */}
                        <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={handleSubmit}
                            disabled={isLoading}
                        >
                            <LinearGradient
                                colors={isLoading ? ['#6B7280', '#4B5563'] : ['#10B981', '#059669']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={[styles.submitButton, isLoading && { opacity: 0.7 }]}
                            >
                                {isLoading ? (
                                    <ActivityIndicator color={colors.white} size="small" />
                                ) : (
                                    <Text style={styles.submitText}>
                                        {isLogin ? 'Log In' : 'Create Account'}
                                    </Text>
                                )}
                            </LinearGradient>
                        </TouchableOpacity>

                        {/* Google Login Button */}
                        <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={handleGoogleLogin}
                            disabled={isLoading}
                            style={styles.googleButton}
                        >
                            <Text style={styles.googleIconEmoji}>G</Text>
                            <Text style={styles.googleText}>Continue with Google</Text>
                        </TouchableOpacity>

                        {/* Mode Switch */}
                        <View style={styles.switchRow}>
                            <Text style={styles.switchText}>
                                {isLogin ? "Don't have an account? " : 'Already have an account? '}
                            </Text>
                            <TouchableOpacity onPress={switchMode}>
                                <Text style={styles.switchLink}>
                                    {isLogin ? 'Sign Up' : 'Log In'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.bg.primary,
    },
    keyboardView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.xxxl,
    },
    header: {
        alignItems: 'center',
        marginBottom: spacing.xxxl,
    },
    logoContainer: {
        width: 72,
        height: 72,
        borderRadius: borderRadius.xl,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.lg,
        ...shadows.button,
    },
    logoIcon: {
        fontSize: 32,
    },
    title: {
        ...typography.h1,
        color: colors.text.primary,
        marginBottom: spacing.sm,
        textAlign: 'center',
    },
    subtitle: {
        ...typography.body,
        color: colors.text.secondary,
        textAlign: 'center',
    },
    card: {
        backgroundColor: colors.bg.card,
        borderRadius: borderRadius.xxl,
        padding: spacing.xxl,
        ...shadows.card,
    },
    errorBox: {
        backgroundColor: colors.errorLight,
        padding: spacing.md,
        borderRadius: borderRadius.md,
        marginBottom: spacing.lg,
    },
    errorText: {
        color: colors.error,
        ...typography.caption,
    },
    inputGroup: {
        marginBottom: spacing.lg,
    },
    label: {
        ...typography.caption,
        color: colors.text.secondary,
        marginBottom: spacing.sm,
    },
    input: {
        backgroundColor: colors.bg.input,
        borderRadius: borderRadius.md,
        paddingHorizontal: spacing.lg,
        paddingVertical: Platform.OS === 'ios' ? 16 : 14,
        color: colors.text.primary,
        ...typography.body,
        borderWidth: 1,
        borderColor: colors.border,
    },
    submitButton: {
        borderRadius: borderRadius.md,
        paddingVertical: 16,
        alignItems: 'center',
        marginTop: spacing.sm,
        ...shadows.button,
    },
    submitText: {
        ...typography.bodyBold,
        color: colors.white,
        fontSize: 16,
    },
    googleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.bg.input,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: borderRadius.md,
        paddingVertical: 14,
        marginTop: spacing.md,
    },
    googleIconEmoji: {
        fontSize: 18,
        marginRight: spacing.sm,
        color: colors.text.primary,
        fontWeight: 'bold',
    },
    googleText: {
        ...typography.bodyBold,
        color: colors.text.primary,
        fontSize: 16,
    },
    switchRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: spacing.xl,
    },
    switchText: {
        ...typography.body,
        color: colors.text.secondary,
    },
    switchLink: {
        ...typography.bodyBold,
        color: colors.accent.primary,
    },
});

export default LoginScreen;
