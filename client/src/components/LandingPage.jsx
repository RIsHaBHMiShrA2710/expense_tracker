import { Wallet } from "lucide-react";

const LandingPage = ({ onOpenAuth }) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-green-50 to-yellow-50 flex items-center justify-center p-4">
      <div className="text-center max-w-5xl mx-auto">

        <div className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-green-600 via-emerald-600 to-yellow-500 rounded-2xl mb-6 shadow-2xl">
          <Wallet size={40} className="text-white" />
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 mb-4">
          ExpenseTracker
        </h1>

        <p className="text-lg sm:text-xl text-gray-600 mb-8 max-w-2xl mx-auto px-4">
          Take control of your finances and achieve your goals
        </p>

        <button
          onClick={onOpenAuth}
          className="px-8 py-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-bold text-base sm:text-lg rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all transform hover:scale-105 active:scale-95 shadow-xl hover:shadow-2xl"
        >
          Get Started Free
        </button>

        <div className="mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 px-4">

          <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg border border-gray-100 hover:shadow-xl transition-shadow">
            <div className="text-4xl sm:text-5xl mb-4">📱</div>
            <h3 className="font-bold text-gray-900 mb-2 text-base sm:text-lg">Track Expenses</h3>
            <p className="text-gray-600 text-sm sm:text-base">
              Monitor every transaction with ease
            </p>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg border border-gray-100 hover:shadow-xl transition-shadow">
            <div className="text-4xl sm:text-5xl mb-4">📊</div>
            <h3 className="font-bold text-gray-900 mb-2 text-base sm:text-lg">Visualize Data</h3>
            <p className="text-gray-600 text-sm sm:text-base">
              Clear charts and insights
            </p>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg border border-gray-100 hover:shadow-xl transition-shadow sm:col-span-2 lg:col-span-1">
            <div className="text-4xl sm:text-5xl mb-4">🎯</div>
            <h3 className="font-bold text-gray-900 mb-2 text-base sm:text-lg">Reach Goals</h3>
            <p className="text-gray-600 text-sm sm:text-base">
              Set and achieve financial targets
            </p>
          </div>

        </div>
      </div>
    </div>
  );
};

export default LandingPage;
