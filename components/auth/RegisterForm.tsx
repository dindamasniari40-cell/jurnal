import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

interface RegisterFormProps {
  onSwitchToLogin: () => void;
}

const RegisterForm: React.FC<RegisterFormProps> = ({ onSwitchToLogin }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'Guru' | 'Kepala Sekolah'>('Guru');
  const [error, setError] = useState<string | null>(null);
  const { register, loading } = useAuth();

  const handleInputChange = (setter: React.Dispatch<React.SetStateAction<string>>) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null); // Clear error on input change
    setter(e.target.value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name || !email || !password) return;
    try {
      await register(name, email, password, role);
      onSwitchToLogin();
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unknown error occurred.");
      }
      console.error("Registration failed", err);
    }
  };

  return (
    <div className="auth-card bg-white p-8 rounded-2xl shadow-lg transition-transform transform hover:scale-105">
      <h2 className="text-2xl font-bold text-center text-slate-800 mb-1">Buat Akun Baru</h2>
      <p className="text-center text-slate-500 mb-6">Isi data di bawah untuk mendaftar</p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="registerName" className="block text-sm font-medium text-slate-700">Nama Lengkap</label>
          <input
            type="text"
            id="registerName"
            value={name}
            onChange={handleInputChange(setName)}
            required
            className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label htmlFor="registerEmail" className="block text-sm font-medium text-slate-700">Email</label>
          <input
            type="email"
            id="registerEmail"
            value={email}
            onChange={handleInputChange(setEmail)}
            required
            className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label htmlFor="registerPassword" className="block text-sm font-medium text-slate-700">Password</label>
          <input
            type="password"
            id="registerPassword"
            value={password}
            onChange={handleInputChange(setPassword)}
            required
            className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Peran Anda</label>
          <div className="mt-2 flex items-center space-x-4">
            <label className="flex items-center">
              <input
                type="radio"
                name="role"
                value="Guru"
                checked={role === 'Guru'}
                onChange={() => setRole('Guru')}
                className="form-radio h-4 w-4 text-blue-600"
              />
              <span className="ml-2 text-slate-700">Guru</span>
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                name="role"
                value="Kepala Sekolah"
                checked={role === 'Kepala Sekolah'}
                onChange={() => setRole('Kepala Sekolah')}
                className="form-radio h-4 w-4 text-blue-600"
              />
              <span className="ml-2 text-slate-700">Kepala Sekolah</span>
            </label>
          </div>
        </div>
        {error && <p className="text-red-500 text-sm text-center">{error}</p>}
        <button type="submit" disabled={loading} className="w-full bg-green-600 text-white font-semibold py-3 rounded-lg hover:bg-green-700 transition duration-200 flex justify-center items-center">
          {loading ? <LoadingSpinner /> : 'Daftar'}
        </button>
      </form>
      <p className="text-center text-sm text-slate-600 mt-6">
        Sudah punya akun?{' '}
        <button onClick={onSwitchToLogin} className="font-medium text-blue-600 hover:underline">
          Login di sini
        </button>
      </p>
    </div>
  );
};

export default RegisterForm;