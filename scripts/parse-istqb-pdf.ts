#!/usr/bin/env tsx

/**
 * ISTQB PDF Parser
 * 
 * Extracts questions from PDF files and converts them to JSON format
 * matching the question schema.
 */

import fs from 'fs';
import path from 'path';
import pdf from 'pdf-parse';
import type { Question } from '../src/core/types/question';

interface ParseError {
  pageNumber: number;
  questionNumber?: string;
  rawText: string;
  error: string;
}

interface ParsedQuestion {
  questionNumber: string;
  stem: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  answer: string; // A, B, C, or D
  explanation?: string;
}

// Configuration
const EXAM_ID = 'istqb-ctfl-v4';
const CHINESE_PDF_PATH = '/Users/swj_795/Desktop/ISTQB-ISTQB-CTFL 399题 中文.pdf';
const ENGLISH_PDF_PATH = '/Users/swj_795/Desktop/ISTQB-ISTQB-CTFL 英文.pdf';
const OUTPUT_DIR = path.join(__dirname, '../src/content/exams/istqb-ctfl-v4');
const REPORT_FILE = path.join(__dirname, '../parse-report.txt');

/**
 * Extract text from PDF
 */
async function extractTextFromPDF(pdfPath: string): Promise<string> {
  const dataBuffer = fs.readFileSync(pdfPath);
  const data = await pdf(dataBuffer);
  return data.text;
}

/**
 * Parse question number from text
 * Handles formats like: Q1, Question 1, 1., etc.
 */
function parseQuestionNumber(text: string): string | null {
  // Try various patterns
  const patterns = [
    /^Q\s*(\d+)/i,
    /^Question\s*(\d+)/i,
    /^(\d+)\./,
    /^(\d+)\s*[\.\)]/,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      return match[1].padStart(4, '0'); // Pad to 4 digits
    }
  }

  return null;
}

/**
 * Parse answer from text
 * Handles formats like: Answer: A, Correct Answer: B, etc.
 */
function parseAnswer(text: string): string | null {
  const patterns = [
    /(?:Answer|正确答案|答案)[:\s]*([A-D])/i,
    /(?:Correct|正确)[:\s]*([A-D])/i,
    /^([A-D])$/,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      return match[1].toUpperCase();
    }
  }

  return null;
}

/**
 * Parse options from text
 * Looks for A., B., C., D. patterns
 */
function parseOptions(text: string): { A: string; B: string; C: string; D: string } | null {
  const optionPattern = /([A-D])[\.\)]\s*(.+?)(?=\s+[A-D][\.\)]|$)/gs;
  const options: { [key: string]: string } = {};

  let match;
  while ((match = optionPattern.exec(text)) !== null) {
    const key = match[1].toUpperCase();
    const value = match[2].trim();
    if (key >= 'A' && key <= 'D') {
      options[key] = value;
    }
  }

  // Check if we have all 4 options
  if (options.A && options.B && options.C && options.D) {
    return {
      A: options.A,
      B: options.B,
      C: options.C,
      D: options.D,
    };
  }

  return null;
}

/**
 * Extract explanation from text
 * Usually comes after "Explanation:", "解释:", etc.
 */
function parseExplanation(text: string): string | undefined {
  const patterns = [
    /(?:Explanation|解释)[:\s]*(.+?)(?=\s*(?:Q\d+|Question|\d+\.)|$)/is,
    /(?:Explanation|解释)[:\s]*(.+)/is,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      return match[1].trim();
    }
  }

  return undefined;
}

/**
 * Parse a single question from text block
 */
function parseQuestion(textBlock: string, pageNumber: number): ParsedQuestion | null {
  const lines = textBlock.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  const fullText = textBlock;

  // Extract question number
  const questionNumber = parseQuestionNumber(fullText);
  if (!questionNumber) {
    return null;
  }

  // Extract options
  const options = parseOptions(fullText);
  if (!options) {
    return null;
  }

  // Extract answer
  const answer = parseAnswer(fullText);
  if (!answer) {
    return null;
  }

  // Extract stem (everything before options)
  const optionStartIndex = fullText.search(/[A-D][\.\)]/);
  const stem = optionStartIndex > 0 
    ? fullText.substring(0, optionStartIndex).replace(/^Q\d+[\.\)]?\s*/i, '').trim()
    : fullText.split(/[A-D][\.\)]/)[0].trim();

  // Extract explanation
  const explanation = parseExplanation(fullText);

  return {
    questionNumber,
    stem,
    options,
    answer,
    explanation,
  };
}

