const pdfParse = require('pdf-parse');
const fs = require('fs');

async function parsePDF(filePath) {
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);
  return {
    text: data.text,
    pageCount: data.numpages,
  };
}

// Split text into overlapping chunks of ~500 tokens (~400 words)
function chunkText(text, chunkSize = 400, overlap = 50) {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks = [];

  for (let i = 0; i < words.length; i += chunkSize - overlap) {
    const chunk = words.slice(i, i + chunkSize).join(' ');
    if (chunk.trim().length > 20) chunks.push(chunk);
    if (i + chunkSize >= words.length) break;
  }

  return chunks;
}

module.exports = { parsePDF, chunkText };
