import { GoogleGenAI, Type } from "@google/genai";
import type { JournalEntry } from '@/types';

// The application is configured to use the API key from the environment variable `process.env.API_KEY`.
// The user-provided key 'gen-lang-client-0379015821' should be set as the value for this variable in the execution environment.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

const feedbackSchema = {
  type: Type.OBJECT,
  properties: {
    praise: {
      type: Type.STRING,
      description: "Constructive and positive praise about the 'Praktik Baik' (Good Practice) section of the journal. Highlight why it was effective. Must be in Indonesian.",
    },
    suggestion: {
      type: Type.STRING,
      description: "An actionable and specific suggestion to address challenges mentioned in the 'Manajemen Kelas' (Classroom Management) and 'Dukungan Psikologis' (Psychological Support) sections. Must be in Indonesian.",
    },
  },
  required: ["praise", "suggestion"],
};

export const getAIFeedback = async (journal: JournalEntry): Promise<{ praise: string; suggestion: string }> => {
  try {
    const prompt = `
      Analyze the following teacher's reflection journal entry from Indonesia.
      Provide constructive feedback in two parts: praise for the good practice, and a suggestion for the challenges.
      The entire response must be in Indonesian.

      Journal Entry:
      - Mata Pelajaran & Kelas: ${journal.mapel}
      - Manajemen Kelas (Tantangan): ${journal.manajemenKelas}
      - Dukungan Psikologis (Tantangan): ${journal.dukunganPsikologis}
      - Praktik Baik (Keberhasilan): ${journal.praktikBaik}
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: feedbackSchema,
        temperature: 0.7,
      },
    });
    
    const jsonText = response.text.trim();
    const feedback = JSON.parse(jsonText);
    
    return feedback;

  } catch (error) {
    console.error("Error getting AI feedback from Gemini:", error);
    throw new Error("Failed to generate AI feedback. Please check your API key and try again.");
  }
};