/**
 * Split text into question blocks
 * This is a heuristic approach - may need adjustment based on actual PDF format
 */
function splitIntoQuestions(text: string): string[] {
  // Try to split by question patterns
  const questionPatterns = [
    /(?=Q\d+)/gi,
    /(?=Question\s+\d+)/gi,
    /(?=^\d+\.)/gm,
  ];

  let questions: string[] = [];
  
  // Try first pattern
  const matches = text.split(/(?=Q\d+)/i);
  if (matches.length > 1) {
    questions = matches.filter(q => q.trim().length > 0);
  } else {
    // Fallback: split by numbered patterns
    const numberedMatches = text.split(/(?=^\d+\.)/m);
    questions = numberedMatches.filter(q => q.trim().length > 0);
  }

  return questions;
}

/**
 * Convert parsed question to JSON schema format
 */
function toQuestionSchema(
  parsed: ParsedQuestion,
  language: 'en' | 'zh',
  syllabusNodeId?: string
): Question {
  const questionId = `${EXAM_ID}-q${parsed.questionNumber}`;

  return {
    questionId,
    examId: EXAM_ID,
    type: 'single',
    syllabusNodeId: syllabusNodeId || 'ch1', // Default to chapter 1
    stem: {
      en: language === 'en' ? parsed.stem : '',
      zh: language === 'zh' ? parsed.stem : '',
    },
    options: [
      {
        key: 'A',
        text: {
          en: language === 'en' ? parsed.options.A : '',
          zh: language === 'zh' ? parsed.options.A : '',
        },
      },
      {
        key: 'B',
        text: {
          en: language === 'en' ? parsed.options.B : '',
          zh: language === 'zh' ? parsed.options.B : '',
        },
      },
      {
        key: 'C',
        text: {
          en: language === 'en' ? parsed.options.C : '',
          zh: language === 'zh' ? parsed.options.C : '',
        },
      },
      {
        key: 'D',
        text: {
          en: language === 'en' ? parsed.options.D : '',
          zh: language === 'zh' ? parsed.options.D : '',
        },
      },
    ],
    answer: {
      correctKeys: [parsed.answer],
    },
    explanation: {
      en: language === 'en' ? (parsed.explanation || '') : '',
      zh: language === 'zh' ? (parsed.explanation || '') : '',
    },
  };
}

/**
 * Merge Chinese and English questions by question number
 */
function mergeQuestions(
  enQuestions: Question[],
  zhQuestions: Question[]
): Question[] {
  const merged: Question[] = [];
  const zhMap = new Map<string, Question>();

  // Index Chinese questions by question number
  for (const q of zhQuestions) {
    const match = q.questionId.match(/-q(\d+)$/);
    if (match) {
      zhMap.set(match[1], q);
    }
  }

  // Merge English questions with Chinese translations
  for (const enQ of enQuestions) {
    const match = enQ.questionId.match(/-q(\d+)$/);
    if (match) {
      const zhQ = zhMap.get(match[1]);
      
      if (zhQ) {
        // Merge bilingual content
        const mergedQ: Question = {
          ...enQ,
          stem: {
            en: enQ.stem.en,
            zh: zhQ.stem.zh || enQ.stem.zh,
          },
          options: enQ.options.map((opt, idx) => ({
            ...opt,
            text: {
              en: opt.text.en,
              zh: zhQ.options[idx]?.text.zh || opt.text.zh,
            },
          })),
          explanation: {
            en: enQ.explanation.en,
            zh: zhQ.explanation.zh || enQ.explanation.zh,
          },
        };
        merged.push(mergedQ);
      } else {
        // English only
        merged.push(enQ);
      }
    }
  }

  // Add any remaining Chinese-only questions
  for (const [num, zhQ] of zhMap.entries()) {
    const exists = merged.some(q => q.questionId.includes(`-q${num}`));
    if (!exists) {
      merged.push(zhQ);
    }
  }

  // Sort by question number
  return merged.sort((a, b) => {
    const aNum = parseInt(a.questionId.match(/-q(\d+)$/)?.[1] || '0');
    const bNum = parseInt(b.questionId.match(/-q(\d+)$/)?.[1] || '0');
    return aNum - bNum;
  });
}

/**
 * Main parsing function
 */
