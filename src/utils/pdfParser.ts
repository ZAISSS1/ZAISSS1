import * as pdfjsLib from 'pdfjs-dist';
import { Question } from '../types';
import { parseQuestions } from './parser';

// Set worker source to CDN to avoid build configuration issues
// We use the version from the library to ensure compatibility
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

export const extractTextFromPdf = async (file: File): Promise<string> => {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let fullText = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(' '); // Join with space to preserve words, but might break lines. 
                  // Actually, for the parser we might want newlines.
                  // Let's try to infer lines based on Y position or just join with newline if it looks like a new line?
                  // Simple approach: join with newline if the item has a different Y, but pdf.js items are often fragmented.
                  // For simplicity in this context, let's try joining with empty string or space and then rely on the regex parser which handles some messiness, 
                  // BUT the parser relies on newlines to separate questions.
                  
    // Better approach for text extraction to preserve layout roughly:
    // This is a simplified extraction. Real layout preservation is hard.
    // Let's try to just join with newlines for now, or spaces.
    // If we join with spaces, the `parseQuestions` might fail if it expects `\n` for separation.
    // The `parseQuestions` splits by `\n`.
    // So we MUST produce newlines.
    
    // Let's try a slightly smarter join:
    // If items are on the same line (approx same transform[5]), join with space.
    // If different line, join with newline.
    
    let lastY = -1;
    let pageString = '';
    
    // Sort items by Y (descending) then X (ascending) to ensure reading order
    const items = textContent.items.map((item: any) => ({
        str: item.str,
        y: item.transform[5],
        x: item.transform[4]
    })).sort((a, b) => {
        if (Math.abs(a.y - b.y) > 5) { // Threshold for "same line"
            return b.y - a.y; // Top to bottom
        }
        return a.x - b.x; // Left to right
    });

    for (const item of items) {
        if (lastY !== -1 && Math.abs(item.y - lastY) > 5) {
            pageString += '\n';
        } else if (lastY !== -1) {
             // Same line, add space if needed (rudimentary)
             // pageString += ' '; 
             // Actually, sometimes pdfjs splits words. Let's just append.
        }
        pageString += item.str;
        lastY = item.y;
    }
    
    fullText += pageString + '\n\n';
  }

  return fullText;
};

export const parsePdfToQuiz = async (file: File, subjectName: string): Promise<{ name: string; questions: Question[] }> => {
    const text = await extractTextFromPdf(file);
    // The text extraction might be messy. We might need to clean it up.
    // The current parser expects: "(Answer) ID、 Question Text"
    // PDF extraction often results in: "(Answer) 1、 Question Text" or "(Answer)\n1、\nQuestion Text"
    // We might need to normalize the text before parsing.
    
    // Simple normalization: ensure newlines are respected around question starts
    // The regex in parser.ts is: /^[(\uff08](\d)[)\uff09]\s+(\d+)、/
    // We need to ensure this pattern appears at the start of a line.
    
    // Let's try to pass the raw text to parseQuestions first.
    // If the extraction is decent, it might work.
    
    // However, since we are using a custom parser, let's try to format the text a bit if possible.
    // For now, let's trust the parser's robustness or improve the parser if needed.
    
    const questions = parseQuestions(text, 'choice');
    
    // Inject bank name
    const questionsWithBank = questions.map(q => ({ ...q, bank: subjectName }));
    
    return {
        name: subjectName,
        questions: questionsWithBank
    };
};
