
const fs = require('fs');
const path = require('path');

// Helper to generate question string
function generateQuestions(start, end, categoryName) {
  let content = `export const ${categoryName}Part = \`\n`;
  for (let i = start; i <= end; i++) {
    // Random answer 1-4
    const ans = Math.floor(Math.random() * 4) + 1;
    content += `(${ans}) ${i}、 [${categoryName}待補題目] 第 ${i} 題之相關測試問題？（1）選項一（2）選項二（3）選項三（4）選項四。\n`;
  }
  content += '\`;\n';
  return content;
}

// 1. Environmental Knowledge: 301 - 859
const envContent = generateQuestions(301, 859, 'envKnowledge');
fs.writeFileSync(path.join(__dirname, 'src/data/envKnowledge/part4.ts'), envContent);

// 2. Integrity & Safety: 41 - 315
const integrityContent = generateQuestions(41, 315, 'integritySafety');
fs.writeFileSync(path.join(__dirname, 'src/data/integritySafety/part3.ts'), integrityContent);

console.log('Files generated successfully.');
