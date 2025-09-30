
import React, { useState, useEffect, useCallback } from 'react';
import type { JournalEntry, User } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import * as api from '@/services/apiService';
import { getJournalsFromCSV } from '@/services/apiService';
import JournalForm from './JournalForm';
import JournalList from './JournalList';
import MeditationSpace from '@/components/meditation/MeditationSpace';
import { useToast } from '@/contexts/ToastContext';

// Google Sheets CSV URLs
const JOURNAL_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSpJw6rEPKCVaSuBfUSO8pCwgJfli-iZJ4mcUFx7egCbggbZbdyGBwI1fSoxqkUdM6C0X3u1GwTGOQ-/pub?gid=1670638265&single=true&output=csv';
const USERS_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSpJw6rEPKCVaSuBfUSO8pCwgJfli-iZJ4mcUFx7egCbggbZbdyGBwI1fSoxqkUdM6C0X3u1GwTGOQ-/pub?gid=0&single=true&output=csv';
const SUBJECTS_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSpJw6rEPKCVaSuBfUSO8pCwgJfli-iZJ4mcUFx7egCbggbZbdyGBwI1fSoxqkUdM6C0X3u1GwTGOQ-/pub?gid=1915778143&single=true&output=csv';
const CLASSES_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSpJw6rEPKCVaSuBfUSO8pCwgJfli-iZJ4mcUFx7egCbggbZbdyGBwI1fSoxqkUdM6C0X3u1GwTGOQ-/pub?gid=1841971827&single=true&output=csv';

// Tab Navigation Component
const TabNavigation: React.FC<{
  activeTab: 'isi' | 'riwayat';
  onTabChange: (tab: 'isi' | 'riwayat') => void;
  isPrincipal: boolean;
  journalCount: number;
}> = ({ activeTab, onTabChange, isPrincipal, journalCount }) => {
  const theme = isPrincipal
    ? {
        bg: 'bg-white/90 backdrop-blur-sm',
        border: 'border-blue-200',
        activeText: 'text-blue-700',
        activeBorder: 'border-blue-500',
        hoverBg: 'hover:bg-blue-50',
        badgeActive: 'bg-blue-100 text-blue-700',
        badgeInactive: 'bg-slate-100 text-slate-600'
      }
    : {
        bg: 'bg-white/90 backdrop-blur-sm',
        border: 'border-green-200',
        activeText: 'text-green-700',
        activeBorder: 'border-green-500',
        hoverBg: 'hover:bg-green-50',
        badgeActive: 'bg-green-100 text-green-700',
        badgeInactive: 'bg-slate-100 text-slate-600'
      };

  return (
    <div className={`${theme.bg} rounded-xl shadow-lg ${theme.border} border-2 mb-6`}>
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => onTabChange('isi')}
          className={`flex-1 px-6 py-4 text-sm font-medium transition-all duration-200 relative flex items-center justify-center ${
            activeTab === 'isi'
              ? `${theme.activeText} ${theme.activeBorder} border-b-2`
              : `text-slate-600 hover:${theme.activeText} ${theme.hoverBg}`
          }`}
          title="Isi Jurnal (Ctrl+1)"
        >
          <span className="mr-2 text-lg">📝</span>
          <span className="font-semibold">Isi Jurnal</span>
          {activeTab === 'isi' && (
            <div className={`absolute bottom-0 left-0 right-0 h-1 ${theme.activeBorder.replace('border-', 'bg-')} rounded-t-lg`}></div>
          )}
        </button>
        <button
          onClick={() => onTabChange('riwayat')}
          className={`flex-1 px-6 py-4 text-sm font-medium transition-all duration-200 relative flex items-center justify-center ${
            activeTab === 'riwayat'
              ? `${theme.activeText} ${theme.activeBorder} border-b-2`
              : `text-slate-600 hover:${theme.activeText} ${theme.hoverBg}`
          }`}
          title={`Riwayat Jurnal (${journalCount} jurnal) (Ctrl+2)`}
        >
          <span className="mr-2 text-lg">📚</span>
          <span className="font-semibold">Riwayat Jurnal</span>
          {journalCount > 0 && (
            <span className={`ml-2 px-2 py-1 text-xs rounded-full font-medium ${
              activeTab === 'riwayat'
                ? theme.badgeActive
                : theme.badgeInactive
            }`}>
              {journalCount}
            </span>
          )}
          {activeTab === 'riwayat' && (
            <div className={`absolute bottom-0 left-0 right-0 h-1 ${theme.activeBorder.replace('border-', 'bg-')} rounded-t-lg`}></div>
          )}
        </button>
      </div>
    </div>
  );
};

