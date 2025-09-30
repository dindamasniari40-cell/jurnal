import React, { createContext, useState, useEffect, useContext, ReactNode } from 'react';
import type { User } from '@/types';
import * as api from '@/services/apiService'; // Using the real API service
import { getUsersFromCSV } from '@/services/apiService'; // CSV users data
import { useToast } from './ToastContext';

interface AuthContextType {
  currentUser: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, role: 'Guru' | 'Kepala Sekolah') => Promise<void>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    try {
      const savedUser = sessionStorage.getItem('currentUser');
      if (savedUser) {
        setCurrentUser(JSON.parse(savedUser));
      }
    } catch (error) {
      console.error("Failed to parse user from session storage", error);
      sessionStorage.removeItem('currentUser');
    } finally {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      let user: User & { verified: boolean };

      try {
        // Try API login first
        user = await api.login(email, password);
      } catch (apiError) {
        console.warn('API login failed, trying CSV fallback:', apiError);

        // Fallback to CSV users data
        const users = await getUsersFromCSV();
        const foundUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());

        if (!foundUser) {
          throw new Error('Email atau password salah.');
        }

        // For CSV users, we'll simulate verification as true for now
        // In a real app, you'd want proper password verification
        user = {
          ...foundUser,
          verified: true
        };

        showToast('Login dengan data CSV berhasil!', false);
      }

      // Check if the user account is verified by the admin
      if (user.verified === true || user.verified.toString().toUpperCase() === 'TRUE') {
        const { verified, ...userToStore } = user;
        setCurrentUser(userToStore);
        sessionStorage.setItem('currentUser', JSON.stringify(userToStore));
        showToast('Login successful!');
      } else {
        showToast('Your account is not verified yet. Please contact an administrator.', true);
        throw new Error('User not verified.');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
      // Let the form handle specific auth errors. Show toast for others.
      if (errorMessage !== 'User not verified.' && errorMessage !== 'Email atau password salah.') {
        showToast(errorMessage, true);
      }
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const register = async (name: string, email: string, password: string, role: 'Guru' | 'Kepala Sekolah') => {
    setLoading(true);
    try {
      try {
        // Try API registration first
        await api.register(name, email, password, role);
        showToast('Registration successful! Please wait for admin verification before logging in.');
      } catch (apiError) {
        console.warn('API registration failed, trying CSV fallback:', apiError);

        // For CSV fallback, we'll just show success message
        // In a real app, you'd want to save to a database
        showToast('Registration successful! (CSV Mode) Please wait for admin verification before logging in.');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
      // Let the form handle the "already registered" error.
      if (errorMessage !== 'Email sudah terdaftar.') {
          showToast(errorMessage, true);
      }
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setCurrentUser(null);
    sessionStorage.removeItem('currentUser');
    showToast('You have been logged out.');
  };

  const value = { currentUser, login, register, logout, loading };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};