import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import * as api from '@/services/apiService';
import { getSubjectsFromCSV, getClassesFromCSV } from '@/services/apiService';
import { useToast } from '@/contexts/ToastContext';
import LoadingSpinner from '../ui/LoadingSpinner';
import type { JournalEntry } from '@/types';

interface JournalFormProps {
  onJournalSaved: () => void;
}

const JournalForm: React.FC<JournalFormProps> = ({ onJournalSaved }) => {
  const [tanggal, setTanggal] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [materi, setMateri] = useState('');
  const [tujuanPembelajaran, setTujuanPembelajaran] = useState('');
  const [manajemenKelas, setManajemenKelas] = useState('');
  const [dukunganPsikologis, setDukunganPsikologis] = useState('');
  const [praktikBaik, setPraktikBaik] = useState('');
  const [loading, setLoading] = useState(false);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [classes, setClasses] = useState<string[]>([]);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [loadingClasses, setLoadingClasses] = useState(false);

  const { currentUser } = useAuth();
  const { showToast } = useToast();

  // Load subjects and classes on component mount
  useEffect(() => {
    const loadSubjectsAndClasses = async () => {
      setLoadingSubjects(true);
      setLoadingClasses(true);

      try {
        const [subjectsData, classesData] = await Promise.all([
          getSubjectsFromCSV(),
          getClassesFromCSV()
        ]);

        setSubjects(subjectsData);
        setClasses(classesData);
      } catch (error) {
        console.error('Error loading subjects or classes:', error);
        showToast('Gagal memuat data mata pelajaran atau kelas', true);
      } finally {
        setLoadingSubjects(false);
        setLoadingClasses(false);
      }
    };

    loadSubjectsAndClasses();
  }, [showToast]);

  // Combine subject and class for display/storage
  const mapel = selectedSubject && selectedClass ? `${selectedSubject} ${selectedClass}` : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      showToast('You must be logged in to save a journal.', true);
      return;
    }
    setLoading(true);

    const newJournal: Omit<JournalEntry, 'aiFeedback'> = {
      id: `jurnal-${Date.now()}`,
      tanggal,
      mapel,
      materi,
      tujuanPembelajaran,
      manajemenKelas,
      dukunganPsikologis,
      praktikBaik,
      submitDate: new Date().toISOString(),
      feedback: '',
      userEmail: currentUser.email,
      userName: currentUser.name,
    };

    // Gunakan newJournal lengkap dengan field baru
    const scriptCompatibleJournal = newJournal;

    try {
      // Use type assertion for compatibility with old Google Apps Script
      await api.saveJournal(currentUser.email, newJournal);
      showToast('Reflection saved successfully!');
      onJournalSaved();
      // Reset form
      setTanggal('');
      setSelectedSubject('');
      setSelectedClass('');
      setMateri('');
      setTujuanPembelajaran('');
      setManajemenKelas('');
      setDukunganPsikologis('');
      setPraktikBaik('');
    } catch (error) {
      showToast('Failed to save reflection.', true);
    } finally {
      setLoading(false);
    }
  };

  const isPrincipal = currentUser?.role === 'Kepala Sekolah';

  return (
    <div className={`p-6 rounded-2xl shadow-lg border-2 ${
      isPrincipal
        ? 'bg-white border-blue-200'
        : 'bg-white border-green-200'
    }`}>
      <h2 className={`text-2xl font-semibold mb-6 border-b-2 pb-4 ${
        isPrincipal ? 'border-blue-200 text-blue-900' : 'border-green-200 text-green-900'
      }`}>
        📝 Tulis Refleksi Baru
      </h2>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="tanggal" className={`block text-sm font-medium mb-1 ${
              isPrincipal ? 'text-blue-700' : 'text-green-700'
            }`}>
              Tanggal Mengajar
            </label>
            <input
              type="date"
              id="tanggal"
              value={tanggal}
              onChange={e => setTanggal(e.target.value)}
              required
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                isPrincipal
                  ? 'border-blue-300 focus:ring-blue-500'
                  : 'border-green-300 focus:ring-green-500'
              }`}
            />
          </div>
          <div>
            <label htmlFor="subject" className={`block text-sm font-medium mb-1 ${
              isPrincipal ? 'text-blue-700' : 'text-green-700'
            }`}>
              Mata Pelajaran
            </label>
            <select
              id="subject"
              value={selectedSubject}
              onChange={e => setSelectedSubject(e.target.value)}
              required
              disabled={loadingSubjects}
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                isPrincipal
                  ? 'border-blue-300 focus:ring-blue-500'
                  : 'border-green-300 focus:ring-green-500'
              }`}
            >
              <option value="">
                {loadingSubjects ? 'Memuat...' : 'Pilih Mata Pelajaran'}
              </option>
              {subjects.map(subject => (
                <option key={subject} value={subject}>{subject}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="class" className={`block text-sm font-medium mb-1 ${
              isPrincipal ? 'text-blue-700' : 'text-green-700'
            }`}>
              Kelas
            </label>
            <select
              id="class"
              value={selectedClass}
              onChange={e => setSelectedClass(e.target.value)}
              required
              disabled={loadingClasses}
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                isPrincipal
                  ? 'border-blue-300 focus:ring-blue-500'
                  : 'border-green-300 focus:ring-green-500'
              }`}
            >
              <option value="">
                {loadingClasses ? 'Memuat...' : 'Pilih Kelas'}
              </option>
              {classes.map(className => (
                <option key={className} value={className}>{className}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Display combined subject and class */}
        {selectedSubject && selectedClass && (
          <div className={`p-3 rounded-lg ${
            isPrincipal ? 'bg-blue-50 border border-blue-200' : 'bg-green-50 border border-green-200'
          }`}>
            <p className={`text-sm ${
              isPrincipal ? 'text-blue-700' : 'text-green-700'
            }`}>
              <span className="font-medium">Kombinasi Terpilih: </span>
              <span className={`font-bold ${
                isPrincipal ? 'text-blue-800' : 'text-green-800'
              }`}>
                {selectedSubject} {selectedClass}
              </span>
            </p>
          </div>
        )}

        {/* Academic Information Section */}
        <div className="space-y-4">
          <h3 className={`text-lg font-medium ${
            isPrincipal ? 'text-blue-800' : 'text-green-800'
          }`}>
            📚 Informasi Akademik
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="materi" className={`block text-sm font-medium mb-1 ${
                isPrincipal ? 'text-blue-700' : 'text-green-700'
              }`}>
                Materi Pembelajaran
              </label>
              <textarea
                id="materi"
                value={materi}
                onChange={e => setMateri(e.target.value)}
                rows={3}
                placeholder="Jelaskan materi yang diajarkan hari ini... (Contoh: Pecahan senilai, desimal, dan persen - fokus pada konversi antar bentuk...)"
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                  isPrincipal
                    ? 'border-blue-300 focus:ring-blue-500'
                    : 'border-green-300 focus:ring-green-500'
                }`}
              />
            </div>

            <div>
              <label htmlFor="tujuanPembelajaran" className={`block text-sm font-medium mb-1 ${
                isPrincipal ? 'text-blue-700' : 'text-green-700'
              }`}>
                Tujuan Pembelajaran
              </label>
              <textarea
                id="tujuanPembelajaran"
                value={tujuanPembelajaran}
                onChange={e => setTujuanPembelajaran(e.target.value)}
                rows={3}
                placeholder="Tujuan apa yang ingin dicapai hari ini? (Contoh: Siswa dapat mengkonversi pecahan ke desimal dan persen dengan akurat...)"
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                  isPrincipal
                    ? 'border-blue-300 focus:ring-blue-500'
                    : 'border-green-300 focus:ring-green-500'
                }`}
              />
            </div>
          </div>
        </div>
        <div>
          <h3 className={`text-lg font-medium mb-2 ${
            isPrincipal ? 'text-blue-800' : 'text-green-800'
          }`}>
            Refleksi Kritis (Fokus Perbaikan)
          </h3>
          <div className={`space-y-4 p-4 rounded-lg ${
            isPrincipal ? 'bg-blue-50' : 'bg-green-50'
          }`}>
            <div>
              <label htmlFor="manajemenKelas" className={`block text-sm font-medium mb-1 ${
                isPrincipal ? 'text-blue-700' : 'text-green-700'
              }`}>
                1. Manajemen Kelas
              </label>
              <textarea
                id="manajemenKelas"
                value={manajemenKelas}
                onChange={e => setManajemenKelas(e.target.value)}
                rows={4}
                placeholder="Momen apa yang paling menantang dalam mengelola kelas hari ini? Apa strategi yang saya coba dan bagaimana hasilnya? (Contoh: Saat menjelaskan materi matematika tentang pecahan, banyak siswa yang kesulitan memahami konsep dasar...)"
                required
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                  isPrincipal
                    ? 'border-blue-300 focus:ring-blue-500'
                    : 'border-green-300 focus:ring-green-500'
                }`}
              />
            </div>
            <div>
              <label htmlFor="dukunganPsikologis" className={`block text-sm font-medium mb-1 ${
                isPrincipal ? 'text-blue-700' : 'text-green-700'
              }`}>
                2. Dukungan Psikologis
              </label>
              <textarea
                id="dukunganPsikologis"
                value={dukunganPsikologis}
                onChange={e => setDukunganPsikologis(e.target.value)}
                rows={4}
                placeholder="Siswa mana yang tampak membutuhkan perhatian lebih? Bentuk dukungan/apresiasi apa yang berhasil saya berikan hari ini? (Contoh: Budi terlihat kesulitan mengikuti pelajaran hari ini, saya memberikan pendampingan khusus...)"
                required
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                  isPrincipal
                    ? 'border-blue-300 focus:ring-blue-500'
                    : 'border-green-300 focus:ring-green-500'
                }`}
              />
            </div>
          </div>
        </div>
        <div>
          <h3 className={`text-lg font-medium mb-2 ${
            isPrincipal ? 'text-blue-800' : 'text-green-800'
          }`}>
            Praktik Baik & Inovasi
          </h3>
          <div className={`p-4 rounded-lg ${
            isPrincipal ? 'bg-blue-50' : 'bg-green-50'
          }`}>
            <label htmlFor="praktikBaik" className={`block text-sm font-medium mb-1 ${
              isPrincipal ? 'text-blue-700' : 'text-green-800'
            }`}>
              Apa satu hal yang berjalan sangat baik di kelas saya hari ini dan mengapa?
            </label>
            <textarea
              id="praktikBaik"
              value={praktikBaik}
              onChange={e => setPraktikBaik(e.target.value)}
              rows={4}
              placeholder="Apa satu hal yang berjalan sangat baik di kelas hari ini dan mengapa? (Contoh: Penggunaan media 'kartu misteri' berhasil meningkatkan antusiasme siswa karena mereka lebih engaged dengan pembelajaran...)"
              required
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                isPrincipal
                  ? 'border-blue-300 focus:ring-blue-500'
                  : 'border-green-300 focus:ring-green-500'
              }`}
            />
          </div>
        </div>
        <div className="text-right">
          <button
            type="submit"
            disabled={loading}
            className={`font-semibold px-6 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 transition duration-200 flex justify-center items-center min-w-[150px] transform hover:scale-105 ${
              isPrincipal
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 focus:ring-blue-500'
                : 'bg-gradient-to-r from-green-600 to-blue-600 text-white hover:from-green-700 hover:to-blue-700 focus:ring-green-500'
            }`}
          >
            {loading ? <LoadingSpinner /> : '💾 Simpan Refleksi'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default JournalForm;