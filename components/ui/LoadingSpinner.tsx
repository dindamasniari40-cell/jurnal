
import React from 'react';

const LoadingSpinner: React.FC<{ size?: string }> = ({ size = 'h-5 w-5' }) => {
  return (
    <div
      className={`animate-spin rounded-full ${size} border-t-2 border-b-2 border-white`}
    ></div>
  );
};

export default LoadingSpinner;
