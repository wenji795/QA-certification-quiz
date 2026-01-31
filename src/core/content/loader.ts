import { Exam, ExamRegistryEntry, SyllabusNode } from '../types/exam';
import { Question } from '../types/question';
import { adaptQuestions } from './adapter';

// Re-export types for convenience
export type { ExamRegistryEntry } from '../types/exam';

/**
 * Load exam metadata from exam.json
 */
export async function loadExam(examId: string): Promise<Exam> {
  try {
    const response = await fetch(`/content/exams/${examId}/exam.json`);
    if (!response.ok) {
      throw new Error(`Failed to load exam: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    throw new Error(`Error loading exam ${examId}: ${error}`);
  }
}

/**
 * Load syllabus from syllabus.json
 */
export async function loadSyllabus(examId: string): Promise<SyllabusNode> {
  try {
    const response = await fetch(`/content/exams/${examId}/syllabus.json`);
    if (!response.ok) {
      throw new Error(`Failed to load syllabus: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    throw new Error(`Error loading syllabus for ${examId}: ${error}`);
  }
}

/**
 * Load questions for a specific language
 * Automatically adapts legacy format to new format
 */
export async function loadQuestions(examId: string, language: 'en' | 'zh'): Promise<Question[]> {
  try {
    const url = `/content/exams/${examId}/questions.${language}.json`;
    console.log(`[Loader] Loading questions from: ${url}`);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load questions: ${response.statusText}`);
    }
    const questions = await response.json();
    console.log(`[Loader] Loaded ${questions.length} raw questions from ${language} file`);
    // Adapt legacy format if needed
    const adapted = adaptQuestions(questions, examId);
    console.log(`[Loader] After adaptation: ${adapted.length} questions`);
    return adapted;
  } catch (error) {
    console.error(`[Loader] Error loading questions for ${examId} (${language}):`, error);
    throw new Error(`Error loading questions for ${examId} (${language}): ${error}`);
  }
}

/**
 * Load exam registry (list of all available exams)
 */
export async function loadExamRegistry(): Promise<ExamRegistryEntry[]> {
  try {
    const response = await fetch('/content/exams/index.json');
    if (!response.ok) {
      throw new Error(`Failed to load exam registry: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    throw new Error(`Error loading exam registry: ${error}`);
  }
}

/**
 * Get all question IDs from a syllabus node (recursively)
 * Note: In new schema, questions are linked via syllabusNodeId field, not questionIds
 * This function is kept for backward compatibility but returns empty array
 */
export function getQuestionIdsFromSyllabus(node: SyllabusNode): string[] {
  // New schema doesn't have questionIds in syllabus nodes
  // Questions are linked via their syllabusNodeId field instead
  return [];
}

/**
 * Filter questions by syllabus node IDs
 * In new schema, questions have syllabusNodeId field that links to syllabus nodes
 */
export function filterQuestionsBySyllabusNodes(
  questions: Question[],
  syllabusNodeIds: string[],
  syllabus: SyllabusNode
): Question[] {
  // Collect all node IDs from the specified nodes and their children
  const nodeIdSet = new Set<string>();
  
  function collectNodeIds(node: SyllabusNode) {
    if (syllabusNodeIds.includes(node.id)) {
      nodeIdSet.add(node.id);
      // Also add all children recursively
      if (node.children) {
        node.children.forEach(child => {
          nodeIdSet.add(child.id);
          collectNodeIds(child);
        });
      }
    } else if (node.children) {
      node.children.forEach(collectNodeIds);
    }
  }
  
  collectNodeIds(syllabus);
  
  // Filter questions that belong to any of these nodes
  return questions.filter(q => {
    // Support both old format (id) and new format (questionId, syllabusNodeId)
    const qId = (q as any).id || (q as any).questionId;
    const qSyllabusNodeId = (q as any).syllabusNodeId;
    
    // Check if question belongs to any selected syllabus node
    if (qSyllabusNodeId && nodeIdSet.has(qSyllabusNodeId)) {
      return true;
    }
    
    // Legacy: check if question ID is in the set (for old format)
    return false;
  });
}
