import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

interface LoginFormProps {
  onSwitchToRegister: () => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onSwitchToRegister }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { login, loading } = useAuth();

  const handleInputChange = (setter: React.Dispatch<React.SetStateAction<string>>) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null); // Clear error on input change
    setter(e.target.value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email || !password) return;
    try {
      await login(email, password);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unknown error occurred.");
      }
      console.error("Login failed", err);
    }
  };

  return (
    <div className="auth-card bg-white p-8 rounded-2xl shadow-lg transition-transform transform hover:scale-105">
      <h2 className="text-2xl font-bold text-center text-slate-800 mb-1">Selamat Datang Kembali</h2>
      <p className="text-center text-slate-500 mb-6">Silakan login untuk melanjutkan</p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="loginEmail" className="block text-sm font-medium text-slate-700">Email</label>
          <input
            type="email"
            id="loginEmail"
            value={email}
            onChange={handleInputChange(setEmail)}
            required
            className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label htmlFor="loginPassword" className="block text-sm font-medium text-slate-700">Password</label>
          <input
            type="password"
            id="loginPassword"
            value={password}
            onChange={handleInputChange(setPassword)}
            required
            className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        {error && <p className="text-red-500 text-sm text-center">{error}</p>}
        <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white font-semibold py-3 rounded-lg hover:bg-blue-700 transition duration-200 flex justify-center items-center">
          {loading ? <LoadingSpinner /> : 'Login'}
        </button>
      </form>
      <p className="text-center text-sm text-slate-600 mt-6">
        Belum punya akun?{' '}
        <button onClick={onSwitchToRegister} className="font-medium text-blue-600 hover:underline">
          Daftar di sini
        </button>
      </p>
    </div>
  );
};

export default LoginForm;