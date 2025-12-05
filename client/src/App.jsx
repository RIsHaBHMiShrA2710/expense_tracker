import AuthModal from './components/AuthModal';
import HomePage from './components/HomePage';
import LandingPage from './components/LandingPage';
import { useAuth } from './context/authContext';
import { useState } from 'react';

const App = () => {
  const { user, logout } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (!user) {
    return (
      <>
        <LandingPage onOpenAuth={() => setIsModalOpen(true)} />
        <AuthModal 
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => setIsModalOpen(false)}
        />
      </>
    );
  }

  return <HomePage user={user} onLogout={logout} />;
};

export default App;