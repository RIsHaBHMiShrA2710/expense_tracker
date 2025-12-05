import React, { useState, useEffect, useCallback } from "react";
import { 
  LogOut, Wallet, TrendingUp, TrendingDown, PieChart as PieIcon, 
  Activity, RefreshCw, Calendar, ArrowUpRight, ArrowDownRight, DollarSign,
  ChevronDown, ChevronUp, Filter, Search, CheckCircle
} from "lucide-react";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell 
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";

const HomePage = ({ user, onLogout }) => {
  const [loading, setLoading] = useState(false); // Global loading for initial fetch
  const [dataLoaded, setDataLoaded] = useState(false);
  const [transactions, setTransactions] = useState([]);
  
  // Sync State
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [syncProgress, setSyncProgress] = useState({ total: 0, processed: 0, newTransactions: 0, running: false });
  const [isSyncing, setIsSyncing] = useState(false);

  // List View State
  const [activeTab, setActiveTab] = useState("ALL");
  const [expandedTxnId, setExpandedTxnId] = useState(null);

  const COLORS = ['#10B981', '#F59E0B', '#EF4444', '#6366F1', '#8B5CF6'];

  // --- API Functions ---

  const getToken = () => localStorage.getItem("token");

  const fetchTransactions = useCallback(async () => {
    try {
      const token = getToken();
      if (!token) return;

      const response = await fetch("http://localhost:8080/api/transactions", {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        // Sort: Newest first
        const sorted = data.sort((a, b) => new Date(b.transactionDate) - new Date(a.transactionDate));
        setTransactions(sorted);
      }
    } catch (error) {
      console.error("Failed to fetch transactions", error);
    } finally {
      setDataLoaded(true);
    }
  }, []);

  // Initial Fetch on Mount
  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const startSync = async (timeRange) => {
    try {
      setIsSyncing(true);
      setShowSyncModal(true);
      setSyncProgress({ total: 0, processed: 0, newTransactions: 0, running: true });

      const token = getToken();

      // 1. Trigger Backend Sync
      await fetch(`http://localhost:8080/api/sync?timeRange=${timeRange}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });

      // 2. Start Polling Status
      pollStatus();

    } catch (error) {
      console.error("Sync start failed", error);
      setIsSyncing(false);
      setShowSyncModal(false);
    }
  };

  const pollStatus = async () => {
    const token = getToken();
    const interval = setInterval(async () => {
      try {
        const res = await fetch("http://localhost:8080/api/sync/status", {
          headers: { Authorization: `Bearer ${token}` }
        });
        const status = await res.json();
        setSyncProgress(status);

        // Stop polling when running becomes false
        if (!status.running) {
          clearInterval(interval);
          setIsSyncing(false);
          
          // Small delay to show "Complete" state
          setTimeout(() => {
            setShowSyncModal(false);
            fetchTransactions(); // Refresh data
          }, 2000);
        }
      } catch (e) {
        console.error("Polling error", e);
        clearInterval(interval);
        setIsSyncing(false);
        setShowSyncModal(false);
      }
    }, 1000); // Poll every 1 second
  };

  // --- Data Calculations ---

  const calculateStats = () => {
    let income = 0;
    let expense = 0;
    transactions.forEach(t => {
      // HDFC Logic: Credits (negative in DB) are Income, Debits (positive) are Expense
      if (t.amount < 0) income += Math.abs(t.amount);
      else expense += t.amount;
    });
    return { income, expense, balance: income - expense };
  };

  const getChartData = () => {
    // Aggregate by Date for Area Chart
    const grouped = {};
    // Reverse logic for chronological order in chart
    const chronological = [...transactions].sort((a, b) => new Date(a.transactionDate) - new Date(b.transactionDate));
    
    chronological.forEach(t => {
      const date = new Date(t.transactionDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (!grouped[date]) grouped[date] = { date, income: 0, expense: 0 };
      
      if (t.amount < 0) grouped[date].income += Math.abs(t.amount);
      else grouped[date].expense += t.amount;
    });
    // Return last 15 data points
    return Object.values(grouped).slice(-15);
  };

  const getMerchantData = () => {
    const grouped = {};
    transactions.filter(t => t.amount > 0).forEach(t => {
      const name = t.merchant || "Unknown";
      if (!grouped[name]) grouped[name] = 0;
      grouped[name] += t.amount;
    });
    return Object.entries(grouped)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  };

  const getFilteredList = () => {
    if (activeTab === "INCOME") return transactions.filter(t => t.amount < 0);
    if (activeTab === "EXPENSE") return transactions.filter(t => t.amount > 0);
    return transactions;
  };

  const stats = calculateStats();
  const chartData = getChartData();
  const merchantData = getMerchantData();
  const filteredList = getFilteredList();

  // --- Render Functions ---

  // 1. Loading State (Initial)
  if (!dataLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center animate-pulse">
          <div className="w-16 h-16 bg-green-200 rounded-full mb-4"></div>
          <div className="h-4 w-48 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  // 2. Empty State (No Transactions)
  if (transactions.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 relative">
        <SyncModal show={showSyncModal} progress={syncProgress} isSyncing={isSyncing} />
        
        <div className="absolute top-6 right-6">
          <button onClick={onLogout} className="flex items-center space-x-2 text-gray-500 hover:text-red-500 transition-colors">
             <LogOut size={20} /> <span>Logout</span>
          </button>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="max-w-xl w-full text-center"
        >
          <div className="bg-white p-10 rounded-3xl shadow-xl border border-gray-100">
            <div className="w-20 h-20 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Wallet size={40} className="text-green-600" />
            </div>
            
            <h1 className="text-3xl font-bold text-gray-900 mb-3">
              Welcome, {user?.name?.split(" ")[0] || "User"}!
            </h1>
            <p className="text-gray-500 text-lg mb-8">
              Your dashboard is looking a bit empty. Sync your HDFC UPI alerts to analyze your spending instantly.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button 
                onClick={() => startSync("1M")}
                className="flex items-center justify-center gap-2 px-6 py-4 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-transform active:scale-95 shadow-lg shadow-green-200"
              >
                <Calendar size={20} />
                Sync Last Month
              </button>
              
              <button 
                onClick={() => startSync("1Y")}
                className="flex items-center justify-center gap-2 px-6 py-4 bg-white text-gray-700 border-2 border-gray-200 rounded-xl font-bold hover:border-green-500 hover:text-green-600 transition-all"
              >
                <RefreshCw size={20} />
                Sync Last Year
              </button>
            </div>
          </div>
          <p className="mt-6 text-sm text-gray-400">
            Securely fetching from <span className="font-medium text-gray-500">alerts@hdfcbank.net</span>
          </p>
        </motion.div>
      </div>
    );
  }

  // 3. Main Dashboard
  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-800 pb-20">
      
      <SyncModal show={showSyncModal} progress={syncProgress} isSyncing={isSyncing} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Top Header */}
        <header className="flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-700 rounded-2xl shadow-lg shadow-green-200">
              <Wallet className="text-white w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">ExpenseTracker</h1>
              <p className="text-gray-500 text-sm">Overview for {user?.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex bg-white rounded-xl p-1 shadow-sm border border-gray-200">
              <button 
                onClick={() => startSync("1M")}
                disabled={isSyncing}
                className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-lg transition-colors flex items-center gap-2"
              >
                <Calendar size={16} /> Month
              </button>
              <div className="w-px bg-gray-200 my-2"></div>
              <button 
                onClick={() => startSync("1Y")}
                disabled={isSyncing}
                className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-lg transition-colors"
              >
                Year
              </button>
            </div>
            <button onClick={onLogout} className="p-3 bg-white text-red-500 rounded-xl hover:bg-red-50 transition-colors border border-gray-200 shadow-sm">
              <LogOut size={20} />
            </button>
          </div>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <StatCard 
            title="Total Balance" 
            value={`₹${stats.balance.toLocaleString()}`} 
            icon={<DollarSign size={24} className="text-blue-600" />} 
            color="blue"
          />
          <StatCard 
            title="Total Income" 
            value={`₹${stats.income.toLocaleString()}`} 
            icon={<TrendingUp size={24} className="text-emerald-600" />} 
            color="emerald"
          />
          <StatCard 
            title="Total Expenses" 
            value={`₹${stats.expense.toLocaleString()}`} 
            icon={<TrendingDown size={24} className="text-red-600" />} 
            color="red"
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
          {/* Area Chart */}
          <div className="lg:col-span-2 bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2">
              <Activity size={20} className="text-green-600"/> Spending Trend
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EF4444" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} />
                  <Tooltip 
                    contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'}} 
                    formatter={(value) => `₹${value.toLocaleString()}`}
                  />
                  <Area type="monotone" dataKey="income" stroke="#10B981" strokeWidth={3} fillOpacity={1} fill="url(#colorIncome)" />
                  <Area type="monotone" dataKey="expense" stroke="#EF4444" strokeWidth={3} fillOpacity={1} fill="url(#colorExpense)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Pie Chart */}
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2">
              <PieIcon size={20} className="text-purple-600"/> Top Merchants
            </h3>
            <div className="h-48 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={merchantData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {merchantData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 space-y-3">
              {merchantData.map((item, index) => (
                <div key={index} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                    <span className="text-gray-600 truncate max-w-[120px]">{item.name}</span>
                  </div>
                  <span className="font-bold text-gray-900">₹{item.value.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Transaction List */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h3 className="text-xl font-bold text-gray-800">Transactions</h3>
            
            <div className="flex bg-gray-100 p-1 rounded-xl">
              {['ALL', 'INCOME', 'EXPENSE'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                    activeTab === tab 
                    ? 'bg-white text-gray-900 shadow-sm' 
                    : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-gray-100">
            {filteredList.map((txn) => (
              <div key={txn.id} className="group">
                <div 
                  className="p-4 hover:bg-gray-50 cursor-pointer transition-colors flex items-center justify-between"
                  onClick={() => setExpandedTxnId(expandedTxnId === txn.id ? null : txn.id)}
                >
                  <div className="flex items-center gap-4">
                    <div className={`p-2.5 rounded-full ${txn.amount > 0 ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                      {txn.amount > 0 ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900">{txn.merchant}</p>
                      <p className="text-xs text-gray-500">{new Date(txn.transactionDate).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`text-base font-bold ${txn.amount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {txn.amount > 0 ? '-' : '+'}₹{Math.abs(txn.amount).toLocaleString()}
                    </span>
                    {expandedTxnId === txn.id ? <ChevronUp size={18} className="text-gray-400"/> : <ChevronDown size={18} className="text-gray-400"/>}
                  </div>
                </div>
                
                <AnimatePresence>
                  {expandedTxnId === txn.id && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="bg-gray-50 px-4 overflow-hidden"
                    >
                      <div className="py-4 pl-14 grid grid-cols-2 gap-4 text-xs text-gray-600">
                        <div>
                          <p className="font-semibold text-gray-400 uppercase mb-1">Category</p>
                          <span className="px-2 py-1 bg-gray-200 rounded text-gray-700">{txn.category || "General"}</span>
                        </div>
                        <div>
                          <p className="font-semibold text-gray-400 uppercase mb-1">Date & Time</p>
                          <p>{new Date(txn.transactionDate).toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="font-semibold text-gray-400 uppercase mb-1">Source</p>
                          <p>{txn.source}</p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
            
            {filteredList.length === 0 && (
              <div className="p-8 text-center text-gray-400 text-sm">
                No transactions found.
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

// --- Helper Components ---

const StatCard = ({ title, value, icon, color }) => (
  <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
    <div className="flex justify-between items-start mb-4">
      <div className={`p-3 rounded-2xl bg-${color}-50 text-${color}-600`}>
        {icon}
      </div>
    </div>
    <h3 className="text-gray-500 text-xs font-bold uppercase tracking-wide mb-1">{title}</h3>
    <p className="text-2xl font-bold text-gray-900">{value}</p>
  </div>
);

const SyncModal = ({ show, progress, isSyncing }) => {
  let statusText = "Initializing...";
  let percent = 0;

  if (isSyncing && progress.total === 0) {
    statusText = "Scanning Inbox...";
    percent = 100; // Indeterminate
  } else if (progress.total > 0) {
    statusText = `Processing ${progress.processed} of ${progress.total}`;
    percent = (progress.processed / progress.total) * 100;
  } else if (!isSyncing) {
    statusText = "Sync Complete!";
    percent = 100;
  }

  return (
    <AnimatePresence>
      {show && (
        <motion.div 
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        >
          <motion.div 
            initial={{ scale: 0.95 }} animate={{ scale: 1 }}
            className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl text-center"
          >
            <div className="relative w-20 h-20 mx-auto mb-6">
              <motion.div 
                animate={{ rotate: isSyncing ? 360 : 0 }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                className={`w-full h-full border-4 rounded-full ${isSyncing ? 'border-green-100 border-t-green-600' : 'border-green-500'}`}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                {isSyncing ? <RefreshCw className="text-green-600" size={28} /> : <CheckCircle className="text-green-600" size={32} />}
              </div>
            </div>
            
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              {isSyncing ? "Syncing Transactions" : "All Caught Up!"}
            </h3>
            <p className="text-gray-500 text-sm mb-6">{statusText}</p>
            
            <div className="bg-gray-100 rounded-full h-2 overflow-hidden mb-4">
              <motion.div 
                className="h-full bg-green-500"
                initial={{ width: 0 }}
                animate={{ width: `${percent}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
            
            {progress.total > 0 && (
               <div className="flex justify-between text-xs font-bold text-gray-500">
                <span>{Math.round(percent)}%</span>
                <span className="text-green-600">+{progress.newTransactions} New</span>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default HomePage;