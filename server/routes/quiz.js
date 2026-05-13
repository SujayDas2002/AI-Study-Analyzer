const express = require('express');
const router = express.Router();

const Document = require('../models/Document');
const Quiz = require('../models/Quiz');
const Progress = require('../models/Progress');
const { generateQuiz } = require('../services/openai');

// POST /api/quiz/generate
router.post('/generate', async (req, res, next) => {
  try {
    const { documentId, numQuestions = 10 } = req.body;
    if (!documentId) return res.status(400).json({ error: 'documentId is required' });

    const doc = await Document.findById(documentId, 'rawText status name');
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    if (doc.status !== 'ready') return res.status(400).json({ error: 'Document is still processing' });

    const questions = await generateQuiz(doc.rawText, numQuestions);

    const quiz = await Quiz.create({
      documentId,
      title: `Quiz: ${doc.name}`,
      questions,
    });

    res.json(quiz);
  } catch (err) {
    next(err);
  }
});

// GET /api/quiz?documentId=xxx
router.get('/', async (req, res, next) => {
  try {
    const { documentId } = req.query;
    const filter = documentId ? { documentId } : {};
    const quizzes = await Quiz.find(filter, '-questions.embedding').sort({ createdAt: -1 });
    res.json(quizzes);
  } catch (err) {
    next(err);
  }
});

// GET /api/quiz/:id
router.get('/:id', async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
    res.json(quiz);
  } catch (err) {
    next(err);
  }
});

// POST /api/quiz/:id/submit
router.post('/:id/submit', async (req, res, next) => {
  try {
    const { answers } = req.body; // array of chosen option indices
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

    let correct = 0;
    const results = quiz.questions.map((q, i) => {
      const isCorrect = answers[i] === q.correctAnswer;
      if (isCorrect) correct++;
      return {
        question: q.question,
        userAnswer: answers[i],
        correctAnswer: q.correctAnswer,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const score = correct;
    const total = quiz.questions.length;

    quiz.attempts.push({ answers, score, total });
    await quiz.save();

    // Update progress
    await Progress.findOneAndUpdate(
      { documentId: quiz.documentId },
      {
        $inc: {
          quizzesTaken: 1,
          totalQuestions: total,
          correctAnswers: correct,
        },
        $push: {
          quizHistory: { score, total, date: new Date() },
        },
      },
      { upsert: true }
    );

    res.json({ score, total, percentage: Math.round((correct / total) * 100), results });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/quiz/:id
router.delete('/:id', async (req, res, next) => {
  try {
    await Quiz.findByIdAndDelete(req.params.id);
    res.json({ message: 'Quiz deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
