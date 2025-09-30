
import React, { useState } from 'react';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';

const AuthPage: React.FC = () => {
  const [isLoginView, setIsLoginView] = useState(true);

  const toggleView = () => setIsLoginView(!isLoginView);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="w-full max-w-md">
        {isLoginView ? (
          <LoginForm onSwitchToRegister={toggleView} />
        ) : (
          <RegisterForm onSwitchToLogin={toggleView} />
        )}
      </div>
    </div>
  );
};

export default AuthPage;
