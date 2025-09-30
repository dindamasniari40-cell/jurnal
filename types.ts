
export interface User {
  name: string;
  email: string;
  role: 'Guru' | 'Kepala Sekolah';
}

export interface JournalEntry {
  id: string;
  tanggal: string;
  mapel: string;
  materi: string;
  tujuanPembelajaran: string;
  manajemenKelas: string;
  dukunganPsikologis: string;
  praktikBaik: string;
  submitDate: string;
  feedback: string;
  userEmail: string;
  userName: string;
  aiFeedback?: {
    praise: string;
    suggestion: string;
  };
}