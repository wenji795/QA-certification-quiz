import { Exam } from '../types/exam';
import { SyllabusNode } from '../types/exam';
import { Question } from '../types/question';
import { ExamRegistryEntry } from '../types/exam';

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
 */
export async function loadQuestions(examId: string, language: 'en' | 'zh'): Promise<Question[]> {
  try {
    const response = await fetch(`/content/exams/${examId}/questions.${language}.json`);
    if (!response.ok) {
      throw new Error(`Failed to load questions: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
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
 */
export function getQuestionIdsFromSyllabus(node: SyllabusNode): string[] {
  const ids: string[] = [];
  
  if (node.questionIds) {
    ids.push(...node.questionIds);
  }
  
  if (node.children) {
    for (const child of node.children) {
      ids.push(...getQuestionIdsFromSyllabus(child));
    }
  }
  
  return ids;
}

/**
 * Filter questions by syllabus node IDs
 */
export function filterQuestionsBySyllabusNodes(
  questions: Question[],
  syllabusNodeIds: string[],
  syllabus: SyllabusNode
): Question[] {
  const questionIdSet = new Set<string>();
  
  // Collect all question IDs from the specified syllabus nodes
  function collectQuestionIds(node: SyllabusNode) {
    if (syllabusNodeIds.includes(node.id)) {
      const ids = getQuestionIdsFromSyllabus(node);
      ids.forEach(id => questionIdSet.add(id));
    }
    if (node.children) {
      node.children.forEach(collectQuestionIds);
    }
  }
  
  collectQuestionIds(syllabus);
  
  return questions.filter(q => questionIdSet.has(q.id));
}
