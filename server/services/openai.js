const OpenAI = require('openai');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const EMBED_MODEL = 'text-embedding-3-small';
const CHAT_MODEL = 'gpt-4o-mini';

async function getEmbedding(text) {
  const response = await openai.embeddings.create({
    model: EMBED_MODEL,
    input: text.replace(/\n/g, ' '),
  });
  return response.data[0].embedding;
}

async function getEmbeddings(texts) {
  const response = await openai.embeddings.create({
    model: EMBED_MODEL,
    input: texts.map((t) => t.replace(/\n/g, ' ')),
  });
  return response.data.map((d) => d.embedding);
}

function cosineSimilarity(a, b) {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function retrieveTopChunks(queryEmbedding, chunks, topK = 5) {
  return chunks
    .map((chunk) => ({ ...chunk.toObject?.() ?? chunk, score: cosineSimilarity(queryEmbedding, chunk.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

async function answerQuestion(question, chunks) {
  const queryEmbedding = await getEmbedding(question);
  const topChunks = retrieveTopChunks(queryEmbedding, chunks);
  const context = topChunks.map((c, i) => `[${i + 1}] ${c.text}`).join('\n\n');

  const response = await openai.chat.completions.create({
    model: CHAT_MODEL,
    messages: [
      {
        role: 'system',
        content:
          'You are a helpful study assistant. Answer the user\'s question based on the provided context from their study material. Be clear, accurate, and educational. If the answer is not in the context, say so honestly.',
      },
      {
        role: 'user',
        content: `Context from study material:\n\n${context}\n\nQuestion: ${question}`,
      },
    ],
    temperature: 0.3,
  });

  return {
    answer: response.choices[0].message.content,
    sourceChunks: topChunks.map((c) => ({ text: c.text.slice(0, 200) + '...', score: c.score })),
  };
}

async function generateQuiz(text, numQuestions = 10) {
  const response = await openai.chat.completions.create({
    model: CHAT_MODEL,
    messages: [
      {
        role: 'system',
        content: `You are an expert quiz generator. Create exactly ${numQuestions} multiple-choice questions from the provided study material. Each question must have 4 options (A, B, C, D) with exactly one correct answer. Return a JSON array with this exact structure:
[
  {
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0,
    "explanation": "Brief explanation of why this is correct"
  }
]
correctAnswer is the 0-based index of the correct option. Return ONLY valid JSON, no markdown.`,
      },
      {
        role: 'user',
        content: `Generate ${numQuestions} quiz questions from this material:\n\n${text.slice(0, 12000)}`,
      },
    ],
    temperature: 0.5,
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0].message.content;
  const parsed = JSON.parse(content);
  // Handle both array and {questions: [...]} shapes
  return Array.isArray(parsed) ? parsed : parsed.questions ?? parsed[Object.keys(parsed)[0]];
}

async function generateFlashcards(text, count = 15) {
  const response = await openai.chat.completions.create({
    model: CHAT_MODEL,
    messages: [
      {
        role: 'system',
        content: `You are an expert flashcard creator. Create exactly ${count} flashcards from the provided study material. Each flashcard should have a concise question/term on the front and a clear answer/definition on the back. Return a JSON object with a "flashcards" array:
{
  "flashcards": [
    { "front": "Term or question", "back": "Definition or answer" }
  ]
}
Return ONLY valid JSON, no markdown.`,
      },
      {
        role: 'user',
        content: `Create ${count} flashcards from this material:\n\n${text.slice(0, 12000)}`,
      },
    ],
    temperature: 0.5,
    response_format: { type: 'json_object' },
  });

  const parsed = JSON.parse(response.choices[0].message.content);
  return parsed.flashcards ?? parsed[Object.keys(parsed)[0]];
}

module.exports = { getEmbedding, getEmbeddings, answerQuestion, generateQuiz, generateFlashcards };
