#!/usr/bin/env tsx

/**
 * ISTQB PDF Parser V2 - Improved version
 * 
 * More robust parsing with better text extraction and question identification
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
  answer: string;
  explanation?: string;
}

const EXAM_ID = 'istqb-ctfl-v4';
const CHINESE_PDF_PATH = '/Users/swj_795/Desktop/ISTQB-ISTQB-CTFL 399题 中文.pdf';
const ENGLISH_PDF_PATH = '/Users/swj_795/Desktop/ISTQB-ISTQB-CTFL 英文.pdf';
const OUTPUT_DIR = path.join(__dirname, '../src/content/exams/istqb-ctfl-v4');
const REPORT_FILE = path.join(__dirname, '../parse-report-v2.txt');

/**
 * Clean and normalize text
 */
function cleanText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Extract text from PDF with better handling
 */
async function extractTextFromPDF(pdfPath: string): Promise<string> {
  const dataBuffer = fs.readFileSync(pdfPath);
  const data = await pdf(dataBuffer, {
    // Try to preserve layout
    max: 0, // No limit
  });
  return cleanText(data.text);
}

/**
 * Find question blocks more intelligently
 * Looks for patterns like "Q1", "Question 1", "问题编号：1", etc.
 */
function findQuestionBlocks(text: string, language: 'en' | 'zh'): Array<{ start: number; number: string; end?: number }> {
  const blocks: Array<{ start: number; number: string; end?: number }> = [];
  
  // Patterns for question numbers
  const patterns = language === 'en' 
    ? [
        /(?:^|\n)\s*Q\s*(\d+)\s*[\.\)]?\s*(?=\n|$)/gi,
        /(?:^|\n)\s*Question\s*#?\s*:?\s*(\d+)\s*[\.\)]?\s*(?=\n|$)/gi,
        /(?:^|\n)\s*(\d+)\.\s*(?=[A-Z])/g,
      ]
    : [
        /(?:^|\n)\s*问题编号[：:]\s*(\d+)\s*(?=\n|$)/gi,
        /(?:^|\n)\s*Q\s*(\d+)\s*[\.\)]?\s*(?=\n|$)/gi,
        /(?:^|\n)\s*(\d+)\.\s*(?=[\u4e00-\u9fa5A-Z])/g,
      ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const questionNum = match[1];
      const startPos = match.index;
      
      // Check if we already have this question number
      const exists = blocks.find(b => b.number === questionNum);
      if (!exists) {
        blocks.push({
          start: startPos,
          number: questionNum.padStart(4, '0'),
        });
      }
    }
  }

  // Sort by position and set end positions
  blocks.sort((a, b) => a.start - b.start);
  for (let i = 0; i < blocks.length; i++) {
    blocks[i].end = i < blocks.length - 1 
      ? blocks[i + 1].start 
      : text.length;
  }

  return blocks;
}

/**
 * Extract question content from a text block
 */
