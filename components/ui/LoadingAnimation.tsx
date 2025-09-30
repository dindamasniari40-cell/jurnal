import React from 'react';

const LoadingAnimation: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-slate-500">
      <div className="flex items-center space-x-2">
        <div className="w-4 h-4 bg-blue-500 rounded-full animate-bounce-delay" style={{ animationDelay: '-0.32s' }}></div>
        <div className="w-4 h-4 bg-blue-500 rounded-full animate-bounce-delay" style={{ animationDelay: '-0.16s' }}></div>
        <div className="w-4 h-4 bg-blue-500 rounded-full animate-bounce-delay"></div>
      </div>
      <p className="mt-4 text-lg">Memuat jurnal refleksi Anda...</p>
    </div>
  );
};

export default LoadingAnimation;
