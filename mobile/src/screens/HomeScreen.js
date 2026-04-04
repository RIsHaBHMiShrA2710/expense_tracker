import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, FlatList,
    ActivityIndicator, ScrollView, Modal, Animated, Dimensions,
    RefreshControl, StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { LineChart, PieChart } from 'react-native-chart-kit';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { getTransactions, startSync as apiStartSync, getSyncStatus } from '../services/api';
import { colors, spacing, borderRadius, typography, shadows } from '../theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - spacing.xl * 2;

// ═══════════════════════════════════════════
//  MAIN HOME SCREEN
// ═══════════════════════════════════════════

const HomeScreen = () => {
    const { user, logout } = useAuth();
    const [transactions, setTransactions] = useState([]);
    const [dataLoaded, setDataLoaded] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [activeTab, setActiveTab] = useState('ALL');
    const [expandedTxnId, setExpandedTxnId] = useState(null);

    // Sync state
    const [showSyncModal, setShowSyncModal] = useState(false);
    const [syncProgress, setSyncProgress] = useState({ total: 0, processed: 0, newTransactions: 0, running: false });
    const [isSyncing, setIsSyncing] = useState(false);
    const pollRef = useRef(null);

    // ── Fetch Transactions ──
    const fetchTransactions = useCallback(async () => {
        try {
            const data = await getTransactions();
            const sorted = data.sort((a, b) => new Date(b.transactionDate) - new Date(a.transactionDate));
            setTransactions(sorted);
        } catch (err) {
            console.error('Failed to fetch transactions:', err);
        } finally {
            setDataLoaded(true);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchTransactions();
        return () => {
            if (pollRef.current) clearInterval(pollRef.current);
        };
    }, [fetchTransactions]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchTransactions();
    };

    // ── Sync Flow ──
    const handleStartSync = async (timeRange) => {
        try {
            setIsSyncing(true);
            setShowSyncModal(true);
            setSyncProgress({ total: 0, processed: 0, newTransactions: 0, running: true });

            await apiStartSync(timeRange);
            pollStatus();
        } catch (err) {
            console.error('Sync start failed:', err);
            setIsSyncing(false);
            setShowSyncModal(false);
        }
    };

    const pollStatus = () => {
        pollRef.current = setInterval(async () => {
            try {
                const status = await getSyncStatus();
                setSyncProgress(status);

                if (!status.running) {
                    clearInterval(pollRef.current);
                    setIsSyncing(false);
                    setTimeout(() => {
                        setShowSyncModal(false);
                        fetchTransactions();
                    }, 2000);
                }
            } catch (e) {
                console.error('Polling error:', e);
                clearInterval(pollRef.current);
                setIsSyncing(false);
                setShowSyncModal(false);
            }
        }, 1000);
    };

    // ── Data Calculations ──
    const calculateStats = () => {
        let income = 0, expense = 0;
        transactions.forEach((t) => {
            if (t.amount < 0) income += Math.abs(t.amount);
            else expense += t.amount;
        });
        return { income, expense, balance: income - expense };
    };

    const getChartData = () => {
        const grouped = {};
        const chrono = [...transactions].sort((a, b) => new Date(a.transactionDate) - new Date(b.transactionDate));

        chrono.forEach((t) => {
            const date = new Date(t.transactionDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            if (!grouped[date]) grouped[date] = { date, income: 0, expense: 0 };
            if (t.amount < 0) grouped[date].income += Math.abs(t.amount);
            else grouped[date].expense += t.amount;
        });

        const dataPoints = Object.values(grouped).slice(-10);
        return {
            labels: dataPoints.map((d) => d.date),
            incomeData: dataPoints.map((d) => d.income),
            expenseData: dataPoints.map((d) => d.expense),
        };
    };

    const getMerchantData = () => {
        const grouped = {};
        transactions.filter((t) => t.amount > 0).forEach((t) => {
            const name = t.merchant || 'Unknown';
            if (!grouped[name]) grouped[name] = 0;
            grouped[name] += t.amount;
        });
        return Object.entries(grouped)
            .map(([name, amount]) => ({ name, amount }))
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 5);
    };

    const getFilteredList = () => {
        if (activeTab === 'INCOME') return transactions.filter((t) => t.amount < 0);
        if (activeTab === 'EXPENSE') return transactions.filter((t) => t.amount > 0);
        return transactions;
    };

    const stats = calculateStats();
    const chartData = getChartData();
    const merchantData = getMerchantData();
    const filteredList = getFilteredList();

    // ── Loading State ──
    if (!dataLoaded) {
        return (
            <View style={styles.loadingContainer}>
                <StatusBar barStyle="light-content" backgroundColor={colors.bg.primary} />
                <ActivityIndicator size="large" color={colors.accent.primary} />
                <Text style={styles.loadingText}>Loading your finances...</Text>
            </View>
        );
    }

    // ── Empty State ──
    if (transactions.length === 0) {
        return (
            <SafeAreaView style={styles.container}>
                <StatusBar barStyle="light-content" backgroundColor={colors.bg.primary} />
                <SyncModal show={showSyncModal} progress={syncProgress} isSyncing={isSyncing} />

                <View style={styles.emptyContainer}>
                    <View style={styles.emptyIconWrap}>
                        <Text style={{ fontSize: 48 }}>💰</Text>
                    </View>
                    <Text style={styles.emptyTitle}>Welcome, {user?.name?.split(' ')[0] || 'User'}!</Text>
                    <Text style={styles.emptySubtitle}>
                        Your dashboard is empty. Sync your HDFC UPI alerts to get started.
                    </Text>

                    <View style={styles.syncButtonsRow}>
                        <TouchableOpacity activeOpacity={0.8} onPress={() => handleStartSync('1M')} style={{ flex: 1 }}>
                            <LinearGradient colors={['#10B981', '#059669']} style={styles.syncButtonPrimary}>
                                <Text style={styles.syncButtonText}>📅 Sync Month</Text>
                            </LinearGradient>
                        </TouchableOpacity>

                        <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => handleStartSync('1Y')}
                            style={[styles.syncButtonSecondary, { flex: 1 }]}
                        >
                            <Text style={[styles.syncButtonText, { color: colors.text.primary }]}>🔄 Sync Year</Text>
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity onPress={logout} style={styles.emptyLogout}>
                        <Text style={styles.emptyLogoutText}>Log Out</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    // ── Main Dashboard ──
    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={colors.bg.primary} />
            <SyncModal show={showSyncModal} progress={syncProgress} isSyncing={isSyncing} />

            <FlatList
                data={filteredList}
                keyExtractor={(item) => String(item.id)}
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent.primary} />}
                ListHeaderComponent={
                    <>
                        {/* Header */}
                        <View style={styles.header}>
                            <View style={styles.headerLeft}>
                                <LinearGradient colors={['#10B981', '#047857']} style={styles.headerLogo}>
                                    <Text style={{ fontSize: 20 }}>💰</Text>
                                </LinearGradient>
                                <View>
                                    <Text style={styles.headerTitle}>ExpenseTracker</Text>
                                    <Text style={styles.headerSubtitle}>{user?.name}'s overview</Text>
                                </View>
                            </View>
                            <View style={styles.headerRight}>
                                <TouchableOpacity
                                    style={styles.headerSyncBtn}
                                    onPress={() => handleStartSync('1M')}
                                    disabled={isSyncing}
                                >
                                    <Text style={styles.headerSyncText}>Sync</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
                                    <Text style={styles.logoutBtnText}>⏻</Text>
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Stat Cards */}
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.statsRow}
                        >
                            <StatCard
                                title="Balance"
                                value={`₹${stats.balance.toLocaleString()}`}
                                color={colors.balance}
                                bgColor={colors.balanceLight}
                                icon="💎"
                            />
                            <StatCard
                                title="Income"
                                value={`₹${stats.income.toLocaleString()}`}
                                color={colors.income}
                                bgColor={colors.incomeLight}
                                icon="📈"
                            />
                            <StatCard
                                title="Expenses"
                                value={`₹${stats.expense.toLocaleString()}`}
                                color={colors.expense}
                                bgColor={colors.expenseLight}
                                icon="📉"
                            />
                        </ScrollView>

                        {/* Spending Chart */}
                        {chartData.labels.length > 1 && (
                            <View style={styles.chartCard}>
                                <Text style={styles.sectionTitle}>📊 Spending Trend</Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                    <LineChart
                                        data={{
                                            labels: chartData.labels,
                                            datasets: [
                                                { data: chartData.expenseData.length > 0 ? chartData.expenseData : [0], color: () => colors.expense, strokeWidth: 2 },
                                                { data: chartData.incomeData.length > 0 ? chartData.incomeData : [0], color: () => colors.income, strokeWidth: 2 },
                                            ],
                                            legend: ['Expense', 'Income'],
                                        }}
                                        width={Math.max(CHART_WIDTH, chartData.labels.length * 60)}
                                        height={200}
                                        yAxisLabel="₹"
                                        yAxisInterval={1}
                                        chartConfig={{
                                            backgroundColor: colors.bg.card,
                                            backgroundGradientFrom: colors.bg.card,
                                            backgroundGradientTo: colors.bg.card,
                                            decimalPlaces: 0,
                                            color: (opacity = 1) => `rgba(255, 255, 255, ${opacity * 0.3})`,
                                            labelColor: () => colors.text.muted,
                                            propsForDots: { r: '4', strokeWidth: '2' },
                                            propsForBackgroundLines: { stroke: colors.border },
                                        }}
                                        bezier
                                        style={styles.chart}
                                    />
                                </ScrollView>
                            </View>
                        )}

                        {/* Merchant Pie Chart */}
                        {merchantData.length > 0 && (
                            <View style={styles.chartCard}>
                                <Text style={styles.sectionTitle}>🏪 Top Merchants</Text>
                                <PieChart
                                    data={merchantData.map((item, index) => ({
                                        name: item.name.length > 12 ? item.name.slice(0, 12) + '…' : item.name,
                                        amount: item.amount,
                                        color: colors.chart[index % colors.chart.length],
                                        legendFontColor: colors.text.secondary,
                                        legendFontSize: 12,
                                    }))}
                                    width={CHART_WIDTH}
                                    height={180}
                                    chartConfig={{
                                        color: () => colors.text.primary,
                                    }}
                                    accessor="amount"
                                    backgroundColor="transparent"
                                    paddingLeft="10"
                                    absolute
                                />
                            </View>
                        )}

                        {/* Transaction List Header + Tabs */}
                        <View style={styles.txnHeader}>
                            <Text style={styles.sectionTitle}>💳 Transactions</Text>
                            <View style={styles.tabRow}>
                                {['ALL', 'INCOME', 'EXPENSE'].map((tab) => (
                                    <TouchableOpacity
                                        key={tab}
                                        onPress={() => setActiveTab(tab)}
                                        style={[styles.tabBtn, activeTab === tab && styles.tabBtnActive]}
                                    >
                                        <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                                            {tab}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </>
                }
                renderItem={({ item: txn }) => (
                    <TransactionItem
                        txn={txn}
                        isExpanded={expandedTxnId === txn.id}
                        onToggle={() => setExpandedTxnId(expandedTxnId === txn.id ? null : txn.id)}
                    />
                )}
                ListEmptyComponent={
                    <View style={styles.emptyList}>
                        <Text style={styles.emptyListText}>No transactions found.</Text>
                    </View>
                }
                contentContainerStyle={{ paddingBottom: 40 }}
            />
        </SafeAreaView>
    );
};

