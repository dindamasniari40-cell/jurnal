import React, { useState, useEffect, useMemo } from 'react';

interface MeditationSpaceProps {
  isVisible: boolean;
  onClose: () => void;
}

const affirmations = [
  "Setiap napas membawa ketenangan.",
  "Saya hadir sepenuhnya di saat ini.",
  "Saya melepaskan semua ketegangan.",
  "Ketenangan ada di dalam diri saya.",
  "Hari ini saya memilih damai.",
  "Saya bersyukur atas momen hening ini.",
  "Pikiran saya jernih dan fokus.",
];

const MeditationSpace: React.FC<MeditationSpaceProps> = ({ isVisible, onClose }) => {
  const [duration, setDuration] = useState<number>(300); // Default 5 minutes
  const [timeLeft, setTimeLeft] = useState<number>(duration);
  const [isActive, setIsActive] = useState<boolean>(false);

  const randomAffirmation = useMemo(() => {
    return affirmations[Math.floor(Math.random() * affirmations.length)];
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible) {
      setIsActive(false);
      setTimeLeft(duration);
    }
  }, [isVisible, duration]);

  useEffect(() => {
    // FIX: Use ReturnType<typeof setInterval> for the interval ID type, which is browser-compatible and corrects the 'NodeJS' namespace error.
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      setIsActive(false);
      // Optional: Play a sound or show a completion message
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, timeLeft]);
  
  const handleDurationChange = (newDuration: number) => {
    if (isActive) return;
    setDuration(newDuration);
    setTimeLeft(newDuration);
  }

  const toggleTimer = () => {
    if (timeLeft > 0) {
      setIsActive(!isActive);
    }
  };
  
  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(duration);
  }

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
  };

  if (!isVisible) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-80 backdrop-blur-sm z-50 flex items-center justify-center" aria-modal="true" role="dialog">
      <div className="relative w-full h-full flex flex-col items-center justify-center p-4 text-white text-center bg-gradient-to-br from-slate-800 to-gray-900">
        <button onClick={onClose} className="absolute top-6 right-6 text-gray-400 hover:text-white transition-colors text-3xl font-bold" aria-label="Tutup Ruang Meditasi">&times;</button>
        
        <div className="mb-8">
            <p className="text-lg italic text-gray-300">"{randomAffirmation}"</p>
        </div>

        <div className="relative flex items-center justify-center w-64 h-64 md:w-80 md:h-80">
            <div className="absolute inset-0 bg-slate-700 rounded-full animate-pulse-slow"></div>
            <div className="absolute inset-2 bg-slate-800 rounded-full"></div>
            <div className="relative z-10">
                <h1 className="text-5xl md:text-7xl font-mono tracking-widest">{formatTime(timeLeft)}</h1>
            </div>
        </div>
        
        <div className="mt-10">
            {!isActive && timeLeft === duration ? (
                 <div className="flex space-x-4 mb-6">
                    <button onClick={() => handleDurationChange(60)} className={`px-4 py-2 rounded-lg ${duration === 60 ? 'bg-blue-500' : 'bg-slate-700'} hover:bg-blue-600 transition`}>1 Menit</button>
                    <button onClick={() => handleDurationChange(300)} className={`px-4 py-2 rounded-lg ${duration === 300 ? 'bg-blue-500' : 'bg-slate-700'} hover:bg-blue-600 transition`}>5 Menit</button>
                    <button onClick={() => handleDurationChange(600)} className={`px-4 py-2 rounded-lg ${duration === 600 ? 'bg-blue-500' : 'bg-slate-700'} hover:bg-blue-600 transition`}>10 Menit</button>
                 </div>
            ) : null}

            <div className="flex items-center space-x-4">
                <button onClick={toggleTimer} className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-8 rounded-full transition-transform transform hover:scale-105 min-w-[120px]">
                  {isActive ? 'Jeda' : timeLeft === 0 ? 'Selesai' : 'Mulai'}
                </button>
                 <button onClick={resetTimer} className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-8 rounded-full transition-transform transform hover:scale-105">
                  Atur Ulang
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default MeditationSpace;