async function parsePDF(pdfPath: string, language: 'en' | 'zh'): Promise<{
  questions: Question[];
  errors: ParseError[];
}> {
  console.log(`\n📄 Parsing ${language.toUpperCase()} PDF: ${pdfPath}`);
  
  const text = await extractTextFromPDF(pdfPath);
  const questionBlocks = splitIntoQuestions(text);
  
  console.log(`   Found ${questionBlocks.length} potential question blocks`);

  const questions: Question[] = [];
  const errors: ParseError[] = [];

  let pageNumber = 1; // Approximate page number

  for (let i = 0; i < questionBlocks.length; i++) {
    const block = questionBlocks[i];
    pageNumber = Math.floor(i / 5) + 1; // Rough estimate: ~5 questions per page

    try {
      const parsed = parseQuestion(block, pageNumber);
      
      if (parsed) {
        const question = toQuestionSchema(parsed, language);
        questions.push(question);
      } else {
        errors.push({
          pageNumber,
          rawText: block.substring(0, 200), // First 200 chars
          error: 'Failed to parse question structure',
        });
      }
    } catch (error) {
      errors.push({
        pageNumber,
        rawText: block.substring(0, 200),
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  console.log(`   ✅ Successfully parsed ${questions.length} questions`);
  console.log(`   ⚠️  Failed to parse ${errors.length} blocks`);

  return { questions, errors };
}

/**
 * Write parse report
 */
function writeReport(enErrors: ParseError[], zhErrors: ParseError[]): void {
  const report = [
    'ISTQB PDF Parse Report',
    '='.repeat(50),
    `Generated: ${new Date().toISOString()}`,
    '',
    `English PDF Errors: ${enErrors.length}`,
    ...enErrors.map(e => 
      `\nPage ${e.pageNumber}${e.questionNumber ? `, Q${e.questionNumber}` : ''}:\n${e.error}\n${e.rawText}\n`
    ),
    '',
    `Chinese PDF Errors: ${zhErrors.length}`,
    ...zhErrors.map(e => 
      `\nPage ${e.pageNumber}${e.questionNumber ? `, Q${e.questionNumber}` : ''}:\n${e.error}\n${e.rawText}\n`
    ),
  ].join('\n');

  fs.writeFileSync(REPORT_FILE, report, 'utf-8');
  console.log(`\n📋 Parse report written to: ${REPORT_FILE}`);
}

/**
 * Main execution
 */
async function main() {
  console.log('🚀 Starting ISTQB PDF Parser...\n');

  try {
    // Ensure output directory exists
    if (!fs.existsSync(OUTPUT_DIR)) {
      fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    }

    // Parse both PDFs
    const [enResult, zhResult] = await Promise.all([
      parsePDF(ENGLISH_PDF_PATH, 'en'),
      parsePDF(CHINESE_PDF_PATH, 'zh'),
    ]);

    // Merge questions
    console.log('\n🔀 Merging questions...');
    const mergedQuestions = mergeQuestions(enResult.questions, zhResult.questions);
    console.log(`   ✅ Merged ${mergedQuestions.length} questions`);

    // Write output files
    const enOutput = mergedQuestions.map(q => ({
      ...q,
      stem: { en: q.stem.en, zh: q.stem.zh },
      options: q.options.map(opt => ({
        key: opt.key,
        text: { en: opt.text.en, zh: opt.text.zh },
      })),
      explanation: { en: q.explanation.en, zh: q.explanation.zh },
    }));

    const zhOutput = mergedQuestions.map(q => ({
      ...q,
      stem: { en: q.stem.en, zh: q.stem.zh },
      options: q.options.map(opt => ({
        key: opt.key,
        text: { en: opt.text.en, zh: opt.text.zh },
      })),
      explanation: { en: q.explanation.en, zh: q.explanation.zh },
    }));

    const enPath = path.join(OUTPUT_DIR, 'questions.en.json');
    const zhPath = path.join(OUTPUT_DIR, 'questions.zh.json');

    fs.writeFileSync(enPath, JSON.stringify(enOutput, null, 2), 'utf-8');
    fs.writeFileSync(zhPath, JSON.stringify(zhOutput, null, 2), 'utf-8');

    console.log(`\n✅ Output files written:`);
    console.log(`   ${enPath}`);
    console.log(`   ${zhPath}`);

    // Write report
    writeReport(enResult.errors, zhResult.errors);

    console.log('\n✨ Parsing complete!');
  } catch (error) {
    console.error('\n❌ Error:', error);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}