// ═══════════════════════════════════════════
//  SUB-COMPONENTS
// ═══════════════════════════════════════════

// ── Stat Card ──
const StatCard = ({ title, value, color, bgColor, icon }) => (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
        <View style={[styles.statIconWrap, { backgroundColor: bgColor }]}>
            <Text style={{ fontSize: 20 }}>{icon}</Text>
        </View>
        <Text style={styles.statLabel}>{title}</Text>
        <Text style={[styles.statValue, { color }]}>{value}</Text>
    </View>
);

// ── Transaction Item with expandable details ──
const TransactionItem = ({ txn, isExpanded, onToggle }) => {
    const animHeight = useRef(new Animated.Value(0)).current;
    const isExpense = txn.amount > 0;

    useEffect(() => {
        Animated.timing(animHeight, {
            toValue: isExpanded ? 1 : 0,
            duration: 250,
            useNativeDriver: false,
        }).start();
    }, [isExpanded]);

    const detailHeight = animHeight.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 100],
    });

    return (
        <View style={styles.txnItem}>
            <TouchableOpacity activeOpacity={0.7} style={styles.txnRow} onPress={onToggle}>
                <View style={[styles.txnIcon, { backgroundColor: isExpense ? colors.expenseLight : colors.incomeLight }]}>
                    <Text style={{ fontSize: 16 }}>{isExpense ? '↗️' : '↙️'}</Text>
                </View>
                <View style={styles.txnInfo}>
                    <Text style={styles.txnMerchant} numberOfLines={1}>{txn.merchant}</Text>
                    <Text style={styles.txnDate}>{new Date(txn.transactionDate).toLocaleDateString()}</Text>
                </View>
                <View style={styles.txnAmountWrap}>
                    <Text style={[styles.txnAmount, { color: isExpense ? colors.expense : colors.income }]}>
                        {isExpense ? '-' : '+'}₹{Math.abs(txn.amount).toLocaleString()}
                    </Text>
                    <Text style={styles.chevron}>{isExpanded ? '▲' : '▼'}</Text>
                </View>
            </TouchableOpacity>

            <Animated.View style={[styles.txnDetails, { height: detailHeight, opacity: animHeight }]}>
                <View style={styles.txnDetailGrid}>
                    <View style={styles.txnDetailItem}>
                        <Text style={styles.txnDetailLabel}>Category</Text>
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>{txn.category || 'General'}</Text>
                        </View>
                    </View>
                    <View style={styles.txnDetailItem}>
                        <Text style={styles.txnDetailLabel}>Source</Text>
                        <Text style={styles.txnDetailValue}>{txn.source || '—'}</Text>
                    </View>
                    <View style={styles.txnDetailItem}>
                        <Text style={styles.txnDetailLabel}>Time</Text>
                        <Text style={styles.txnDetailValue}>
                            {new Date(txn.transactionDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </Text>
                    </View>
                </View>
            </Animated.View>
        </View>
    );
};

// ── Sync Modal ──
const SyncModal = ({ show, progress, isSyncing }) => {
    const spinAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (isSyncing) {
            Animated.loop(
                Animated.timing(spinAnim, { toValue: 1, duration: 1500, useNativeDriver: true })
            ).start();
        } else {
            spinAnim.setValue(0);
        }
    }, [isSyncing]);

    const spin = spinAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

    let statusText = 'Initializing...';
    let percent = 0;
    if (isSyncing && progress.total === 0) {
        statusText = 'Scanning Inbox...';
        percent = 100;
    } else if (progress.total > 0) {
        statusText = `Processing ${progress.processed} of ${progress.total}`;
        percent = (progress.processed / progress.total) * 100;
    } else if (!isSyncing) {
        statusText = 'Sync Complete! ✅';
        percent = 100;
    }

    return (
        <Modal visible={show} transparent animationType="fade">
            <View style={styles.modalOverlay}>
                <View style={styles.modalCard}>
                    <View style={styles.syncIconWrap}>
                        <Animated.View style={[styles.syncSpinner, { transform: [{ rotate: spin }] }]}>
                            <View style={[styles.syncSpinnerInner, !isSyncing && { borderColor: colors.accent.primary }]} />
                        </Animated.View>
                        <Text style={styles.syncIconEmoji}>{isSyncing ? '🔄' : '✅'}</Text>
                    </View>

                    <Text style={styles.modalTitle}>{isSyncing ? 'Syncing Transactions' : 'All Caught Up!'}</Text>
                    <Text style={styles.modalSubtitle}>{statusText}</Text>

                    {/* Progress Bar */}
                    <View style={styles.progressBarBg}>
                        <View style={[styles.progressBarFill, { width: `${percent}%` }]} />
                    </View>

                    {progress.total > 0 && (
                        <View style={styles.progressStats}>
                            <Text style={styles.progressPercent}>{Math.round(percent)}%</Text>
                            <Text style={styles.progressNew}>+{progress.newTransactions} New</Text>
                        </View>
                    )}
                </View>
            </View>
        </Modal>
    );
};