function extractQuestionContent(
  text: string,
  questionNumber: string,
  language: 'en' | 'zh'
): ParsedQuestion | null {
  // Remove question number prefix
  const cleaned = text.replace(/^(?:Q|Question|问题编号)[\s：:]*\d+[\.\)]?\s*/i, '').trim();
  
  // Find answer first (usually at the end)
  const answerPatterns = language === 'en'
    ? [
        /(?:^|\n)\s*(?:Answer|Correct\s+Answer)[\s：:]*([A-D])\s*(?=\n|$)/i,
        /(?:^|\n)\s*答案[\s：:]*([A-D])\s*(?=\n|$)/i,
      ]
    : [
        /(?:^|\n)\s*答案[\s：:]*([A-D])\s*(?=\n|$)/i,
        /(?:^|\n)\s*(?:Answer|Correct\s+Answer)[\s：:]*([A-D])\s*(?=\n|$)/i,
      ];

  let answer: string | null = null;
  let answerIndex = -1;

  for (const pattern of answerPatterns) {
    const match = cleaned.match(pattern);
    if (match) {
      answer = match[1].toUpperCase();
      answerIndex = match.index || -1;
      break;
    }
  }

  if (!answer) {
    return null; // Can't parse without answer
  }

  // Extract explanation (after answer)
  let explanation: string | undefined;
  if (answerIndex >= 0) {
    const explanationText = cleaned.substring(answerIndex);
    const explanationPatterns = language === 'en'
      ? [
          /Explanation[\s：:]*(.+?)(?=\s*(?:Q\d+|Question|问题编号|\d+\.)|$)/is,
          /解释[\s：:]*(.+?)(?=\s*(?:Q\d+|Question|问题编号|\d+\.)|$)/is,
        ]
      : [
          /解释[\s：:]*(.+?)(?=\s*(?:Q\d+|Question|问题编号|\d+\.)|$)/is,
          /Explanation[\s：:]*(.+?)(?=\s*(?:Q\d+|Question|问题编号|\d+\.)|$)/is,
        ];

    for (const pattern of explanationPatterns) {
      const match = explanationText.match(pattern);
      if (match) {
        explanation = match[1].trim();
        break;
      }
    }
  }

  // Extract question text (before answer)
  const questionText = answerIndex >= 0 
    ? cleaned.substring(0, answerIndex).trim()
    : cleaned.trim();

  // Extract options - look for A. B. C. D. patterns
  const optionPatterns = [
    /([A-D])[\.\)]\s*(.+?)(?=\s+[A-D][\.\)]|$)/gs,
    /([A-D])[\.\)、]\s*(.+?)(?=\s+[A-D][\.\)、]|$)/gs,
    /选项\s*([A-D])[\.\)：:]\s*(.+?)(?=\s+选项\s*[A-D]|$)/gs,
  ];

  const options: { [key: string]: string } = {};
  let optionsFound = false;

  for (const pattern of optionPatterns) {
    const matches = [...questionText.matchAll(pattern)];
    if (matches.length >= 4) {
      for (const match of matches) {
        const key = match[1].toUpperCase();
        const value = match[2].trim();
        if (key >= 'A' && key <= 'D') {
          options[key] = value;
        }
      }
      if (options.A && options.B && options.C && options.D) {
        optionsFound = true;
        break;
      }
    }
  }

  if (!optionsFound) {
    // Try alternative: split by lines and look for A. B. C. D. at line start
    const lines = questionText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const optionMatch = line.match(/^([A-D])[\.\)、：:]\s*(.+)$/);
      if (optionMatch) {
        const key = optionMatch[1].toUpperCase();
        const value = optionMatch[2].trim();
        if (key >= 'A' && key <= 'D') {
          options[key] = value;
        }
      }
    }
    optionsFound = options.A && options.B && options.C && options.D;
  }

  if (!optionsFound) {
    return null; // Can't parse without options
  }

  // Extract stem (everything before options)
  let stem = questionText;
  const firstOptionIndex = questionText.search(/[A-D][\.\)、：:]/);
  if (firstOptionIndex > 0) {
    stem = questionText.substring(0, firstOptionIndex).trim();
  } else {
    // Remove option lines from stem
    const lines = questionText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const stemLines = lines.filter((line, idx) => {
      if (idx < lines.length - 4) return true; // Keep lines before last 4 (likely options)
      return !/^[A-D][\.\)、：:]/.test(line);
    });
    stem = stemLines.join(' ').trim();
  }

  // Clean stem - remove question number if still present
  stem = stem.replace(/^(?:Q|Question|问题编号)[\s：:]*\d+[\.\)]?\s*/i, '').trim();

  return {
    questionNumber,
    stem,
    options: {
      A: options.A || '',
      B: options.B || '',
      C: options.C || '',
      D: options.D || '',
    },
    answer,
    explanation,
  };
}

/**
 * Convert to question schema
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
    syllabusNodeId: syllabusNodeId || 'ch1',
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
 * Merge questions by question number
 */
function mergeQuestions(
  enQuestions: Question[],
  zhQuestions: Question[]
): Question[] {
  const merged: Question[] = [];
  const enMap = new Map<string, Question>();
  const zhMap = new Map<string, Question>();

  // Index by question number
  for (const q of enQuestions) {
    const match = q.questionId.match(/-q(\d+)$/);
    if (match) {
      enMap.set(match[1], q);
    }
  }

  for (const q of zhQuestions) {
    const match = q.questionId.match(/-q(\d+)$/);
    if (match) {
      zhMap.set(match[1], q);
    }
  }

  // Get all question numbers
  const allNumbers = new Set([...enMap.keys(), ...zhMap.keys()]);
  const sortedNumbers = Array.from(allNumbers).sort((a, b) => parseInt(a) - parseInt(b));

  // Merge
  for (const num of sortedNumbers) {
    const enQ = enMap.get(num);
    const zhQ = zhMap.get(num);

    if (enQ && zhQ) {
      // Merge bilingual
      const mergedQ: Question = {
        ...enQ,
        stem: {
          en: enQ.stem.en || zhQ.stem.en,
          zh: zhQ.stem.zh || enQ.stem.zh,
        },
        options: enQ.options.map((opt, idx) => ({
          ...opt,
          text: {
            en: opt.text.en || zhQ.options[idx]?.text.en || '',
            zh: zhQ.options[idx]?.text.zh || opt.text.zh || '',
          },
        })),
        explanation: {
          en: enQ.explanation.en || zhQ.explanation.en || '',
          zh: zhQ.explanation.zh || enQ.explanation.zh || '',
        },
      };
      merged.push(mergedQ);
    } else if (enQ) {
      merged.push(enQ);
    } else if (zhQ) {
      merged.push(zhQ);
    }
  }

  return merged;
}

