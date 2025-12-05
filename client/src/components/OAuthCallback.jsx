import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wallet } from 'lucide-react';

/**
 * Optional: OAuth Callback Loading Component
 * Use this if you want a dedicated callback route
 * Otherwise, the authContext handles it automatically
 */
const OAuthCallback = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const handleCallback = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const error = urlParams.get('error');

      if (error) {
        // Handle error - redirect to home with error message
        console.error('OAuth error:', error);
        navigate('/?error=' + encodeURIComponent(error));
        return;
      }

      // The authContext will handle the token exchange
      // Just wait a moment then redirect to home
      setTimeout(() => {
        navigate('/');
      }, 1000);
    };

    handleCallback();
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-green-50 to-yellow-50 flex items-center justify-center">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-green-600 via-emerald-600 to-yellow-500 rounded-2xl mb-6 shadow-2xl animate-pulse">
          <Wallet size={40} className="text-white" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Completing Sign In...
        </h2>
        <p className="text-gray-600">
          Please wait while we log you in
        </p>
      </div>
    </div>
  );
};

export default OAuthCallback;