import type { User, JournalEntry } from '@/types';

// The Google Apps Script Web App URL that acts as the backend
const WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbzw2fXsexq4xvyXYar1YY8GueZf_-bqc3k7VCECKWV6hsEuvUuBLkycNpWzZw4M6eBY/exec';

// Google Sheets CSV URLs
const JOURNAL_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSpJw6rEPKCVaSuBfUSO8pCwgJfli-iZJ4mcUFx7egCbggbZbdyGBwI1fSoxqkUdM6C0X3u1GwTGOQ-/pub?gid=1670638265&single=true&output=csv';
const USERS_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSpJw6rEPKCVaSuBfUSO8pCwgJfli-iZJ4mcUFx7egCbggbZbdyGBwI1fSoxqkUdM6C0X3u1GwTGOQ-/pub?gid=0&single=true&output=csv';
const SUBJECTS_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSpJw6rEPKCVaSuBfUSO8pCwgJfli-iZJ4mcUFx7egCbggbZbdyGBwI1fSoxqkUdM6C0X3u1GwTGOQ-/pub?gid=1915778143&single=true&output=csv';
const CLASSES_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSpJw6rEPKCVaSuBfUSO8pCwgJfli-iZJ4mcUFx7egCbggbZbdyGBwI1fSoxqkUdM6C0X3u1GwTGOQ-/pub?gid=1841971827&single=true&output=csv';

/**
 * A generic function to handle all API requests to the Google Apps Script backend.
 * It formats the request body as expected by the doPost function.
 * @param {string} action - The specific action to be performed (e.g., 'login', 'saveJournal').
 * @param {object} payload - The data associated with the action.
 * @returns {Promise<any>} - The JSON response from the backend.
 */
const apiRequest = async (action: string, payload: object): Promise<any> => {
  try {
    const response = await fetch(WEBAPP_URL, {
      method: 'POST',
      body: JSON.stringify({ action, ...payload }),
      headers: {
        'Content-Type': 'text/plain;charset=utf-8', // Required for Apps Script to parse postData correctly
      },
    });

    if (!response.ok) {
      throw new Error(`Network response was not ok: ${response.statusText}`);
    }

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.message || 'An API error occurred.');
    }

    return result;
  } catch (error) {
    console.error(`API Error on action "${action}":`, error);
    throw error; // Re-throw the error to be caught by the calling function
  }
};

export const register = async (name: string, email: string, password: string, role: 'Guru' | 'Kepala Sekolah'): Promise<void> => {
  await apiRequest('register', { name, email, password, role });
};

export const login = async (email: string, password: string): Promise<User & { verified: boolean }> => {
  const result = await apiRequest('login', { email, password });
  return result.user; // Backend returns { success: true, user: { ... } }
};

export const getJournals = async (userEmail: string): Promise<JournalEntry[]> => {
  try {
    const result = await apiRequest('getJournals', { userEmail });
    console.log('getJournals result:', result);
    return result.journals || []; // Backend returns { success: true, journals: [...] }
  } catch (error) {
    console.error('Error in getJournals:', error);
    return []; // Return empty array on error
  }
};

export const getAllJournals = async (): Promise<JournalEntry[]> => {
  try {
    const result = await apiRequest('getAllJournals', {});
    console.log('getAllJournals result:', result);
    return result.journals || []; // Backend returns { success: true, journals: [...] }
  } catch (error) {
    console.error('Error in getAllJournals:', error);
    return []; // Return empty array on error
  }
}

export const saveJournal = async (userEmail: string, journalData: Omit<JournalEntry, 'aiFeedback'>): Promise<void> => {
  await apiRequest('saveJournal', { userEmail, journalData });
};

export const deleteJournal = async (userEmail: string, journalId: string): Promise<void> => {
  await apiRequest('deleteJournal', { userEmail, journalId });
};

export const updateFeedback = async (userEmail: string, journalId: string, feedback: string): Promise<void> => {
  await apiRequest('updateFeedback', { userEmail, journalId, feedback });
};

/**
 * Fetches journal data from Google Sheets CSV
 * @returns {Promise<JournalEntry[]>} - Array of journal entries
 */