const MainPage: React.FC = () => {
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMeditationVisible, setIsMeditationVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'isi' | 'riwayat'>('isi');
  const { currentUser, logout } = useAuth();
  const { showToast } = useToast();

  const fetchJournals = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);

    try {
      console.log('Starting journal fetch for user:', currentUser.email, 'role:', currentUser.role);

      let fetchedJournals: JournalEntry[] = [];

      // Always try CSV first since it's the main data source
      try {
        console.log('Fetching from CSV...');
        fetchedJournals = await getJournalsFromCSV();

        if (fetchedJournals.length > 0) {
          showToast(`Data CSV berhasil dimuat! (${fetchedJournals.length} jurnal)`, false);
        } else {
          showToast('Data CSV kosong atau tidak valid', true);
        }
      } catch (csvError) {
        console.error('CSV fetch failed:', csvError);

        // Try API as fallback
        try {
          console.log('CSV failed, trying API fallback...');
          if (currentUser.role === 'Kepala Sekolah') {
            fetchedJournals = await api.getAllJournals();
          } else {
            fetchedJournals = await api.getJournals(currentUser.email);
          }
          showToast('Data dari API berhasil dimuat!', false);
        } catch (apiError) {
          console.error('Both CSV and API failed:', apiError);
          throw new Error('Gagal mengambil data dari semua sumber');
        }
      }

      // Filter journals based on user role (only for CSV data)
      if (currentUser.role !== 'Kepala Sekolah') {
        fetchedJournals = fetchedJournals.filter(j => j.userEmail === currentUser.email);
      }

      // Debug logging untuk memastikan data diterima
      console.log('Final filtered journals:', fetchedJournals.length);
      console.log('Sample journal:', fetchedJournals[0]);
      console.log('Current user role:', currentUser.role);

      fetchedJournals.sort((a, b) => new Date(b.submitDate).getTime() - new Date(a.submitDate).getTime());
      setJournals(fetchedJournals);

      console.log('Journals loaded successfully:', fetchedJournals.length);
    } catch (error) {
      console.error('Error in fetchJournals:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      showToast(`Gagal memuat jurnal: ${errorMessage}`, true);
      setJournals([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  }, [currentUser, showToast]);

  useEffect(() => {
    fetchJournals();
  }, [fetchJournals]);

  // Keyboard navigation for tabs
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey) {
        switch (event.key) {
          case '1':
            event.preventDefault();
            setActiveTab('isi');
            break;
          case '2':
            event.preventDefault();
            setActiveTab('riwayat');
            break;
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleJournalSaved = () => {
    fetchJournals();
    // Auto switch to riwayat tab after saving journal
    setActiveTab('riwayat');
    showToast('Jurnal berhasil disimpan! ✅');
  };
  
  const handleJournalDeleted = (journalId: string) => {
    setJournals(prev => prev.filter(j => j.id !== journalId));
  };
  
  const handleFeedbackUpdated = (journalId: string, feedback: string) => {
    setJournals(prev => prev.map(j => j.id === journalId ? { ...j, feedback } : j));
  };

  if (!currentUser) {
    return null; // Or a loading/redirect component
  }
  
  const isPrincipal = currentUser.role === 'Kepala Sekolah';

  // Calculate statistics for principal dashboard
  const totalJournals = journals.length;
  const journalsWithFeedback = journals.filter(j => j.feedback).length;
  const teachers = [...new Set(journals.map(j => j.userName))].length;
  const recentJournals = journals.filter(j => {
    const journalDate = new Date(j.submitDate);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return journalDate >= weekAgo;
  }).length;

  return (
    <React.Fragment>
      <div className={`min-h-screen ${
        isPrincipal
          ? 'bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50'
          : 'bg-gradient-to-br from-slate-50 via-blue-50 to-green-50'
      }`}>
        <div className="container mx-auto p-4 md:p-8">
          {/* Principal Header */}
          {isPrincipal && (
            <header className="text-center mb-8 md:mb-12 pb-8">
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-lg border border-blue-200">
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="bg-blue-100 p-3 rounded-full">
                      <svg className="h-8 w-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    </div>
                    <div className="text-left">
                      <h1 className="text-3xl md:text-4xl font-bold text-blue-900">
                        🏫 Dasbor Kepala Sekolah
                      </h1>
                      <p className="mt-2 text-md md:text-lg text-blue-700">
                        Tinjau dan Berikan Umpan Balik Refleksi Guru
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex items-center space-x-4">
                    <div className="text-right">
                      <p className="text-sm text-blue-700">
                        Selamat datang, <strong className="text-blue-900">{currentUser.name}</strong>!
                      </p>
                      <p className="text-xs font-semibold rounded-full px-3 py-1 inline-block bg-blue-200 text-blue-800">
                        👑 {currentUser.role}
                      </p>
                      <button onClick={logout} className="text-sm text-blue-600 hover:text-blue-800 hover:underline ml-2 font-medium">
                        Logout
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </header>
          )}

          {/* Teacher Header */}
          {!isPrincipal && (
            <header className="text-center mb-8 md:mb-12">
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-green-200">
                <div className="flex justify-between items-center">
                  <div></div>
                  <div className="flex-grow">
                    <h1 className="text-3xl md:text-4xl font-bold text-slate-800">
                      📖 Jurnal CERMIN DIGITAL
                    </h1>
                    <p className="mt-2 text-md md:text-lg text-slate-600">
                      Cermati, Evaluasi, Refleksi Mandiri secara Inovatif dan Nyata
                    </p>
                  </div>
                  <div className="text-right flex items-center space-x-4">
                    <div className="text-right">
                      <p className="text-sm text-slate-600">
                        Selamat datang, <strong className="text-slate-800">{currentUser.name}</strong>!
                      </p>
                      <p className="text-xs font-semibold rounded-full px-3 py-1 inline-block bg-green-100 text-green-800">
                        👨‍🏫 {currentUser.role}
                      </p>
                      <button onClick={logout} className="text-sm text-slate-600 hover:text-slate-800 hover:underline ml-2 font-medium">
                        Logout
                      </button>
                    </div>
                    <button
                      onClick={() => setIsMeditationVisible(true)}
                      className="bg-gradient-to-r from-blue-500 to-purple-500 text-white p-3 rounded-full hover:from-blue-600 hover:to-purple-600 transition-all transform hover:scale-105 shadow-lg"
                      aria-label="Buka Ruang Meditasi"
                      title="Buka Ruang Meditasi"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </header>
          )}

          {/* Principal Dashboard */}
          {isPrincipal && (
            <div className="mb-8">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-blue-500">
                  <div className="flex items-center">
                    <div className="p-3 bg-blue-100 rounded-full">
                      <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-slate-600">Total Jurnal</p>
                      <p className="text-2xl font-bold text-slate-900">{totalJournals}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-green-500">
                  <div className="flex items-center">
                    <div className="p-3 bg-green-100 rounded-full">
                      <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-slate-600">Dengan Feedback</p>
                      <p className="text-2xl font-bold text-slate-900">{journalsWithFeedback}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-purple-500">
                  <div className="flex items-center">
                    <div className="p-3 bg-purple-100 rounded-full">
                      <svg className="h-6 w-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                      </svg>
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-slate-600">Total Guru</p>
                      <p className="text-2xl font-bold text-slate-900">{teachers}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-orange-500">
                  <div className="flex items-center">
                    <div className="p-3 bg-orange-100 rounded-full">
                      <svg className="h-6 w-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-slate-600">Jurnal Minggu Ini</p>
                      <p className="text-2xl font-bold text-slate-900">{recentJournals}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <main className="space-y-6">
            {/* Layout Info Banner */}
            <div className={`p-3 rounded-lg border ${
              isPrincipal
                ? 'bg-blue-50 border-blue-200'
                : 'bg-green-50 border-green-200'
            }`}>
              <div className={`text-sm flex items-center ${
                isPrincipal ? 'text-blue-700' : 'text-green-700'
              }`}>
                <span className="mr-2">📐</span>
                <span className="font-medium">Layout 1 Kolom Aktif</span>
                <span className={`ml-2 px-2 py-1 text-xs rounded-full font-medium ${
                  isPrincipal ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                }`}>
                  Tab-Based
                </span>
                <span className={`ml-2 px-2 py-1 text-xs rounded-full font-medium ${
                  isPrincipal ? 'bg-purple-100 text-purple-800' : 'bg-teal-100 text-teal-800'
                }`}>
                  CSV Users
                </span>
              </div>
            </div>
            {/* Data Source Banner */}
            <div className={`p-3 rounded-lg border ${
              isPrincipal
                ? 'bg-blue-50 border-blue-200'
                : 'bg-green-50 border-green-200'
            }`}>
              <div className={`text-sm flex items-center justify-between ${
                isPrincipal ? 'text-blue-700' : 'text-green-700'
              }`}>
                <div className="flex items-center">
                  <span className="mr-2">📊</span>
                  <span className="font-medium">Data dari Google Sheets CSV</span>
                  <span className={`ml-2 px-2 py-1 text-xs rounded-full font-medium ${
                    isPrincipal ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                  }`}>
                    {loading ? 'Memuat...' : 'Live Data'}
                  </span>
                </div>
                <div className="text-xs flex items-center space-x-3">
                  <span className="font-medium">
                    {loading ? 'Mengambil data...' : `${journals.length} jurnal dimuat`}
                  </span>
                  <span className="text-slate-500">•</span>
                  <button
                    onClick={async () => {
                      try {
                        setLoading(true);
                        const csvJournals = await getJournalsFromCSV();
                        const filteredJournals = isPrincipal
                          ? csvJournals
                          : csvJournals.filter(j => j.userEmail === currentUser?.email);
                        filteredJournals.sort((a, b) => new Date(b.submitDate).getTime() - new Date(a.submitDate).getTime());
                        setJournals(filteredJournals);
                        showToast(`Data CSV berhasil diperbarui! (${filteredJournals.length} jurnal)`, false);
                      } catch (error) {
                        showToast(`Gagal memperbarui data CSV: ${error}`, true);
                      } finally {
                        setLoading(false);
                      }
                    }}
                    disabled={loading}
                    className={`px-3 py-1 text-xs rounded-md font-medium hover:opacity-80 transition-colors disabled:opacity-50 ${
                      isPrincipal
                        ? 'text-blue-600 hover:bg-blue-100 bg-blue-50 border border-blue-200'
                        : 'text-green-600 hover:bg-green-100 bg-green-50 border border-green-200'
                    }`}
                    title="Refresh data dari Google Sheets"
                  >
                    {loading ? '⏳' : '🔄'} Update Data
                  </button>
                </div>
              </div>
            </div>

            {/* Tab Navigation */}
            <TabNavigation
              activeTab={activeTab}
              onTabChange={setActiveTab}
              isPrincipal={isPrincipal}
              journalCount={journals.length}
            />

            {/* Tab Content */}
            <div className="min-h-[600px]">
              {activeTab === 'isi' && (
                <div className="space-y-6">
                  {/* Panduan Penggunaan */}
                  <div className={`p-6 rounded-xl border-2 shadow-lg ${
                    isPrincipal
                      ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200'
                      : 'bg-gradient-to-r from-green-50 to-blue-50 border-green-200'
                  }`}>
                    <h3 className={`text-lg font-semibold mb-3 flex items-center ${
                      isPrincipal ? 'text-blue-900' : 'text-green-900'
                    }`}>
                      <span className="mr-2">📖</span>
                      Cara Menggunakan Fitur Jurnal
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                      <div className="flex items-start space-x-3">
                        <div className={`rounded-full p-2 flex-shrink-0 ${
                          isPrincipal ? 'bg-blue-100' : 'bg-green-100'
                        }`}>
                          <span className={isPrincipal ? 'text-blue-600' : 'text-green-600'}>1</span>
                        </div>
                        <div>
                          <p className={`font-medium ${isPrincipal ? 'text-blue-900' : 'text-green-900'}`}>
                            {isPrincipal ? 'Review Jurnal Guru' : 'Informasi Akademik'}
                          </p>
                          <p className={`${isPrincipal ? 'text-blue-700' : 'text-green-700'}`}>
                            {isPrincipal
                              ? 'Tinjau jurnal yang dikirim oleh guru'
                              : 'Pilih mata pelajaran, kelas, dan isi informasi akademik'
                            }
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3">
                        <div className={`rounded-full p-2 flex-shrink-0 ${
                          isPrincipal ? 'bg-blue-100' : 'bg-green-100'
                        }`}>
                          <span className={isPrincipal ? 'text-blue-600' : 'text-green-600'}>2</span>
                        </div>
                        <div>
                          <p className={`font-medium ${isPrincipal ? 'text-blue-900' : 'text-green-900'}`}>
                            {isPrincipal ? 'Berikan Feedback' : 'Refleksi Pembelajaran'}
                          </p>
                          <p className={`${isPrincipal ? 'text-blue-700' : 'text-green-700'}`}>
                            {isPrincipal
                              ? 'Berikan umpan balik yang konstruktif'
                              : 'Tulis refleksi manajemen kelas dan dukungan psikologis'
                            }
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3">
                        <div className={`rounded-full p-2 flex-shrink-0 ${
                          isPrincipal ? 'bg-blue-100' : 'bg-green-100'
                        }`}>
                          <span className={isPrincipal ? 'text-blue-600' : 'text-green-600'}>3</span>
                        </div>
                        <div>
                          <p className={`font-medium ${isPrincipal ? 'text-blue-900' : 'text-green-900'}`}>
                            {isPrincipal ? 'Monitor Progress' : 'Praktik Baik'}
                          </p>
                          <p className={`${isPrincipal ? 'text-blue-700' : 'text-green-700'}`}>
                            {isPrincipal
                              ? 'Pantau perkembangan refleksi guru'
                              : 'Catat praktik baik dan inovasi yang berhasil'
                            }
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3">
                        <div className={`rounded-full p-2 flex-shrink-0 ${
                          isPrincipal ? 'bg-blue-100' : 'bg-green-100'
                        }`}>
                          <span className={isPrincipal ? 'text-blue-600' : 'text-green-600'}>4</span>
                        </div>
                        <div>
                          <p className={`font-medium ${isPrincipal ? 'text-blue-900' : 'text-green-900'}`}>
                            {isPrincipal ? 'Analytics' : 'Submit & Review'}
                          </p>
                          <p className={`${isPrincipal ? 'text-blue-700' : 'text-green-700'}`}>
                            {isPrincipal
                              ? 'Lihat statistik dan analisis'
                              : 'Submit jurnal dan lihat di tab Riwayat'
                            }
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Main Content - Single Column Layout */}
                  <div className="max-w-4xl mx-auto">
                    {!isPrincipal && <JournalForm onJournalSaved={handleJournalSaved} />}

                    {/* Quick Stats untuk Guru */}
                    {!isPrincipal && journals.length > 0 && (
                      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-white p-4 rounded-lg border-2 border-green-200 text-center">
                          <div className="text-2xl font-bold text-green-600">{journals.length}</div>
                          <div className="text-sm font-medium text-green-700">Total Jurnal</div>
                        </div>
                        <div className="bg-white p-4 rounded-lg border-2 border-green-200 text-center">
                          <div className="text-2xl font-bold text-blue-600">
                            {journals.filter(j => j.feedback).length}
                          </div>
                          <div className="text-sm font-medium text-blue-700">Dengan Feedback</div>
                        </div>
                        <div className="bg-white p-4 rounded-lg border-2 border-green-200 text-center">
                          <div className="text-2xl font-bold text-purple-600">
                            {journals.filter(j => {
                              const journalDate = new Date(j.submitDate);
                              const weekAgo = new Date();
                              weekAgo.setDate(weekAgo.getDate() - 7);
                              return journalDate >= weekAgo;
                            }).length}
                          </div>
                          <div className="text-sm font-medium text-purple-700">Minggu Ini</div>
                        </div>
                      </div>
                    )}

                    {/* Recent Journals Preview untuk Guru */}
                    {!isPrincipal && journals.length > 0 && (
                      <div className="mt-6 bg-white p-6 rounded-xl border-2 border-green-200 shadow-lg">
                        <div className="flex justify-between items-center mb-4">
                          <h3 className="text-lg font-semibold text-green-800 flex items-center">
                            <span className="mr-2">📋</span>
                            Jurnal Terbaru Anda
                          </h3>
                          <button
                            onClick={() => setActiveTab('riwayat')}
                            className="text-green-600 hover:text-green-800 text-sm font-medium flex items-center"
                          >
                            Lihat Semua ({journals.length}) →
                          </button>
                        </div>
                        <JournalList
                          journals={journals.slice(0, 2)} // Show only latest 2 journals
                          loading={loading}
                          onJournalDeleted={handleJournalDeleted}
                          onFeedbackUpdated={handleFeedbackUpdated}
                          refreshJournals={fetchJournals}
                          currentUser={currentUser}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'riwayat' && (
                <div className="space-y-6">
                  {/* Statistics Overview */}
                  <div className={`p-6 rounded-xl border-2 shadow-lg ${
                    isPrincipal
                      ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200'
                      : 'bg-gradient-to-r from-green-50 to-blue-50 border-green-200'
                  }`}>
                    <h3 className={`text-lg font-semibold mb-4 flex items-center ${
                      isPrincipal ? 'text-blue-900' : 'text-green-900'
                    }`}>
                      <span className="mr-2">📊</span>
                      {isPrincipal ? 'Dashboard Kepala Sekolah' : 'Statistik Jurnal Anda'}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className={`p-4 rounded-lg border-2 text-center ${
                        isPrincipal
                          ? 'bg-white border-blue-200'
                          : 'bg-white border-green-200'
                      }`}>
                        <div className={`text-2xl font-bold ${isPrincipal ? 'text-blue-600' : 'text-green-600'}`}>
                          {journals.length}
                        </div>
                        <div className={`text-sm font-medium ${isPrincipal ? 'text-blue-700' : 'text-green-700'}`}>
                          Total Jurnal
                        </div>
                      </div>
                      <div className={`p-4 rounded-lg border-2 text-center ${
                        isPrincipal
                          ? 'bg-white border-blue-200'
                          : 'bg-white border-green-200'
                      }`}>
                        <div className={`text-2xl font-bold ${isPrincipal ? 'text-green-600' : 'text-blue-600'}`}>
                          {journals.filter(j => j.feedback).length}
                        </div>
                        <div className={`text-sm font-medium ${isPrincipal ? 'text-green-700' : 'text-blue-700'}`}>
                          {isPrincipal ? 'Dengan Feedback' : 'Sudah Feedback'}
                        </div>
                      </div>
                      <div className={`p-4 rounded-lg border-2 text-center ${
                        isPrincipal
                          ? 'bg-white border-blue-200'
                          : 'bg-white border-green-200'
                      }`}>
                        <div className={`text-2xl font-bold ${isPrincipal ? 'text-purple-600' : 'text-indigo-600'}`}>
                          {isPrincipal ? [...new Set(journals.map(j => j.userName))].length : 1}
                        </div>
                        <div className={`text-sm font-medium ${isPrincipal ? 'text-purple-700' : 'text-indigo-700'}`}>
                          {isPrincipal ? 'Total Guru' : 'Jurnal Anda'}
                        </div>
                      </div>
                      <div className={`p-4 rounded-lg border-2 text-center ${
                        isPrincipal
                          ? 'bg-white border-blue-200'
                          : 'bg-white border-green-200'
                      }`}>
                        <div className={`text-2xl font-bold ${isPrincipal ? 'text-orange-600' : 'text-teal-600'}`}>
                          {journals.filter(j => {
                            const journalDate = new Date(j.submitDate);
                            const weekAgo = new Date();
                            weekAgo.setDate(weekAgo.getDate() - 7);
                            return journalDate >= weekAgo;
                          }).length}
                        </div>
                        <div className={`text-sm font-medium ${isPrincipal ? 'text-orange-700' : 'text-teal-700'}`}>
                          Minggu Ini
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Main Journal List */}
                  <div className={`p-6 rounded-xl border-2 shadow-lg ${
                    isPrincipal
                      ? 'bg-white border-blue-200'
                      : 'bg-white border-green-200'
                  }`}>
                    <div className="flex justify-between items-center mb-6">
                      <div>
                        <h3 className={`text-xl font-semibold flex items-center ${
                          isPrincipal ? 'text-blue-800' : 'text-green-800'
                        }`}>
                          <span className="mr-2">📚</span>
                          Riwayat Lengkap Jurnal
                        </h3>
                        <p className={`text-sm mt-1 ${
                          isPrincipal ? 'text-blue-600' : 'text-green-600'
                        }`}>
                          {isPrincipal
                            ? 'Kelola dan berikan feedback pada jurnal guru'
                            : 'Kelola jurnal refleksi Anda'
                          }
                        </p>
                      </div>
                      <div className="flex space-x-3">
                        <button
                          onClick={fetchJournals}
                          className={`hover:opacity-80 text-sm font-medium flex items-center px-3 py-2 rounded-lg transition-colors ${
                            isPrincipal
                              ? 'text-blue-600 hover:bg-blue-50'
                              : 'text-green-600 hover:bg-green-50'
                          }`}
                          title="Refresh Data"
                        >
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                          Refresh Data
                        </button>
                        <button
                          onClick={async () => {
                            setLoading(true);
                            try {
                              const csvJournals = await getJournalsFromCSV();
                              const filteredJournals = isPrincipal
                                ? csvJournals
                                : csvJournals.filter(j => j.userEmail === currentUser?.email);
                              filteredJournals.sort((a, b) => new Date(b.submitDate).getTime() - new Date(a.submitDate).getTime());
                              setJournals(filteredJournals);
                              showToast(`Data CSV berhasil dimuat! (${filteredJournals.length} jurnal)`, false);
                            } catch (error) {
                              showToast('Gagal memuat data CSV', true);
                            } finally {
                              setLoading(false);
                            }
                          }}
                          className={`text-sm font-medium flex items-center px-3 py-2 rounded-lg transition-colors ${
                            isPrincipal
                              ? 'text-purple-600 hover:bg-purple-50 border border-purple-200'
                              : 'text-teal-600 hover:bg-teal-50 border border-teal-200'
                          }`}
                          title="Load Data from Google Sheets CSV"
                        >
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                          </svg>
                          Load CSV
                        </button>
                        <button
                          onClick={() => setActiveTab('isi')}
                          className={`text-sm font-medium flex items-center px-4 py-2 rounded-lg transition-all transform hover:scale-105 ${
                            isPrincipal
                              ? 'text-white bg-blue-600 hover:bg-blue-700'
                              : 'text-white bg-green-600 hover:bg-green-700'
                          }`}
                        >
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                          Tulis Jurnal Baru
                        </button>
                      </div>
                    </div>
                    <JournalList
                      journals={journals}
                      loading={loading}
                      onJournalDeleted={handleJournalDeleted}
                      onFeedbackUpdated={handleFeedbackUpdated}
                      refreshJournals={fetchJournals}
                      currentUser={currentUser}
                    />
                  </div>
                </div>
              )}

              {/* Keyboard Shortcuts Info */}
              <div className={`mt-4 p-4 rounded-lg border-2 ${
                isPrincipal
                  ? 'bg-blue-50 border-blue-200'
                  : 'bg-green-50 border-green-200'
              }`}>
                <h5 className={`text-sm font-medium mb-3 flex items-center ${
                  isPrincipal ? 'text-blue-800' : 'text-green-800'
                }`}>
                  <span className="mr-2">⌨️</span>
                  Keyboard Shortcuts
                </h5>
                <div className="flex flex-wrap gap-4 text-xs">
                  <span className="flex items-center">
                    <kbd className={`px-2 py-1 border rounded mr-1 font-medium ${
                      isPrincipal
                        ? 'bg-white border-blue-300 text-blue-800'
                        : 'bg-white border-green-300 text-green-800'
                    }`}>
                      Ctrl+1
                    </kbd>
                    <span className={isPrincipal ? 'text-blue-700' : 'text-green-700'}>
                      Isi Jurnal
                    </span>
                  </span>
                  <span className="flex items-center">
                    <kbd className={`px-2 py-1 border rounded mr-1 font-medium ${
                      isPrincipal
                        ? 'bg-white border-blue-300 text-blue-800'
                        : 'bg-white border-green-300 text-green-800'
                    }`}>
                      Ctrl+2
                    </kbd>
                    <span className={isPrincipal ? 'text-blue-700' : 'text-green-700'}>
                      Riwayat Jurnal
                    </span>
                  </span>
                </div>
              </div>

              {/* Data Source Info */}
              <div className={`mt-4 p-3 rounded-lg border ${
                isPrincipal
                  ? 'bg-blue-50 border-blue-200'
                  : 'bg-green-50 border-green-200'
              }`}>
                <h5 className={`text-sm font-medium mb-2 flex items-center ${
                  isPrincipal ? 'text-blue-800' : 'text-green-800'
                }`}>
                  <span className="mr-2">📊</span>
                  Informasi Data
                </h5>
                <div className={`text-xs space-y-1 ${
                  isPrincipal ? 'text-blue-700' : 'text-green-700'
                }`}>
                  <p>• Sumber Data: Google Sheets CSV (Jurnal, Users, Subjects, Classes)</p>
                  <p>• Field Baru: Materi & Tujuan Pembelajaran</p>
                  <p>• Autentikasi: CSV-Based Users</p>
                  <p>• Total Jurnal: {journals.length}</p>
                  <p>• Layout: 1 Kolom (Tab-Based)</p>
                  <p>• Terakhir Update: {new Date().toLocaleTimeString()}</p>
                  <p>• Status: {loading ? 'Memuat...' : 'Siap'}</p>
                </div>
              </div>

              {/* Debug info for troubleshooting */}
              {process.env.NODE_ENV === 'development' && (
                <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <h4 className="font-semibold text-yellow-800 mb-2">🔧 Debug Info (Development Mode)</h4>
                  <div className="text-sm text-yellow-700 space-y-1">
                    <p>• User Role: {currentUser?.role || 'Unknown'}</p>
                    <p>• User Email: {currentUser?.email || 'Unknown'}</p>
                    <p>• Total Journals: {journals.length}</p>
                    <p>• Loading State: {loading ? 'Loading...' : 'Idle'}</p>
                    <p>• Active Tab: {activeTab}</p>
                    <p>• Layout: Single Column</p>
                    <p>• Data Sources: Google Sheets CSV (Jurnal, Users, Subjects, Classes)</p>
                    <p>• Authentication: CSV-Based Users System</p>
                    <p>• Layout Mode: Single Column (Tab-Based)</p>
                    <p>• Journal CSV: <span className="font-mono text-xs break-all">{JOURNAL_CSV_URL}</span></p>
                    <p>• Users CSV: <span className="font-mono text-xs break-all">{USERS_CSV_URL}</span></p>
                    <p>• Last Update: {new Date().toLocaleString()}</p>
                  </div>
                  <div className="mt-2 space-x-2">
                    <button
                      onClick={fetchJournals}
                      className="text-xs bg-yellow-600 text-white px-2 py-1 rounded hover:bg-yellow-700"
                    >
                      🔄 Refresh Data
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          const csvData = await getJournalsFromCSV();
                          console.log('Raw CSV Data:', csvData);
                          showToast(`Debug: ${csvData.length} jurnal ditemukan`, false);
                        } catch (error) {
                          showToast(`Debug Error: ${error}`, true);
                        }
                      }}
                      className="text-xs bg-purple-600 text-white px-2 py-1 rounded hover:bg-purple-700"
                    >
                      🔍 Debug CSV
                    </button>
                  </div>
                </div>
              )}
            </div>
          </main>
        </div>
      <MeditationSpace
        isVisible={isMeditationVisible}
        onClose={() => setIsMeditationVisible(false)}
      />
      </div>
    </React.Fragment>
  );
};

export default MainPage;
