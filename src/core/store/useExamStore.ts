import { create } from 'zustand';
import { Exam } from '../types/exam';
import { SyllabusNode } from '../types/exam';
import { Question } from '../types/question';
import { Session, LanguageMode, UserProgress } from '../types/session';
import { loadLanguageMode, saveLanguageMode } from '../storage/localStorage';

interface ExamStore {
  // Current exam data
  currentExam: Exam | null;
  currentSyllabus: SyllabusNode | null;
  currentQuestions: Question[];
  
  // Current session
  currentSession: Session | null;
  
  // User progress
  currentProgress: UserProgress | null;
  
  // Language mode
  languageMode: LanguageMode;
  
  // Actions
  setCurrentExam: (exam: Exam) => void;
  setCurrentSyllabus: (syllabus: SyllabusNode) => void;
  setCurrentQuestions: (questions: Question[]) => void;
  setCurrentSession: (session: Session | null) => void;
  setCurrentProgress: (progress: UserProgress) => void;
  setLanguageMode: (mode: LanguageMode) => void;
  resetExam: () => void;
}

export const useExamStore = create<ExamStore>((set) => ({
  currentExam: null,
  currentSyllabus: null,
  currentQuestions: [],
  currentSession: null,
  currentProgress: null,
  languageMode: loadLanguageMode(),
  
  setCurrentExam: (exam) => set({ currentExam: exam }),
  setCurrentSyllabus: (syllabus) => set({ currentSyllabus: syllabus }),
  setCurrentQuestions: (questions) => set({ currentQuestions: questions }),
  setCurrentSession: (session) => set({ currentSession: session }),
  setCurrentProgress: (progress) => set({ currentProgress: progress }),
  setLanguageMode: (mode) => {
    saveLanguageMode(mode);
    set({ languageMode: mode });
  },
  resetExam: () => set({
    currentExam: null,
    currentSyllabus: null,
    currentQuestions: [],
    currentSession: null,
  }),
}));
