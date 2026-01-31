#!/usr/bin/env tsx

/**
 * ISTQB PDF Parser V3 - Optimized for actual PDF format
 * 
 * Based on analysis of debug files:
 * - English: "Question #:N" format
 * - Chinese: "问题编号：N" format
 * - Options: A. B. C. D. format
 * - Answer: "Answer: X" or "答案：X"
 * - Explanation: "Explanation" or "解释"
 */

import fs from 'fs';
import path from 'path';
import pdf from 'pdf-parse';
import type { Question } from '../src/core/types/question';

const EXAM_ID = 'istqb-ctfl-v4';
const CHINESE_PDF_PATH = '/Users/swj_795/Desktop/ISTQB-ISTQB-CTFL 399题 中文.pdf';
const ENGLISH_PDF_PATH = '/Users/swj_795/Desktop/ISTQB-ISTQB-CTFL 英文.pdf';
const OUTPUT_DIR = path.join(__dirname, '../public/content/exams/istqb-ctfl-v4');
const REPORT_FILE = path.join(__dirname, '../parse-report-v3.txt');

interface ParseError {
  questionNumber: string;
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

/**
 * Clean text
 */
function cleanText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/ISTQB - ISTQB-CTFL\n\d+ of \d+\n/g, '') // Remove page headers
    .replace(/店铺：学习小店66店铺：学习小店66\n/g, '') // Remove shop info
    .trim();
}

/**
 * Extract text from PDF
 */
async function extractTextFromPDF(pdfPath: string): Promise<string> {
  const dataBuffer = fs.readFileSync(pdfPath);
  const data = await pdf(dataBuffer);
  return cleanText(data.text);
}

/**
 * Find all question blocks by splitting on question markers
 */
function findQuestionBlocks(text: string, language: 'en' | 'zh'): Array<{ number: string; content: string }> {
  const blocks: Array<{ number: string; content: string }> = [];
  
  // Pattern for question numbers
  const questionPattern = language === 'en'
    ? /^Question #:(\d+)/gm
    : /^问题编号：(\d+)/gm;
  
  const matches = [...text.matchAll(questionPattern)];
  
  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];
    const questionNum = match[1];
    const startPos = match.index!;
    const endPos = i < matches.length - 1 ? matches[i + 1].index! : text.length;
    const content = text.substring(startPos, endPos).trim();
    
    blocks.push({
      number: questionNum.padStart(4, '0'),
      content,
    });
  }
  
  return blocks;
}

/**
 * Extract question content from a block
 */
