import React, { useState, useMemo } from 'react';
import type { JournalEntry, User } from '@/types';
import JournalCard from '@/components/journal/JournalCard';
import LoadingAnimation from '@/components/ui/LoadingAnimation';

interface JournalListProps {
  journals: JournalEntry[];
  loading: boolean;
  onJournalDeleted: (journalId: string) => void;
  onFeedbackUpdated: (journalId: string, feedback: string) => void;
  refreshJournals: () => void;
  currentUser: User | null;
}

const JournalList: React.FC<JournalListProps> = ({ journals, loading, onJournalDeleted, onFeedbackUpdated, refreshJournals, currentUser }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState('');

  // Get unique teachers for filter dropdown (only for principals)
  const teachers = useMemo(() => {
    if (!currentUser || currentUser.role !== 'Kepala Sekolah') return [];
    return [...new Set(journals.map(j => j.userName))].sort();
  }, [journals, currentUser]);

  const filteredJournals = useMemo(() => {
    return journals.filter(journal => {
      const journalDate = new Date(journal.submitDate);

      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0); // Set to beginning of the day
        if (journalDate < start) return false;
      }

      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999); // Set to end of the day
        if (journalDate > end) return false;
      }

      if (selectedTeacher && currentUser?.role === 'Kepala Sekolah') {
        if (journal.userName !== selectedTeacher) return false;
      }

      if (searchTerm) {
        const lowercasedTerm = searchTerm.toLowerCase();
        const contentToSearch = [
          journal.mapel,
          journal.materi,
          journal.tujuanPembelajaran,
          journal.manajemenKelas,
          journal.dukunganPsikologis,
          journal.praktikBaik,
          journal.userName,
        ].join(' ').toLowerCase();

        if (!contentToSearch.includes(lowercasedTerm)) {
          return false;
        }
      }

      return true;
    });
  }, [journals, searchTerm, startDate, endDate, selectedTeacher, currentUser]);
  
  const handleClearFilters = () => {
    setSearchTerm('');
    setStartDate('');
    setEndDate('');
    setSelectedTeacher('');
  };

  const hasActiveFilters = searchTerm || startDate || endDate || selectedTeacher;

  const isPrincipal = currentUser?.role === 'Kepala Sekolah';

  return (
    <div className={`p-6 rounded-2xl shadow-lg border-2 ${
      isPrincipal
        ? 'bg-white border-blue-200 hover:border-blue-300'
        : 'bg-white border-green-200 hover:border-green-300'
    }`}>
      <div className={`flex justify-between items-center mb-6 border-b-2 pb-4 ${
        isPrincipal ? 'border-blue-200' : 'border-green-200'
      }`}>
        <h2 className={`text-2xl font-semibold ${isPrincipal ? 'text-blue-900' : 'text-green-900'}`}>
          {isPrincipal ? '📋 Riwayat Jurnal Guru' : '📖 Riwayat Jurnal Refleksi'}
        </h2>
        {isPrincipal && (
          <div className="flex items-center space-x-2">
            <span className="text-sm bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-800 px-3 py-1 rounded-full border border-blue-200 font-medium">
              👑 Mode Kepala Sekolah
            </span>
          </div>
        )}
        {!isPrincipal && (
          <div className="flex items-center space-x-2">
            <span className="text-sm bg-gradient-to-r from-green-100 to-blue-100 text-green-800 px-3 py-1 rounded-full border border-green-200 font-medium">
              👨‍🏫 Mode Guru
            </span>
          </div>
        )}
      </div>

      <div className={`filter-section mb-6 p-4 rounded-lg border-2 ${
        isPrincipal
          ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200'
          : 'bg-gradient-to-r from-green-50 to-blue-50 border-green-200'
      }`}>
        <div className={`grid grid-cols-1 ${isPrincipal ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-2 lg:grid-cols-3'} gap-4`}>
          <div>
            <label htmlFor="search" className={`block text-sm font-medium mb-1 ${
              isPrincipal ? 'text-blue-700' : 'text-green-700'
            }`}>
              Cari Kata Kunci
            </label>
            <input
              type="text"
              id="search"
              placeholder={currentUser?.role === 'Kepala Sekolah' ? "Cari nama guru, mapel..." : "Cari dalam jurnal..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                isPrincipal
                  ? 'border-blue-300 focus:ring-blue-500'
                  : 'border-green-300 focus:ring-green-500'
              }`}
              aria-label="Cari kata kunci dalam jurnal"
            />
          </div>

          {isPrincipal && (
            <div>
              <label htmlFor="teacherFilter" className="block text-sm font-medium text-blue-700 mb-1">
                Filter Guru
              </label>
              <select
                id="teacherFilter"
                value={selectedTeacher}
                onChange={(e) => setSelectedTeacher(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                aria-label="Filter berdasarkan nama guru"
              >
                <option value="">Semua Guru</option>
                {teachers.map(teacher => (
                  <option key={teacher} value={teacher}>{teacher}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="startDate" className={`block text-sm font-medium mb-1 ${
              isPrincipal ? 'text-blue-700' : 'text-green-700'
            }`}>
              Tanggal Mulai
            </label>
            <input
              type="date"
              id="startDate"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                isPrincipal
                  ? 'border-blue-300 focus:ring-blue-500'
                  : 'border-green-300 focus:ring-green-500'
              }`}
              aria-label="Tanggal mulai untuk filter jurnal"
            />
          </div>
          <div>
            <label htmlFor="endDate" className={`block text-sm font-medium mb-1 ${
              isPrincipal ? 'text-blue-700' : 'text-green-700'
            }`}>
              Tanggal Selesai
            </label>
            <input
              type="date"
              id="endDate"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                isPrincipal
                  ? 'border-blue-300 focus:ring-blue-500'
                  : 'border-green-300 focus:ring-green-500'
              }`}
              aria-label="Tanggal selesai untuk filter jurnal"
            />
          </div>
        </div>
        {hasActiveFilters && (
            <div className="mt-4 text-right">
                <button
                    onClick={handleClearFilters}
                    className={`text-sm font-semibold hover:underline px-3 py-1 rounded-md transition-colors ${
                      isPrincipal
                        ? 'text-blue-600 hover:text-blue-800 hover:bg-blue-50'
                        : 'text-green-600 hover:text-green-800 hover:bg-green-50'
                    }`}
                >
                    🧹 Bersihkan Filter
                </button>
            </div>
        )}
      </div>

      <div className="space-y-6 max-h-[65vh] overflow-y-auto pr-2">
        {loading ? (
          <LoadingAnimation />
        ) : journals.length === 0 ? (
          <div className="text-center py-10">
            <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${
              isPrincipal ? 'bg-blue-100' : 'bg-green-100'
            }`}>
              <span className="text-2xl">📚</span>
            </div>
            <p className={`mb-4 font-medium ${
              isPrincipal ? 'text-blue-700' : 'text-green-700'
            }`}>
              {currentUser?.role === 'Kepala Sekolah'
                ? 'Belum ada jurnal yang dikirim oleh guru'
                : 'Belum ada jurnal yang tersimpan'
              }
            </p>
            <p className={`text-sm ${isPrincipal ? 'text-blue-600' : 'text-green-600'}`}>
              {currentUser?.role === 'Kepala Sekolah'
                ? 'Jurnal guru akan muncul di sini setelah mereka mengirim refleksi'
                : 'Kembali ke tab "Isi Jurnal" untuk menulis refleksi pertama Anda'
              }
            </p>
          </div>
        ) : filteredJournals.length === 0 ? (
          <p className="text-center text-slate-500 py-10">Tidak ada jurnal yang cocok dengan filter Anda.</p>
        ) : (
          <>
            {/* Debug info untuk menunjukkan jumlah jurnal */}
            <div className="text-xs text-slate-400 mb-4 p-2 bg-slate-50 rounded">
              <p>Menampilkan {filteredJournals.length} dari {journals.length} jurnal</p>
            </div>
            {filteredJournals.map(journal => (
              <JournalCard
                key={journal.id}
                journal={journal}
                onJournalDeleted={onJournalDeleted}
                onFeedbackUpdated={onFeedbackUpdated}
                refreshJournals={refreshJournals}
                currentUser={currentUser}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
};

export default JournalList;