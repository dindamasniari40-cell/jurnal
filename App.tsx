
import React from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import AuthPage from './components/auth/AuthPage';
import MainPage from './components/journal/MainPage';

const AppContent: React.FC = () => {
  const { currentUser } = useAuth();
  
  return currentUser ? <MainPage /> : <AuthPage />;
};

const App: React.FC = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;
