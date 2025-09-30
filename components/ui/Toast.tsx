
import React from 'react';

interface ToastProps {
  message: string;
  isError?: boolean;
}

const Toast: React.FC<ToastProps> = ({ message, isError = false }) => {
  const bgColor = isError ? 'bg-red-500' : 'bg-gray-800';
  
  return (
    <div className={`toast show ${bgColor} text-white text-center rounded-lg px-6 py-3 shadow-lg animate-fade-in-out`}>
      {message}
    </div>
  );
};

export default Toast;
