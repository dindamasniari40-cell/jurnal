import React, { useState, useRef, useEffect } from 'react';
import type { JournalEntry, User } from '@/types';
import * as api from '@/services/apiService';
import { getAIFeedback } from '@/services/geminiService';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

interface JournalCardProps {
  journal: JournalEntry;
  onJournalDeleted: (journalId: string) => void;
  onFeedbackUpdated: (journalId: string, feedback: string) => void;
  refreshJournals: () => void;
  currentUser: User | null;
}

const JournalCard: React.FC<JournalCardProps> = ({ journal, onJournalDeleted, onFeedbackUpdated, refreshJournals, currentUser }) => {
  const [isEditingFeedback, setIsEditingFeedback] = useState(false);
  const [feedbackText, setFeedbackText] = useState(journal.feedback);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSavingFeedback, setIsSavingFeedback] = useState(false);
  const [isGettingAIFeedback, setIsGettingAIFeedback] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<JournalEntry['aiFeedback'] | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const templateRef = useRef<HTMLDivElement>(null);

  const { showToast } = useToast();

  // Close templates dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (templateRef.current && !templateRef.current.contains(event.target as Node)) {
        setShowTemplates(false);
      }
    };

    if (showTemplates) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showTemplates]);

  const isPrincipal = currentUser?.role === 'Kepala Sekolah';

  // Feedback templates for common scenarios
  const feedbackTemplates = [
    {
      title: "Pujian Refleksi",
      content: "Refleksi yang sangat baik! Analisis mendalam terhadap situasi kelas menunjukkan pemahaman yang komprehensif tentang dinamika pembelajaran."
    },
    {
      title: "Saran Pengembangan",
      content: "Pertimbangkan untuk mengembangkan strategi manajemen kelas yang lebih bervariasi untuk mengakomodasi gaya belajar siswa yang berbeda."
    },
    {
      title: "Penguatan Praktik Baik",
      content: "Praktik baik yang Anda implementasikan sangat efektif dan patut menjadi contoh bagi guru lainnya. Teruskan pengembangan inovasi ini."
    },
    {
      title: "Fokus Dukungan Psikologis",
      content: "Perhatian terhadap aspek psikologis siswa sangat penting. Pertimbangkan untuk berkolaborasi dengan konselor sekolah untuk hasil yang optimal."
    }
  ];

  const handleTemplateSelect = (template: string) => {
    setFeedbackText(template);
    setShowTemplates(false);
  };

  const handleSaveAIFeedback = async () => {
    if (!aiFeedback || !currentUser) return;

    const aiFeedbackText = `💡 Saran AI: ${aiFeedback.suggestion}\n\n✨ Pujian AI: ${aiFeedback.praise}`;
    setFeedbackText(aiFeedbackText);

    setIsSavingFeedback(true);
    try {
      await api.updateFeedback(currentUser.email, journal.id, aiFeedbackText);
      showToast('Umpan balik AI berhasil disimpan!');
      onFeedbackUpdated(journal.id, aiFeedbackText);
      setIsEditingFeedback(false);
      setAiFeedback(null);
    } catch (error) {
      showToast('Gagal menyimpan umpan balik AI.', true);
    } finally {
      setIsSavingFeedback(false);
    }
  };

  const handleDelete = async () => {
    if (!currentUser || !window.confirm('Apakah Anda yakin ingin menghapus jurnal ini?')) return;
    setIsDeleting(true);
    try {
      await api.deleteJournal(currentUser.email, journal.id);
      showToast('Jurnal berhasil dihapus!');
      onJournalDeleted(journal.id);
    } catch (error) {
      showToast('Gagal menghapus jurnal.', true);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUpdateFeedback = async () => {
    if (!currentUser) return;
    setIsSavingFeedback(true);
    try {
      // Principal uses their own email to authorize the action
      await api.updateFeedback(currentUser.email, journal.id, feedbackText);
      showToast('Umpan balik berhasil disimpan!');
      onFeedbackUpdated(journal.id, feedbackText);
      setIsEditingFeedback(false);
    } catch (error) {
      showToast('Gagal menyimpan umpan balik.', true);
    } finally {
      setIsSavingFeedback(false);
    }
  };

  const handleGenerateAIFeedback = async () => {
    setIsGettingAIFeedback(true);
    setAiFeedback(null); // Clear previous AI feedback
    try {
        const feedbackResult = await getAIFeedback(journal);
        setAiFeedback(feedbackResult);
        showToast("AI feedback generated successfully!");
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        showToast(errorMessage, true);
    } finally {
        setIsGettingAIFeedback(false);
    }
  };

  return (
    <div className={`journal-card p-6 rounded-xl shadow-lg transition-all duration-200 hover:-translate-y-1 hover:shadow-xl border-2 ${
      isPrincipal
        ? 'bg-gradient-to-br from-white via-blue-50 to-indigo-50 border-blue-200 hover:border-blue-300 hover:from-blue-50 hover:to-indigo-100'
        : 'bg-gradient-to-br from-white via-green-50 to-blue-50 border-green-200 hover:border-green-300 hover:from-green-50 hover:to-blue-100'
    }`}>
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className={`font-bold text-lg ${isPrincipal ? 'text-blue-900' : 'text-green-900'}`}>
              {journal.mapel}
            </h3>
            {isPrincipal && (
              <span className="text-xs bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-medium border border-blue-200">
                👨‍🏫 {journal.userName}
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <p className={`text-sm font-medium ${isPrincipal ? 'text-blue-600' : 'text-green-600'}`}>
              {new Date(journal.tanggal).toLocaleDateString('id-ID', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </p>
            {!isPrincipal && (
              <span className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded-full font-medium border border-green-200">
                Diposting: {new Date(journal.submitDate).toLocaleDateString('id-ID')}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isPrincipal && (
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="text-slate-400 hover:text-red-500 transition-colors text-xl font-bold p-1"
              title="Hapus Jurnal"
            >
              {isDeleting ? '⏳' : '×'}
            </button>
          )}
          {isPrincipal && journal.feedback && (
            <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
              ✅ Sudah Feedback
            </span>
          )}
        </div>
      </div>

      <div className="space-y-5">
        {/* Academic Information */}
        <div className={`p-4 rounded-lg border-l-4 ${
          isPrincipal ? 'bg-blue-50 border-blue-400' : 'bg-slate-50 border-slate-400'
        }`}>
            <h4 className={`font-semibold mb-3 flex items-center ${
              isPrincipal ? 'text-blue-800' : 'text-slate-700'
            }`}>
              <span className="mr-2">📚</span>
              Informasi Akademik
            </h4>

            <div className="space-y-3">
              <div>
                <h5 className={`font-medium text-sm mb-1 ${
                  isPrincipal ? 'text-blue-700' : 'text-slate-600'
                }`}>
                  Materi:
                </h5>
                <p className={`text-sm leading-relaxed ${
                  isPrincipal ? 'text-blue-600' : 'text-slate-500'
                }`}>
                  {journal.materi || <span className="text-slate-400 italic">Belum diisi</span>}
                </p>
              </div>

              <div>
                <h5 className={`font-medium text-sm mb-1 ${
                  isPrincipal ? 'text-blue-700' : 'text-slate-600'
                }`}>
                  Tujuan Pembelajaran:
                </h5>
                <p className={`text-sm leading-relaxed ${
                  isPrincipal ? 'text-blue-600' : 'text-slate-500'
                }`}>
                  {journal.tujuanPembelajaran || <span className="text-slate-400 italic">Belum diisi</span>}
                </p>
              </div>
            </div>
        </div>

        <div className={`p-4 rounded-lg border-l-4 ${
          isPrincipal ? 'bg-blue-50 border-blue-400' : 'bg-slate-50 border-slate-400'
        }`}>
            <h4 className={`font-semibold mb-2 flex items-center ${
              isPrincipal ? 'text-blue-800' : 'text-slate-700'
            }`}>
              <span className="mr-2">🏫</span>
              Manajemen Kelas:
            </h4>
            <p className={`leading-relaxed ${
              isPrincipal ? 'text-blue-700' : 'text-slate-600'
            }`}>
              {journal.manajemenKelas || <span className="text-slate-400 italic">Belum diisi</span>}
            </p>
            {aiFeedback && aiFeedback.suggestion && (
                <div className="mt-3 p-3 bg-purple-50 border-l-4 border-purple-400 rounded-r-lg">
                    <h5 className="font-semibold text-purple-800 text-sm flex items-center">
                        <span className="mr-2 text-lg">💡</span> Saran AI
                    </h5>
                    <p className="text-purple-700 whitespace-pre-wrap text-sm mt-1">{aiFeedback.suggestion}</p>
                </div>
            )}
        </div>
        <div className={`p-4 rounded-lg border-l-4 ${
          isPrincipal ? 'bg-indigo-50 border-indigo-400' : 'bg-slate-50 border-slate-400'
        }`}>
            <h4 className={`font-semibold mb-2 flex items-center ${
              isPrincipal ? 'text-indigo-800' : 'text-slate-700'
            }`}>
              <span className="mr-2">🧠</span>
              Dukungan Psikologis:
            </h4>
            <p className={`leading-relaxed ${
              isPrincipal ? 'text-indigo-700' : 'text-slate-600'
            }`}>
              {journal.dukunganPsikologis || <span className="text-slate-400 italic">Belum diisi</span>}
            </p>
             {aiFeedback && aiFeedback.suggestion && (
                <div className="mt-3 p-3 bg-purple-50 border-l-4 border-purple-400 rounded-r-lg">
                    <h5 className="font-semibold text-purple-800 text-sm flex items-center">
                        <span className="mr-2 text-lg">💡</span> Saran AI
                    </h5>
                    <p className="text-purple-700 whitespace-pre-wrap text-sm mt-1">{aiFeedback.suggestion}</p>
                </div>
            )}
        </div>
        <div className={`p-4 rounded-lg border-l-4 ${
          isPrincipal ? 'bg-green-50 border-green-400' : 'bg-emerald-50 border-emerald-400'
        }`}>
            <h4 className={`font-semibold mb-2 flex items-center ${
              isPrincipal ? 'text-green-800' : 'text-emerald-800'
            }`}>
              <span className="mr-2">⭐</span>
              Praktik Baik:
            </h4>
            <p className={`leading-relaxed ${
              isPrincipal ? 'text-green-700' : 'text-emerald-700'
            }`}>
              {journal.praktikBaik || <span className="text-slate-400 italic">Belum diisi</span>}
            </p>
            {aiFeedback && aiFeedback.praise && (
                 <div className="mt-3 p-3 bg-green-100 border-l-4 border-green-500 rounded-r-lg">
                    <h5 className="font-semibold text-green-900 text-sm flex items-center">
                        <span className="mr-2 text-lg">✨</span> Pujian AI
                    </h5>
                    <p className="text-green-800 whitespace-pre-wrap text-sm mt-1">{aiFeedback.praise}</p>
                </div>
            )}
        </div>

        <div className={`mt-6 pt-5 border-t-2 ${
          isPrincipal ? 'border-blue-300' : 'border-green-300'
        }`}>
          <div className="flex justify-between items-center mb-3">
            <h4 className={`font-semibold flex items-center text-lg ${
              isPrincipal ? 'text-blue-800' : 'text-green-800'
            }`}>
              <span className="mr-2">
                {isPrincipal ? '📝' : '💬'}
              </span>
              {isPrincipal ? 'Umpan Balik Kepala Sekolah:' : 'Feedback Anda:'}
            </h4>
            {journal.feedback && (
              <span className={`text-xs px-3 py-1 rounded-full font-medium ${
                isPrincipal
                  ? 'text-blue-700 bg-blue-100 border border-blue-200'
                  : 'text-green-700 bg-green-100 border border-green-200'
              }`}>
                {isPrincipal ? 'Diberikan' : 'Diperbarui'}: {new Date(journal.submitDate).toLocaleDateString('id-ID')}
              </span>
            )}
          </div>

          {isEditingFeedback ? (
            <>
              <div className="space-y-3">
                <textarea
                  rows={5}
                  value={feedbackText}
                  onChange={e => setFeedbackText(e.target.value)}
                  placeholder="Tulis umpan balik di sini..."
                  className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />

                {/* Template Selection */}
                <div className="relative" ref={templateRef}>
                  <button
                    onClick={() => setShowTemplates(!showTemplates)}
                    className="text-sm bg-slate-100 text-slate-700 px-3 py-1 rounded-md hover:bg-slate-200 flex items-center"
                  >
                    📝 Template
                    <svg className="ml-1 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {showTemplates && (
                    <div className="absolute bottom-full mb-2 w-80 bg-white border border-slate-200 rounded-lg shadow-lg z-10">
                      <div className="p-3 border-b border-slate-200">
                        <h5 className="font-semibold text-slate-800">Pilih Template Umpan Balik</h5>
                      </div>
                      <div className="max-h-48 overflow-y-auto">
                        {feedbackTemplates.map((template, index) => (
                          <button
                            key={index}
                            onClick={() => handleTemplateSelect(template.content)}
                            className="w-full text-left p-3 hover:bg-slate-50 border-b border-slate-100 last:border-b-0"
                          >
                            <div className="font-medium text-slate-800 text-sm">{template.title}</div>
                            <div className="text-xs text-slate-600 mt-1 line-clamp-2">{template.content}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end items-center gap-2 mt-3">
                <button
                  onClick={() => {
                    setIsEditingFeedback(false);
                    setFeedbackText(journal.feedback);
                    setShowTemplates(false);
                  }}
                  className="text-sm font-semibold text-slate-600 px-4 py-1 rounded-md hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  onClick={handleUpdateFeedback}
                  disabled={isSavingFeedback}
                  className="bg-blue-600 text-white text-sm font-semibold px-4 py-1 rounded-md hover:bg-blue-700 flex items-center justify-center min-w-[80px]"
                >
                  {isSavingFeedback ? <LoadingSpinner size="h-4 w-4" /> : 'Simpan'}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className={`p-4 rounded-lg whitespace-pre-wrap leading-relaxed font-medium border ${
                !journal.feedback && 'text-slate-500 not-italic'
              } ${
                isPrincipal
                  ? journal.feedback
                    ? 'text-blue-700 bg-blue-50 border-blue-200'
                    : 'text-slate-500 bg-slate-100 border-slate-200'
                  : journal.feedback
                    ? 'text-green-700 bg-green-50 border-green-200'
                    : 'text-slate-500 bg-slate-100 border-slate-200'
              }`}>
                {journal.feedback || 'Belum ada umpan balik.'}
              </div>

              {/* AI Feedback Display */}
              {aiFeedback && (
                <div className="mt-3 p-4 bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg">
                  <h5 className="font-semibold text-purple-800 text-sm mb-2 flex items-center">
                    <span className="mr-2">🤖</span> Umpan Balik AI
                  </h5>
                  {aiFeedback.praise && (
                    <div className="mb-3">
                      <div className="text-xs font-medium text-green-700 mb-1">✨ Pujian:</div>
                      <div className="text-sm text-green-800 bg-green-50 p-2 rounded border-l-4 border-green-400">
                        {aiFeedback.praise}
                      </div>
                    </div>
                  )}
                  {aiFeedback.suggestion && (
                    <div className="mb-3">
                      <div className="text-xs font-medium text-purple-700 mb-1">💡 Saran:</div>
                      <div className="text-sm text-purple-800 bg-purple-50 p-2 rounded border-l-4 border-purple-400">
                        {aiFeedback.suggestion}
                      </div>
                    </div>
                  )}
                  <div className="flex justify-end gap-2 mt-3">
                    <button
                      onClick={() => setAiFeedback(null)}
                      className="text-xs text-slate-600 hover:text-slate-800"
                    >
                      Tutup
                    </button>
                    <button
                      onClick={handleSaveAIFeedback}
                      disabled={isSavingFeedback}
                      className="text-xs bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 flex items-center"
                    >
                      {isSavingFeedback ? <LoadingSpinner size="h-4 w-4" /> : '💾 Simpan sebagai Umpan Balik'}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex justify-end items-center gap-3 mt-4">
                {isPrincipal && (
                  <button
                    onClick={handleGenerateAIFeedback}
                    disabled={isGettingAIFeedback}
                    className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white text-sm font-semibold px-4 py-2 rounded-lg hover:from-purple-600 hover:to-indigo-600 flex items-center justify-center min-w-[160px] transform hover:scale-105 transition-all shadow-md"
                  >
                    {isGettingAIFeedback ? <LoadingSpinner size="h-4 w-4" /> : '✨ Dapatkan Umpan Balik AI'}
                  </button>
                )}
                <button
                  onClick={() => setIsEditingFeedback(true)}
                  className={`text-sm font-semibold px-4 py-2 rounded-lg hover:opacity-90 transform hover:scale-105 transition-all shadow-md ${
                    isPrincipal
                      ? 'bg-gradient-to-r from-yellow-400 to-orange-400 text-yellow-900 hover:from-yellow-500 hover:to-orange-500'
                      : 'bg-gradient-to-r from-green-500 to-blue-500 text-white hover:from-green-600 hover:to-blue-600'
                  }`}
                >
                  ✏️ {journal.feedback ? 'Ubah' : 'Berikan Umpan Balik'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default JournalCard;