function parseQuestionBlock(
  block: { number: string; content: string },
  language: 'en' | 'zh'
): ParsedQuestion | null {
  const { number, content } = block;
  
  // Remove question number prefix
  let text = content.replace(/^(?:Question #:|问题编号：)\d+\s*/i, '').trim();
  
  // Find answer (usually near the end)
  const answerPattern = language === 'en'
    ? /Answer:\s*([A-D])\s*(?=\n|$)/i
    : /答案[：:]\s*([A-D])\s*(?=\n|$)/i;
  
  const answerMatch = text.match(answerPattern);
  if (!answerMatch) {
    return null; // Can't parse without answer
  }
  
  const answer = answerMatch[1].toUpperCase();
  const answerIndex = answerMatch.index!;
  
  // Extract explanation (after answer)
  let explanation: string | undefined;
  const explanationText = text.substring(answerIndex);
  const explanationPattern = language === 'en'
    ? /Explanation\s*(.+?)(?=\s*(?:Question #:|$))/is
    : /解释\s*(.+?)(?=\s*(?:问题编号：|$))/is;
  
  const explanationMatch = explanationText.match(explanationPattern);
  if (explanationMatch) {
    explanation = explanationMatch[1]
      .replace(/Comprehensive and Detailed In-Depth Explanation:\s*/i, '')
      .replace(/全面且详尽的深入解释[：:]\s*/g, '')
      .trim();
  }
  
  // Extract question text (before answer)
  let questionText = text.substring(0, answerIndex).trim();
  
  // Remove page headers and footers
  questionText = questionText
    .replace(/ISTQB - ISTQB-CTFL\n\d+ of \d+\n/g, '')
    .replace(/店铺：学习小店66店铺：学习小店66\n/g, '')
    .trim();
  
  const options: { [key: string]: string } = {};
  const lines = questionText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  
  // Strategy 1: Look for explicit option markers (A. B. C. D. or A) B) C) D))
  // Handle both cases: markers with text, and empty markers (A. B. C. D. on separate lines)
  const optionMarkers: Array<{ key: string; lineIdx: number; hasText: boolean }> = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Match: A. text or A) text or A：text or A、text
    const match = line.match(/^([A-D])[\.\)、：:]\s*(.*)$/);
    if (match) {
      const key = match[1].toUpperCase();
      if (key >= 'A' && key <= 'D') {
        optionMarkers.push({ 
          key, 
          lineIdx: i, 
          hasText: match[2].trim().length > 0 
        });
      }
    }
  }
  
  // If we have empty markers (A. B. C. D. without text), they might be before the question
  // In that case, options come after the question text
  const hasEmptyMarkers = optionMarkers.some(m => !m.hasText);
  
  if (optionMarkers.length >= 4) {
    // Check if markers are empty (A. B. C. D. on separate lines before question)
    if (hasEmptyMarkers) {
      // Options come after the question text, not with markers
      // Find where question text ends (usually after a question mark or last sentence)
      let questionEndIdx = 0;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.includes('?') || 
            /^(Which|What|How|When|Where|Why|Given|Use|Assume|For|Which of|Which ONE)/i.test(line)) {
          questionEndIdx = i + 1;
        }
      }
      
      // Options are the lines after question text
      const optionLines = lines.slice(Math.max(questionEndIdx, optionMarkers[optionMarkers.length - 1].lineIdx + 1));
      const optionKeys = ['A', 'B', 'C', 'D'];
      
      // Extract 4 options from the lines
      let optionIdx = 0;
      let currentOption: string[] = [];
      
      for (const line of optionLines) {
        if (optionIdx >= 4) break;
        // Skip empty markers and page headers
        if (/^[A-D]\.?\s*$/.test(line) || /^ISTQB/.test(line) || /^\d+ of \d+$/.test(line)) {
          continue;
        }
        // If line looks like start of new option (starts with { or number or capital letter)
        if (currentOption.length > 0 && 
            (/^\{/.test(line) || /^\d+/.test(line) || /^[A-Z][^a-z]/.test(line))) {
          options[optionKeys[optionIdx]] = currentOption.join(' ').trim();
          optionIdx++;
          currentOption = [line];
        } else {
          currentOption.push(line);
        }
      }
      
      // Save last option
      if (optionIdx < 4 && currentOption.length > 0) {
        options[optionKeys[optionIdx]] = currentOption.join(' ').trim();
        optionIdx++;
      }
      
      // If we still don't have 4, try taking last 4-6 lines as options
      if (optionIdx < 4) {
        const lastLines = optionLines.filter(l => 
          l.length > 0 && 
          !/^[A-D]\.?\s*$/.test(l) && 
          !/^ISTQB/.test(l) && 
          !/^\d+ of \d+$/.test(l)
        ).slice(-4);
        
        for (let i = 0; i < lastLines.length && i < 4; i++) {
          options[optionKeys[i]] = lastLines[i];
        }
      }
    } else {
      // Extract options using markers (normal case)
      for (let i = 0; i < 4; i++) {
        const marker = optionMarkers[i];
        const nextMarker = i < 3 ? optionMarkers[i + 1] : null;
        const endIdx = nextMarker ? nextMarker.lineIdx : lines.length;
        
        const optionLines: string[] = [];
        for (let j = marker.lineIdx; j < endIdx; j++) {
          let line = lines[j];
          // Remove marker from first line
          if (j === marker.lineIdx) {
            const match = line.match(/^[A-D][\.\)、：:]\s*(.+)$/);
            if (match) {
              line = match[1];
            }
          }
          // Skip empty lines and page markers
          if (line && !/^ISTQB/.test(line) && !/^\d+ of \d+$/.test(line) && !/^[A-D]\.?\s*$/.test(line)) {
            optionLines.push(line);
          }
        }
        
        options[marker.key] = optionLines.join(' ').trim();
      }
    }
  } else {
    // Strategy 2: Options without explicit markers (English format)
    // Options might be:
    // - Separate lines before answer
    // - Inline with question stem
    // - Numbers or short text
    
    // Look for lines that could be options (short lines, numbers, or distinct sentences)
    const candidateLines: Array<{ text: string; idx: number }> = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Skip question markers, page headers, and very long lines (likely part of stem)
      if (!/^(Question|问题|ISTQB|店铺)/i.test(line) &&
          !/^\d+ of \d+$/.test(line) &&
          !/^[A-D]\.?\s*$/.test(line) &&
          line.length > 0) {
        candidateLines.push({ text: line, idx: i });
      }
    }
    
    // If we have at least 4 candidate lines, try to extract options
    // Options are usually the last few lines before answer
    if (candidateLines.length >= 4) {
      // Take last 4-6 lines as potential options
      const potentialOptions = candidateLines.slice(-6);
      const optionKeys = ['A', 'B', 'C', 'D'];
      
      // Try to match 4 consecutive options
      // Options are usually shorter or distinct from the question stem
      let optionIdx = 0;
      for (let i = Math.max(0, potentialOptions.length - 4); i < potentialOptions.length && optionIdx < 4; i++) {
        const candidate = potentialOptions[i];
        // Accept if it's a reasonable option (not too long, or looks like an option)
        if (candidate.text.length < 200 || 
            /^\d+$/.test(candidate.text.trim()) ||
            /^[A-Z]/.test(candidate.text.trim())) {
          options[optionKeys[optionIdx]] = candidate.text;
          optionIdx++;
        }
      }
      
      // If we still don't have 4, try taking last 4 lines regardless
      if (optionIdx < 4 && candidateLines.length >= 4) {
        const last4 = candidateLines.slice(-4);
        for (let i = 0; i < 4; i++) {
          options[optionKeys[i]] = last4[i].text;
        }
      }
    }
    
    // Strategy 3: If still no options, try splitting by common delimiters
    if (!options.A || !options.B || !options.C || !options.D) {
      // Look for patterns like: option1\noption2\noption3\noption4
      // Or: option1, option2, option3, option4
      const textBeforeAnswer = questionText;
      
      // Try splitting by newlines and taking last 4 non-empty lines
      const allLines = textBeforeAnswer.split('\n').map(l => l.trim()).filter(l => l.length > 0);
      const cleanLines = allLines.filter(l => 
        !/^(Question|问题|ISTQB|店铺)/i.test(l) &&
        !/^\d+ of \d+$/.test(l) &&
        !/^[A-D]\.?\s*$/.test(l)
      );
      
      if (cleanLines.length >= 4) {
        const last4 = cleanLines.slice(-4);
        for (let i = 0; i < 4; i++) {
          options[optionKeys[i]] = last4[i];
        }
      }
    }
  }
  
  const optionsFound = options.A && options.B && options.C && options.D;
  
  if (!optionsFound) {
    return null;
  }
  
  // Extract stem (everything before first option)
  let stem = questionText;
  const firstOptionMatch = questionText.match(/[A-D][\.\)、：:]/);
  if (firstOptionMatch && firstOptionMatch.index !== undefined) {
    stem = questionText.substring(0, firstOptionMatch.index).trim();
  } else {
    // Fallback: remove option lines
    const stemLines: string[] = [];
    const lines = questionText.split('\n');
    for (const line of lines) {
      if (!/^[A-D][\.\)、：:]\s*/.test(line.trim())) {
        stemLines.push(line);
      } else {
        break; // Stop at first option
      }
    }
    stem = stemLines.join(' ').trim();
  }
  
  // Clean stem
  stem = stem
    .replace(/^(?:Question #:|问题编号：)\d+\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  
  return {
    questionNumber: number,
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
          en: enQ.stem.en || zhQ.stem.en || '',
          zh: zhQ.stem.zh || enQ.stem.zh || '',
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
 * Parse PDF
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
    try {
      const parsed = parseQuestionBlock(block, language);
      
      if (parsed && parsed.stem && parsed.options.A && parsed.options.B && parsed.options.C && parsed.options.D) {
        const question = toQuestionSchema(parsed, language);
        questions.push(question);
      } else {
        errors.push({
          questionNumber: block.number,
          rawText: block.content.substring(0, 500),
          error: 'Failed to extract complete question structure',
        });
      }
    } catch (error) {
      errors.push({
        questionNumber: block.number,
        rawText: block.content.substring(0, 500),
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
    'ISTQB PDF Parse Report V3',
    '='.repeat(50),
    `Generated: ${new Date().toISOString()}`,
    '',
    `English PDF Errors: ${enErrors.length}`,
    ...enErrors.slice(0, 100).map(e => 
      `\nQ${e.questionNumber}:\n${e.error}\n${e.rawText.substring(0, 300)}\n`
    ),
    enErrors.length > 100 ? `\n... and ${enErrors.length - 100} more errors\n` : '',
    '',
    `Chinese PDF Errors: ${zhErrors.length}`,
    ...zhErrors.slice(0, 100).map(e => 
      `\nQ${e.questionNumber}:\n${e.error}\n${e.rawText.substring(0, 300)}\n`
    ),
    zhErrors.length > 100 ? `\n... and ${zhErrors.length - 100} more errors\n` : '',
  ].join('\n');

  fs.writeFileSync(REPORT_FILE, report, 'utf-8');
  console.log(`\n📋 Parse report written to: ${REPORT_FILE}`);
}

/**
 * Main execution
 */
async function main() {
  console.log('🚀 Starting ISTQB PDF Parser V3 (Optimized)...\n');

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
    
    if (mergedQuestions.length < 399) {
      console.log(`\n⚠️  Warning: Expected 399 questions, but got ${mergedQuestions.length}`);
      console.log(`   Check ${REPORT_FILE} for details on failed parsing.`);
    } else {
      console.log(`\n🎉 Success! All 399 questions parsed successfully!`);
    }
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