// ═══════════════════════════════════════════
//  STYLES
// ═══════════════════════════════════════════

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.bg.primary,
    },

    // Loading
    loadingContainer: {
        flex: 1,
        backgroundColor: colors.bg.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        ...typography.caption,
        color: colors.text.muted,
        marginTop: spacing.md,
    },

    // Header
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.lg,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
    },
    headerLogo: {
        width: 44,
        height: 44,
        borderRadius: borderRadius.md,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        ...typography.h3,
        color: colors.text.primary,
    },
    headerSubtitle: {
        ...typography.caption,
        color: colors.text.muted,
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    headerSyncBtn: {
        backgroundColor: colors.bg.card,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.sm,
        borderWidth: 1,
        borderColor: colors.border,
    },
    headerSyncText: {
        ...typography.caption,
        color: colors.accent.primary,
    },
    logoutBtn: {
        backgroundColor: colors.expenseLight,
        width: 36,
        height: 36,
        borderRadius: borderRadius.sm,
        justifyContent: 'center',
        alignItems: 'center',
    },
    logoutBtnText: {
        fontSize: 16,
        color: colors.expense,
    },

    // Stat Cards
    statsRow: {
        paddingHorizontal: spacing.xl,
        paddingBottom: spacing.lg,
        gap: spacing.md,
    },
    statCard: {
        backgroundColor: colors.bg.card,
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        width: 150,
        borderLeftWidth: 3,
        ...shadows.card,
    },
    statIconWrap: {
        width: 40,
        height: 40,
        borderRadius: borderRadius.md,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    statLabel: {
        ...typography.small,
        color: colors.text.muted,
        marginBottom: spacing.xs,
    },
    statValue: {
        ...typography.h2,
        fontWeight: '800',
    },

    // Charts
    chartCard: {
        backgroundColor: colors.bg.card,
        marginHorizontal: spacing.xl,
        marginBottom: spacing.lg,
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        ...shadows.card,
    },
    sectionTitle: {
        ...typography.h3,
        color: colors.text.primary,
        marginBottom: spacing.md,
    },
    chart: {
        borderRadius: borderRadius.md,
    },

    // Transaction Header + Tabs
    txnHeader: {
        paddingHorizontal: spacing.xl,
        marginBottom: spacing.sm,
    },
    tabRow: {
        flexDirection: 'row',
        backgroundColor: colors.bg.secondary,
        borderRadius: borderRadius.sm,
        padding: 3,
        marginTop: spacing.sm,
    },
    tabBtn: {
        flex: 1,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.sm - 2,
        alignItems: 'center',
    },
    tabBtnActive: {
        backgroundColor: colors.bg.card,
    },
    tabText: {
        ...typography.small,
        color: colors.text.muted,
    },
    tabTextActive: {
        color: colors.accent.primary,
    },

    // Transaction Item
    txnItem: {
        marginHorizontal: spacing.xl,
        backgroundColor: colors.bg.card,
        borderRadius: borderRadius.md,
        marginBottom: spacing.sm,
        overflow: 'hidden',
    },
    txnRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
    },
    txnIcon: {
        width: 40,
        height: 40,
        borderRadius: borderRadius.full,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    txnInfo: {
        flex: 1,
    },
    txnMerchant: {
        ...typography.bodyBold,
        color: colors.text.primary,
    },
    txnDate: {
        ...typography.caption,
        color: colors.text.muted,
        marginTop: 2,
    },
    txnAmountWrap: {
        alignItems: 'flex-end',
    },
    txnAmount: {
        ...typography.bodyBold,
        fontSize: 16,
    },
    chevron: {
        fontSize: 10,
        color: colors.text.muted,
        marginTop: 2,
    },

    // Transaction Details
    txnDetails: {
        backgroundColor: colors.bg.secondary,
        overflow: 'hidden',
        paddingHorizontal: spacing.lg,
    },
    txnDetailGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: spacing.md,
    },
    txnDetailItem: {
        alignItems: 'center',
    },
    txnDetailLabel: {
        ...typography.small,
        color: colors.text.muted,
        marginBottom: spacing.xs,
    },
    txnDetailValue: {
        ...typography.caption,
        color: colors.text.secondary,
    },
    badge: {
        backgroundColor: colors.bg.elevated,
        paddingHorizontal: spacing.sm,
        paddingVertical: 3,
        borderRadius: borderRadius.sm,
    },
    badgeText: {
        ...typography.caption,
        color: colors.text.secondary,
        fontSize: 11,
    },

    // Empty
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: spacing.xxl,
    },
    emptyIconWrap: {
        width: 80,
        height: 80,
        borderRadius: borderRadius.xl,
        backgroundColor: colors.incomeLight,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.xl,
    },
    emptyTitle: {
        ...typography.h1,
        color: colors.text.primary,
        marginBottom: spacing.sm,
        textAlign: 'center',
    },
    emptySubtitle: {
        ...typography.body,
        color: colors.text.secondary,
        textAlign: 'center',
        marginBottom: spacing.xxxl,
        lineHeight: 22,
    },
    syncButtonsRow: {
        flexDirection: 'row',
        gap: spacing.md,
        width: '100%',
    },
    syncButtonPrimary: {
        borderRadius: borderRadius.md,
        paddingVertical: 16,
        alignItems: 'center',
        ...shadows.button,
    },
    syncButtonSecondary: {
        borderRadius: borderRadius.md,
        paddingVertical: 16,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.bg.card,
    },
    syncButtonText: {
        ...typography.bodyBold,
        color: colors.white,
    },
    emptyLogout: {
        marginTop: spacing.xxl,
        paddingVertical: spacing.sm,
    },
    emptyLogoutText: {
        ...typography.body,
        color: colors.text.muted,
        textDecorationLine: 'underline',
    },
    emptyList: {
        padding: spacing.xxxl,
        alignItems: 'center',
    },
    emptyListText: {
        ...typography.body,
        color: colors.text.muted,
    },

    // Sync Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: colors.overlay,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
    },
    modalCard: {
        backgroundColor: colors.bg.card,
        borderRadius: borderRadius.xxl,
        padding: spacing.xxl,
        width: '100%',
        maxWidth: 340,
        alignItems: 'center',
        ...shadows.card,
    },
    syncIconWrap: {
        width: 80,
        height: 80,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    syncSpinner: {
        position: 'absolute',
        width: 80,
        height: 80,
    },
    syncSpinnerInner: {
        width: 80,
        height: 80,
        borderRadius: 40,
        borderWidth: 4,
        borderColor: colors.border,
        borderTopColor: colors.accent.primary,
    },
    syncIconEmoji: {
        fontSize: 28,
    },
    modalTitle: {
        ...typography.h2,
        color: colors.text.primary,
        marginBottom: spacing.sm,
    },
    modalSubtitle: {
        ...typography.body,
        color: colors.text.secondary,
        marginBottom: spacing.lg,
    },
    progressBarBg: {
        width: '100%',
        height: 6,
        backgroundColor: colors.bg.secondary,
        borderRadius: 3,
        overflow: 'hidden',
        marginBottom: spacing.md,
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: colors.accent.primary,
        borderRadius: 3,
    },
    progressStats: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
    },
    progressPercent: {
        ...typography.small,
        color: colors.text.muted,
    },
    progressNew: {
        ...typography.small,
        color: colors.accent.primary,
    },
});

export default HomeScreen;