export const getJournalsFromCSV = async (): Promise<JournalEntry[]> => {
  try {
    console.log('Fetching journals from CSV...');
    console.log('Journal CSV URL:', JOURNAL_CSV_URL);

    // Add timeout to prevent hanging requests
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    const response = await fetch(JOURNAL_CSV_URL, {
      method: 'GET',
      headers: {
        'Accept': 'text/csv, text/plain, */*',
        'Cache-Control': 'no-cache',
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('Google Sheets CSV tidak ditemukan. Periksa link dan pastikan sheet dapat diakses publik.');
      } else if (response.status === 403) {
        throw new Error('Akses ke Google Sheets CSV ditolak. Pastikan sheet dibagikan sebagai publik.');
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    }

    const csvText = await response.text();
    console.log('CSV data received, length:', csvText.length);

    if (!csvText.trim()) {
      throw new Error('File CSV kosong atau tidak berisi data');
    }

    // Parse CSV data
    const journals = parseCSVToJournals(csvText);
    console.log('Parsed journals:', journals.length);

    if (journals.length === 0) {
      throw new Error('Tidak ada data jurnal yang valid ditemukan dalam CSV. Periksa format data.');
    }

    return journals;
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        throw new Error('Timeout: Gagal mengambil data CSV dalam waktu yang ditentukan');
      } else if (error.message.includes('fetch')) {
        throw new Error('Tidak dapat terhubung ke Google Sheets. Periksa koneksi internet.');
      }
    }

    console.error('Error fetching journals from CSV:', error);
    throw new Error(`Error CSV: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Parses CSV text into JournalEntry array
 * @param {string} csvText - Raw CSV data
 * @returns {JournalEntry[]} - Array of journal entries
 */
const parseCSVToJournals = (csvText: string): JournalEntry[] => {
  // Handle both \n and \r\n line endings
  const lines = csvText.split(/\r?\n/).filter(line => line.trim());

  if (lines.length < 2) {
    console.warn('CSV file appears to be empty or has no data rows');
    return [];
  }

  // First line is header
  const headers = lines[0].split(',').map(header => header.replace(/"/g, '').trim());

  console.log('CSV Headers:', headers);
  console.log('Sample data lines:', lines.slice(1, 4));

  // Map header names to expected field names
  const fieldMapping: { [key: string]: string } = {
    'email': 'userEmail',
    'id': 'id',
    'tanggal': 'tanggal',
    'mapel': 'mapel',
    'materi': 'materi',
    'tujuanPembelajaran': 'tujuanPembelajaran',
    'manajemenKelas': 'manajemenKelas',
    'dukunganPsikologis': 'dukunganPsikologis',
    'praktikBaik': 'praktikBaik',
    'submitDate': 'submitDate',
    'feedback': 'feedback'
  };

  const journals: JournalEntry[] = [];

  // Process data rows (skip header)
  for (let i = 1; i < lines.length; i++) {
    try {
      const line = lines[i].trim();
      if (!line) continue; // Skip empty lines

      const values = parseCSVLine(line);
      console.log(`Line ${i + 1} values (${values.length}):`, values);

      if (values.length < 3) {
        console.warn(`Skipping line ${i + 1}: insufficient columns (${values.length})`);
        continue;
      }

      const journal: any = {};

      // Map values to fields based on header positions
      headers.forEach((header, index) => {
        const cleanHeader = header.replace(/"/g, '').trim().toLowerCase();
        const fieldName = fieldMapping[cleanHeader];

        if (fieldName && values[index] !== undefined && values[index] !== '') {
          let value = values[index].replace(/"/g, '').trim();

          // Handle newlines in content fields - preserve them for readability
          if (fieldName === 'manajemenKelas' || fieldName === 'dukunganPsikologis' || fieldName === 'praktikBaik') {
            // Replace multiple spaces with single space but keep newlines
            value = value.replace(/[ ]+/g, ' ');
            // Clean up excessive newlines but preserve intentional ones
            value = value.replace(/\n\s*\n\s*\n/g, '\n\n');
          }

          // Convert submitDate if present
          if (fieldName === 'submitDate' && value) {
            try {
              // Handle different date formats
              let dateValue = value;
              if (dateValue.includes('T')) {
                // ISO format
                journal[fieldName] = new Date(dateValue).toISOString();
              } else {
                // Try to parse as-is, handle various formats
                const parsedDate = new Date(dateValue);
                if (!isNaN(parsedDate.getTime())) {
                  journal[fieldName] = parsedDate.toISOString();
                } else {
                  // Try alternative parsing for common formats
                  const altDate = new Date(dateValue.replace(' ', 'T'));
                  if (!isNaN(altDate.getTime())) {
                    journal[fieldName] = altDate.toISOString();
                  } else {
                    throw new Error('Invalid date');
                  }
                }
              }
            } catch (dateError) {
              console.warn(`Invalid date format for ${fieldName}: "${value}"`);
              journal[fieldName] = new Date().toISOString();
            }
          } else {
            journal[fieldName] = value;
          }
        }
      });

      // Only add if we have minimum required fields
      if (journal.id && journal.userEmail && journal.tanggal && journal.mapel) {
        // Ensure all required fields are present and valid
        const completeJournal: JournalEntry = {
          id: String(journal.id).trim(),
          tanggal: String(journal.tanggal).trim(),
          mapel: String(journal.mapel).trim(),
          materi: journal.materi ? String(journal.materi).trim() : '',
          tujuanPembelajaran: journal.tujuanPembelajaran ? String(journal.tujuanPembelajaran).trim() : '',
          manajemenKelas: journal.manajemenKelas ? String(journal.manajemenKelas).trim() : '',
          dukunganPsikologis: journal.dukunganPsikologis ? String(journal.dukunganPsikologis).trim() : '',
          praktikBaik: journal.praktikBaik ? String(journal.praktikBaik).trim() : '',
          submitDate: journal.submitDate || new Date().toISOString(),
          feedback: journal.feedback ? String(journal.feedback).trim() : '',
          userEmail: String(journal.userEmail).trim(),
          userName: String(journal.userEmail).split('@')[0] || 'Unknown User', // Extract name from email
          aiFeedback: undefined
        };

        journals.push(completeJournal);
        console.log('Added journal:', completeJournal.id, completeJournal.mapel, 'by', completeJournal.userName);
      } else {
        console.warn(`Skipping incomplete journal at line ${i + 1}:`, {
          hasId: !!journal.id,
          hasEmail: !!journal.userEmail,
          hasTanggal: !!journal.tanggal,
          hasMapel: !!journal.mapel,
          journal
        });
      }
    } catch (error) {
      console.warn(`Error parsing line ${i + 1}:`, error, lines[i]);
      continue; // Skip malformed lines
    }
  }

  console.log(`Successfully parsed ${journals.length} journals from CSV`);
  return journals;
};

/**
 * Parses a single CSV line handling quoted values and commas
 * @param {string} line - CSV line to parse
 * @returns {string[]} - Array of values
 */
const parseCSVLine = (line: string): string[] => {
  const values: string[] = [];
  let current = '';
  let inQuotes = false;
  let quoteChar = '';

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (!inQuotes && (char === '"' || char === "'")) {
      // Start of quoted field
      inQuotes = true;
      quoteChar = char;
    } else if (inQuotes && char === quoteChar) {
      if (nextChar === quoteChar) {
        // Escaped quote
        current += quoteChar;
        i++; // Skip next quote
      } else {
        // End of quoted field
        inQuotes = false;
        quoteChar = '';
      }
    } else if (char === ',' && !inQuotes) {
      // End of field (unquoted)
      values.push(current);
      current = '';
    } else {
      current += char;
    }
  }

  // Add the last field
  values.push(current);

  return values;
};

/**
 * Fetches users data from Google Sheets CSV
 * @returns {Promise<User[]>} - Array of users
 */
export const getUsersFromCSV = async (): Promise<User[]> => {
  try {
    console.log('Fetching users from CSV...');
    console.log('Users CSV URL:', USERS_CSV_URL);

    // Add timeout to prevent hanging requests
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    const response = await fetch(USERS_CSV_URL, {
      method: 'GET',
      headers: {
        'Accept': 'text/csv, text/plain, */*',
        'Cache-Control': 'no-cache',
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('Google Sheets Users CSV tidak ditemukan. Periksa link dan pastikan sheet dapat diakses publik.');
      } else if (response.status === 403) {
        throw new Error('Akses ke Google Sheets Users CSV ditolak. Pastikan sheet dibagikan sebagai publik.');
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    }

    const csvText = await response.text();
    console.log('Users CSV data received, length:', csvText.length);

    if (!csvText.trim()) {
      throw new Error('File Users CSV kosong atau tidak berisi data');
    }

    // Parse CSV data
    const users = parseCSVToUsers(csvText);
    console.log('Parsed users:', users.length);

    if (users.length === 0) {
      throw new Error('Tidak ada data user yang valid ditemukan dalam CSV. Periksa format data.');
    }

    return users;
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        throw new Error('Timeout: Gagal mengambil data users CSV dalam waktu yang ditentukan');
      } else if (error.message.includes('fetch')) {
        throw new Error('Tidak dapat terhubung ke Google Sheets Users. Periksa koneksi internet.');
      }
    }

    console.error('Error fetching users from CSV:', error);
    throw new Error(`Error Users CSV: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Parses CSV text into User array
 * @param {string} csvText - Raw CSV data
 * @returns {User[]} - Array of users
 */
const parseCSVToUsers = (csvText: string): User[] => {
  // Handle both \n and \r\n line endings
  const lines = csvText.split(/\r?\n/).filter(line => line.trim());

  if (lines.length < 2) {
    console.warn('Users CSV file appears to be empty or has no data rows');
    return [];
  }

  // First line is header
  const headers = lines[0].split(',').map(header => header.replace(/"/g, '').trim());

  console.log('Users CSV Headers:', headers);
  console.log('Sample users data lines:', lines.slice(1, 4));

  // Map header names to expected field names
  const fieldMapping: { [key: string]: string } = {
    'nama': 'name',
    'email': 'email',
    'password': 'password',
    'role': 'role',
    'verified': 'verified'
  };

  const users: User[] = [];

  // Process data rows (skip header)
  for (let i = 1; i < lines.length; i++) {
    try {
      const line = lines[i].trim();
      if (!line) continue; // Skip empty lines

      const values = parseCSVLine(line);
      console.log(`Users Line ${i + 1} values (${values.length}):`, values);

      if (values.length < 4) {
        console.warn(`Skipping users line ${i + 1}: insufficient columns (${values.length})`);
        continue;
      }

      const user: any = {};

      // Map values to fields based on header positions
      headers.forEach((header, index) => {
        const cleanHeader = header.replace(/"/g, '').trim().toLowerCase();
        const fieldName = fieldMapping[cleanHeader];

        if (fieldName && values[index] !== undefined && values[index] !== '') {
          let value = values[index].replace(/"/g, '').trim();

          // Convert verified to boolean
          if (fieldName === 'verified') {
            user[fieldName] = value.toLowerCase() === 'true' || value === '1';
          } else {
            user[fieldName] = value;
          }
        }
      });

      // Only add if we have minimum required fields
      if (user.name && user.email && user.role) {
        // Ensure role is valid
        if (!['Guru', 'Kepala Sekolah'].includes(user.role)) {
          console.warn(`Invalid role for user ${user.email}: ${user.role}`);
          continue;
        }

        // Ensure all required fields are present and valid
        const completeUser: User = {
          name: String(user.name).trim(),
          email: String(user.email).trim(),
          role: user.role as 'Guru' | 'Kepala Sekolah'
        };

        users.push(completeUser);
        console.log('Added user:', completeUser.email, completeUser.role);
      } else {
        console.warn(`Skipping incomplete user at line ${i + 1}:`, {
          hasName: !!user.name,
          hasEmail: !!user.email,
          hasRole: !!user.role,
          user
        });
      }
    } catch (error) {
      console.warn(`Error parsing users line ${i + 1}:`, error, lines[i]);
      continue; // Skip malformed lines
    }
  }

  console.log(`Successfully parsed ${users.length} users from CSV`);
  return users;
};

/**
 * Fetches subjects data from Google Sheets CSV
 * @returns {Promise<string[]>} - Array of subject names
 */
export const getSubjectsFromCSV = async (): Promise<string[]> => {
  try {
    console.log('Fetching subjects from CSV...');
    console.log('Subjects CSV URL:', SUBJECTS_CSV_URL);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(SUBJECTS_CSV_URL, {
      method: 'GET',
      headers: {
        'Accept': 'text/csv, text/plain, */*',
        'Cache-Control': 'no-cache',
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('Google Sheets Subjects CSV tidak ditemukan.');
      } else if (response.status === 403) {
        throw new Error('Akses ke Google Sheets Subjects CSV ditolak.');
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    }

    const csvText = await response.text();
    console.log('Subjects CSV data received, length:', csvText.length);

    if (!csvText.trim()) {
      throw new Error('File Subjects CSV kosong');
    }

    const subjects = parseCSVToSubjects(csvText);
    console.log('Parsed subjects:', subjects.length);

    return subjects;
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        throw new Error('Timeout: Gagal mengambil data subjects CSV');
      } else if (error.message.includes('fetch')) {
        throw new Error('Tidak dapat terhubung ke Google Sheets Subjects');
      }
    }

    console.error('Error fetching subjects from CSV:', error);
    throw new Error(`Error Subjects CSV: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Parses CSV text into subjects array
 * @param {string} csvText - Raw CSV data
 * @returns {string[]} - Array of subject names
 */
const parseCSVToSubjects = (csvText: string): string[] => {
  const lines = csvText.split(/\r?\n/).filter(line => line.trim());

  if (lines.length < 2) {
    console.warn('Subjects CSV file appears to be empty');
    return [];
  }

  // First line is header
  const headers = lines[0].split(',').map(header => header.replace(/"/g, '').trim());

  console.log('Subjects CSV Headers:', headers);

  const subjects = new Set<string>();

  // Process data rows (skip header)
  for (let i = 1; i < lines.length; i++) {
    try {
      const line = lines[i].trim();
      if (!line) continue;

      const values = parseCSVLine(line);

      if (values.length > 0 && values[0]) {
        const subject = values[0].replace(/"/g, '').trim();
        if (subject) {
          subjects.add(subject);
        }
      }
    } catch (error) {
      console.warn(`Error parsing subjects line ${i + 1}:`, error);
      continue;
    }
  }

  const subjectsArray = Array.from(subjects).sort();
  console.log(`Successfully parsed ${subjectsArray.length} subjects from CSV`);
  return subjectsArray;
};

/**
 * Fetches classes data from Google Sheets CSV
 * @returns {Promise<string[]>} - Array of class names
 */
export const getClassesFromCSV = async (): Promise<string[]> => {
  try {
    console.log('Fetching classes from CSV...');
    console.log('Classes CSV URL:', CLASSES_CSV_URL);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(CLASSES_CSV_URL, {
      method: 'GET',
      headers: {
        'Accept': 'text/csv, text/plain, */*',
        'Cache-Control': 'no-cache',
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('Google Sheets Classes CSV tidak ditemukan.');
      } else if (response.status === 403) {
        throw new Error('Akses ke Google Sheets Classes CSV ditolak.');
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    }

    const csvText = await response.text();
    console.log('Classes CSV data received, length:', csvText.length);

    if (!csvText.trim()) {
      throw new Error('File Classes CSV kosong');
    }

    const classes = parseCSVToClasses(csvText);
    console.log('Parsed classes:', classes.length);

    return classes;
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        throw new Error('Timeout: Gagal mengambil data classes CSV');
      } else if (error.message.includes('fetch')) {
        throw new Error('Tidak dapat terhubung ke Google Sheets Classes');
      }
    }

    console.error('Error fetching classes from CSV:', error);
    throw new Error(`Error Classes CSV: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Parses CSV text into classes array
 * @param {string} csvText - Raw CSV data
 * @returns {string[]} - Array of class names
 */
const parseCSVToClasses = (csvText: string): string[] => {
  const lines = csvText.split(/\r?\n/).filter(line => line.trim());

  if (lines.length < 2) {
    console.warn('Classes CSV file appears to be empty');
    return [];
  }

  // First line is header
  const headers = lines[0].split(',').map(header => header.replace(/"/g, '').trim());

  console.log('Classes CSV Headers:', headers);

  const classes = new Set<string>();

  // Process data rows (skip header)
  for (let i = 1; i < lines.length; i++) {
    try {
      const line = lines[i].trim();
      if (!line) continue;

      const values = parseCSVLine(line);

      if (values.length > 0 && values[0]) {
        const className = values[0].replace(/"/g, '').trim();
        if (className) {
          classes.add(className);
        }
      }
    } catch (error) {
      console.warn(`Error parsing classes line ${i + 1}:`, error);
      continue;
    }
  }

  const classesArray = Array.from(classes).sort();
  console.log(`Successfully parsed ${classesArray.length} classes from CSV`);
  return classesArray;
};