/**
 * Parse PDF with improved logic
 */
async function parsePDF(pdfPath: string, language: 'en' | 'zh'): Promise<{
  questions: Question[];
  errors: ParseError[];
}> {
  console.log(`\n📄 Parsing ${language.toUpperCase()} PDF: ${path.basename(pdfPath)}`);
  
  const text = await extractTextFromPDF(pdfPath);
  console.log(`   Extracted ${text.length} characters`);
  
  // Find question blocks
  const blocks = findQuestionBlocks(text, language);
  console.log(`   Found ${blocks.length} question blocks`);

  const questions: Question[] = [];
  const errors: ParseError[] = [];

  for (const block of blocks) {
    const blockText = text.substring(block.start, block.end || text.length);
    const pageNumber = Math.floor(block.start / 2000) + 1; // Rough estimate

    try {
      const parsed = extractQuestionContent(blockText, block.number, language);
      
      if (parsed && parsed.stem && parsed.options.A && parsed.options.B && parsed.options.C && parsed.options.D) {
        const question = toQuestionSchema(parsed, language);
        questions.push(question);
      } else {
        errors.push({
          pageNumber,
          questionNumber: block.number,
          rawText: blockText.substring(0, 300),
          error: 'Failed to extract complete question structure',
        });
      }
    } catch (error) {
      errors.push({
        pageNumber,
        questionNumber: block.number,
        rawText: blockText.substring(0, 300),
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  console.log(`   ✅ Successfully parsed ${questions.length} questions`);
  console.log(`   ⚠️  Failed to parse ${errors.length} blocks`);

  return { questions, errors };
}

/**
 * Write report
 */
function writeReport(enErrors: ParseError[], zhErrors: ParseError[]): void {
  const report = [
    'ISTQB PDF Parse Report V2',
    '='.repeat(50),
    `Generated: ${new Date().toISOString()}`,
    '',
    `English PDF Errors: ${enErrors.length}`,
    ...enErrors.slice(0, 50).map(e => 
      `\nPage ${e.pageNumber}${e.questionNumber ? `, Q${e.questionNumber}` : ''}:\n${e.error}\n${e.rawText.substring(0, 200)}\n`
    ),
    enErrors.length > 50 ? `\n... and ${enErrors.length - 50} more errors\n` : '',
    '',
    `Chinese PDF Errors: ${zhErrors.length}`,
    ...zhErrors.slice(0, 50).map(e => 
      `\nPage ${e.pageNumber}${e.questionNumber ? `, Q${e.questionNumber}` : ''}:\n${e.error}\n${e.rawText.substring(0, 200)}\n`
    ),
    zhErrors.length > 50 ? `\n... and ${zhErrors.length - 50} more errors\n` : '',
  ].join('\n');

  fs.writeFileSync(REPORT_FILE, report, 'utf-8');
  console.log(`\n📋 Parse report written to: ${REPORT_FILE}`);
}

/**
 * Main execution
 */
async function main() {
  console.log('🚀 Starting ISTQB PDF Parser V2 (Improved)...\n');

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
      questionId: q.questionId,
      examId: q.examId,
      type: q.type,
      syllabusNodeId: q.syllabusNodeId,
      tags: q.tags,
      stem: { en: q.stem.en, zh: q.stem.zh },
      options: q.options.map(opt => ({
        key: opt.key,
        text: { en: opt.text.en, zh: opt.text.zh },
      })),
      answer: q.answer,
      explanation: { en: q.explanation.en, zh: q.explanation.zh },
      keywords: q.keywords,
      difficulty: q.difficulty,
    }));

    const zhOutput = [...enOutput]; // Same structure for both files

    const enPath = path.join(OUTPUT_DIR, 'questions.en.json');
    const zhPath = path.join(OUTPUT_DIR, 'questions.zh.json');

    fs.writeFileSync(enPath, JSON.stringify(enOutput, null, 2), 'utf-8');
    fs.writeFileSync(zhPath, JSON.stringify(zhOutput, null, 2), 'utf-8');

    console.log(`\n✅ Output files written:`);
    console.log(`   ${enPath}`);
    console.log(`   ${zhPath}`);
    console.log(`   Total questions: ${mergedQuestions.length}`);

    // Write report
    writeReport(enResult.errors, zhResult.errors);

    console.log('\n✨ Parsing complete!');
    console.log(`\n📊 Summary:`);
    console.log(`   English: ${enResult.questions.length} questions parsed, ${enResult.errors.length} errors`);
    console.log(`   Chinese: ${zhResult.questions.length} questions parsed, ${zhResult.errors.length} errors`);
    console.log(`   Merged: ${mergedQuestions.length} total questions`);
  } catch (error) {
    console.error('\n❌ Error:', error);
    if (error instanceof Error) {
      console.error('Stack:', error.stack);
    }
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
