/**
 * Internationalized text (i18n)
 */
export interface I18nText {
  en: string;
  zh: string;
}

/**
 * Exam configuration with detailed settings
 */
export interface ExamConfig {
  examId: string;
  title: I18nText;
  description: I18nText;
  rules: {
    examMode: {
      questionCount: number;
      durationMinutes: number;
      passPercent: number; // 0-100
    };
    allows: {
      singleChoice: boolean;
      multiChoice: boolean;
    };
  };
  languages: string[]; // e.g., ["en", "zh"]
}

/**
 * Syllabus node represents a chapter or topic in the exam syllabus
 * Tree structure with optional tags/topics
 */
export interface SyllabusNode {
  id: string;
  title: I18nText;
  description?: I18nText;
  children?: SyllabusNode[];
  tags?: string[]; // Optional tags/topics for categorization
  topics?: string[]; // Optional topics for additional categorization
}

/**
 * Exam registry entry (for index.json)
 */
export interface ExamRegistryEntry {
  id: string;
  name: I18nText;
  version: string;
  description: I18nText;
}

/**
 * Legacy Exam interface for backward compatibility
 * @deprecated Use ExamConfig instead
 */
export interface Exam {
  id: string;
  name: {
    en: string;
    zh: string;
  };
  description: {
    en: string;
    zh: string;
  };
  version: string;
  totalQuestions: number;
  examDuration: number; // in minutes
  examQuestionCount: number;
  passingScore: number; // percentage (0-100)
  rules: {
    en: string[];
    zh: string[];
  };
}
