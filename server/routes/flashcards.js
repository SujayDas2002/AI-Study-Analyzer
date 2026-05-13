const express = require('express');
const router = express.Router();

const Document = require('../models/Document');
const Flashcard = require('../models/Flashcard');
const Progress = require('../models/Progress');
const { generateFlashcards } = require('../services/openai');

// POST /api/flashcards/generate
router.post('/generate', async (req, res, next) => {
  try {
    const { documentId, count = 15 } = req.body;
    if (!documentId) return res.status(400).json({ error: 'documentId is required' });

    const doc = await Document.findById(documentId, 'rawText status name');
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    if (doc.status !== 'ready') return res.status(400).json({ error: 'Document is still processing' });

    const cards = await generateFlashcards(doc.rawText, count);

    const flashcards = await Flashcard.insertMany(
      cards.map((c) => ({ documentId, front: c.front, back: c.back }))
    );

    res.json(flashcards);
  } catch (err) {
    next(err);
  }
});

// GET /api/flashcards?documentId=xxx
router.get('/', async (req, res, next) => {
  try {
    const { documentId } = req.query;
    const filter = documentId ? { documentId } : {};
    const cards = await Flashcard.find(filter).sort({ nextReview: 1 });
    res.json(cards);
  } catch (err) {
    next(err);
  }
});

// GET /api/flashcards/due?documentId=xxx  — cards due for review today
router.get('/due', async (req, res, next) => {
  try {
    const { documentId } = req.query;
    const filter = { nextReview: { $lte: new Date() } };
    if (documentId) filter.documentId = documentId;
    const cards = await Flashcard.find(filter).limit(50);
    res.json(cards);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/flashcards/:id/review  — SM-2 spaced repetition update
router.patch('/:id/review', async (req, res, next) => {
  try {
    const { rating } = req.body; // 0=again, 1=hard, 2=good, 3=easy
    if (rating === undefined) return res.status(400).json({ error: 'rating is required' });

    const card = await Flashcard.findById(req.params.id);
    if (!card) return res.status(404).json({ error: 'Flashcard not found' });

    // SM-2 algorithm
    let { interval, easeFactor, repetitions } = card;

    if (rating < 2) {
      repetitions = 0;
      interval = 1;
    } else {
      if (repetitions === 0) interval = 1;
      else if (repetitions === 1) interval = 6;
      else interval = Math.round(interval * easeFactor);

      repetitions += 1;
      easeFactor = Math.max(1.3, easeFactor + 0.1 - (3 - rating) * (0.08 + (3 - rating) * 0.02));
    }

    const nextReview = new Date(Date.now() + interval * 24 * 60 * 60 * 1000);

    const updated = await Flashcard.findByIdAndUpdate(
      req.params.id,
      { interval, easeFactor, repetitions, nextReview, lastRating: rating },
      { new: true }
    );

    await Progress.findOneAndUpdate(
      { documentId: card.documentId },
      { $inc: { flashcardsReviewed: 1 } },
      { upsert: true }
    );

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// POST /api/flashcards  — create a single custom flashcard
router.post('/', async (req, res, next) => {
  try {
    const { documentId, front, back } = req.body;
    if (!documentId || !front || !back) {
      return res.status(400).json({ error: 'documentId, front, and back are required' });
    }
    const card = await Flashcard.create({ documentId, front, back });
    res.status(201).json(card);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/flashcards/:id
router.delete('/:id', async (req, res, next) => {
  try {
    await Flashcard.findByIdAndDelete(req.params.id);
    res.json({ message: 'Flashcard deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
