#!/usr/bin/env tsx

/**
 * Debug script to inspect PDF text content
 * Helps understand the actual format before writing parser
 */

import fs from 'fs';
import pdf from 'pdf-parse';

const CHINESE_PDF_PATH = '/Users/swj_795/Desktop/ISTQB-ISTQB-CTFL 399题 中文.pdf';
const ENGLISH_PDF_PATH = '/Users/swj_795/Desktop/ISTQB-ISTQB-CTFL 英文.pdf';

async function debugPDF(pdfPath: string, outputFile: string) {
  console.log(`\n📄 Extracting text from: ${pdfPath}`);
  
  const dataBuffer = fs.readFileSync(pdfPath);
  const data = await pdf(dataBuffer);
  
  console.log(`   Pages: ${data.numpages}`);
  console.log(`   Text length: ${data.text.length} characters`);
  
  // Write full text
  fs.writeFileSync(outputFile, data.text, 'utf-8');
  console.log(`   ✅ Full text written to: ${outputFile}`);
  
  // Show first 2000 characters
  console.log(`\n📝 First 2000 characters:\n`);
  console.log('='.repeat(80));
  console.log(data.text.substring(0, 2000));
  console.log('='.repeat(80));
  
  // Find question patterns
  const qPatterns = [
    /Q\s*\d+/gi,
    /Question\s*#?\s*:?\s*\d+/gi,
    /问题编号[：:]\s*\d+/gi,
    /\d+\.\s+[A-Z\u4e00-\u9fa5]/g,
  ];
  
  console.log(`\n🔍 Question patterns found:\n`);
  for (const pattern of qPatterns) {
    const matches = data.text.match(pattern);
    if (matches) {
      console.log(`   Pattern ${pattern}: ${matches.length} matches`);
      console.log(`   First 10: ${matches.slice(0, 10).join(', ')}`);
    }
  }
}

async function main() {
  console.log('🔍 PDF Debug Tool\n');
  
  try {
    await debugPDF(ENGLISH_PDF_PATH, 'debug-english-pdf.txt');
    await debugPDF(CHINESE_PDF_PATH, 'debug-chinese-pdf.txt');
    
    console.log('\n✨ Debug complete!');
    console.log('   Check debug-english-pdf.txt and debug-chinese-pdf.txt for full content');
  } catch (error) {
    console.error('\n❌ Error:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
