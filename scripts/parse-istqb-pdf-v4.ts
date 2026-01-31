#!/usr/bin/env tsx

/**
 * ISTQB PDF Parser V4 - Improved parsing logic
 * 
 * Key improvements:
 * - Better option extraction (handles cases without explicit markers)
 * - Improved stem/option separation
 * - Better handling of fragmented text
 */

import fs from 'fs';
import path from 'path';
import pdf from 'pdf-parse';
import type { Question } from '../src/core/types/question';

const EXAM_ID = 'istqb-ctfl-v4';
const CHINESE_PDF_PATH = '/Users/swj_795/Desktop/ISTQB-ISTQB-CTFL 399题 中文.pdf';
const ENGLISH_PDF_PATH = '/Users/swj_795/Desktop/ISTQB-ISTQB-CTFL 英文.pdf';
const OUTPUT_DIR = path.join(__dirname, '../public/content/exams/istqb-ctfl-v4');
const REPORT_FILE = path.join(__dirname, '../parse-report-v4.txt');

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
 * Extract question content from a block - Improved logic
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
  
  // Strategy 1: Look for explicit option markers (A. B. C. D.)
  const optionMarkers: Array<{ key: string; lineIdx: number; hasText: boolean }> = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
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
  
  // Strategy 2: If we have 4 markers with text, extract options using markers
  const markersWithText = optionMarkers.filter(m => m.hasText);
  if (markersWithText.length >= 4) {
    // Extract options using markers
    for (let i = 0; i < 4; i++) {
      const marker = markersWithText[i];
      const nextMarker = i < 3 ? markersWithText[i + 1] : null;
      const endIdx = nextMarker ? nextMarker.lineIdx : lines.length;
      
      const optionLines: string[] = [];
      for (let j = marker.lineIdx; j < endIdx; j++) {
        let line = lines[j];
        if (j === marker.lineIdx) {
          const match = line.match(/^[A-D][\.\)、：:]\s*(.+)$/);
          if (match) {
            line = match[1];
          }
        }
        if (line && !/^ISTQB/.test(line) && !/^\d+ of \d+$/.test(line) && !/^[A-D]\.?\s*$/.test(line)) {
          optionLines.push(line);
        }
      }
      
      options[marker.key] = optionLines.join(' ').trim();
    }
  } else {
    // Strategy 3: No explicit markers - options are separate lines after question stem
    // Find where question stem ends (usually ends with ?)
    let stemEndIdx = 0;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Question stem usually ends with a question mark
      if (line.includes('?')) {
        stemEndIdx = i + 1;
        break;
      }
      // Or if it's the first line and starts with question keywords
      if (i === 0 && /^(Which|What|How|When|Where|Why|Given|Use|Assume|For|Which of|Which ONE|以下|哪|什么|如何)/i.test(line)) {
        // Check if next lines are part of stem or options
        // If next line is very long (>200 chars), it might be part of stem
        // If next line is shorter and starts with capital, it might be an option
        for (let j = i + 1; j < Math.min(i + 3, lines.length); j++) {
          const nextLine = lines[j];
          if (nextLine.length > 200 || nextLine.includes('?')) {
            stemEndIdx = j + 1;
          } else {
            break;
          }
        }
        if (stemEndIdx === 0) {
          stemEndIdx = i + 1;
        }
        break;
      }
    }
    
    // Options are the lines after stem, before answer
    // Remove empty marker lines (A. B. C. D. without text) and page headers
    const candidateLines = lines.slice(stemEndIdx);
    const cleanLines = candidateLines.filter(l => 
      !/^[A-D]\.?\s*$/.test(l) && 
      !/^ISTQB/.test(l) && 
      !/^\d+ of \d+$/.test(l) &&
      l.length > 0
    );
    
    // Options are typically the last 4 lines before answer
    // But we need to handle cases where options might span multiple lines
    if (cleanLines.length >= 4) {
      const optionKeys = ['A', 'B', 'C', 'D'];
      
      // Simple approach: take last 4-8 lines and try to group them into 4 options
      // Options are usually complete sentences
      const potentialOptions = cleanLines.slice(-8);
      
      // Try to identify 4 distinct options by looking for sentence boundaries
      // Options often start with capital letters and are relatively short (<200 chars per option)
      let optionIdx = 0;
      let currentOption: string[] = [];
      
      for (let i = 0; i < potentialOptions.length && optionIdx < 4; i++) {
        const line = potentialOptions[i];
        
        // Check if this line starts a new option
        // Options usually start with capital letters
        const startsWithCapital = /^[A-Z]/.test(line);
        const isShortEnough = line.length < 250; // Options are usually not extremely long
        
        // If we have a current option and this line looks like a new option start
        if (currentOption.length > 0 && startsWithCapital && isShortEnough && optionIdx < 3) {
          // Save current option
          options[optionKeys[optionIdx]] = currentOption.join(' ').trim();
          optionIdx++;
          currentOption = [line];
        } else {
          // Continue current option
          currentOption.push(line);
        }
      }
      
      // Save last option
      if (optionIdx < 4 && currentOption.length > 0) {
        options[optionKeys[optionIdx]] = currentOption.join(' ').trim();
        optionIdx++;
      }
      
      // Fallback: if we still don't have 4 options, take last 4 lines as-is
      if (optionIdx < 4 && cleanLines.length >= 4) {
        const last4 = cleanLines.slice(-4);
        for (let i = 0; i < 4 && i < last4.length; i++) {
          if (!options[optionKeys[i]] || options[optionKeys[i]].trim() === '') {
            options[optionKeys[i]] = last4[i];
          }
        }
      }
    }
  }
  
  // Extract stem (everything before first option)
  // If we found options, stem is everything before the first option line
  // Otherwise, stem is everything except known option patterns
  let stem = '';
  
  if (options.A && options.B && options.C && options.D) {
    // We found options, so find where they start
    // Stem is everything before the first option
    const firstOptionText = options.A.split(' ')[0]; // First few words of first option
    let stemEndIdx = 0;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Check if this line contains the first option text
      if (line.includes(firstOptionText) || 
          (i > 0 && /^[A-Z]/.test(line) && line.length < 250 && !line.includes('?'))) {
        stemEndIdx = i;
        break;
      }
      // Stem usually ends with a question mark
      if (line.includes('?')) {
        stemEndIdx = i + 1;
        // But might continue if next line is very long (part of stem)
        if (i + 1 < lines.length && lines[i + 1].length > 200) {
          stemEndIdx = i + 2;
        }
      }
    }
    
    const stemLines = lines.slice(0, stemEndIdx);
    stem = stemLines.join(' ').trim();
  } else {
    // Fallback: assume stem is lines that contain ? or are very long
    const stemLines: string[] = [];
    for (const line of lines) {
      if (!/^[A-D][\.\)、：:]/.test(line) && 
          !/^ISTQB/.test(line) && 
          !/^\d+ of \d+$/.test(line)) {
        if (line.includes('?') || line.length > 150) {
          stemLines.push(line);
        } else {
          break; // Likely an option
        }
      }
    }
    stem = stemLines.join(' ').trim();
  }
  
  // Clean stem - remove question number prefix again
  stem = stem
    .replace(/^(?:Question #:|问题编号：)\d+\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  
  const optionsFound = options.A && options.B && options.C && options.D;
  
  if (!optionsFound) {
    return null;
  }
  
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
    'ISTQB PDF Parse Report V4',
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
  console.log('🚀 Starting ISTQB PDF Parser V4 (Improved)...\n');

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
