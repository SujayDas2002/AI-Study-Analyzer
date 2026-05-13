const express = require('express');
const router = express.Router();

const Document = require('../models/Document');
const Progress = require('../models/Progress');
const { answerQuestion } = require('../services/openai');

// POST /api/chat
router.post('/', async (req, res, next) => {
  try {
    const { documentId, question } = req.body;
    if (!documentId || !question?.trim()) {
      return res.status(400).json({ error: 'documentId and question are required' });
    }

    const doc = await Document.findById(documentId);
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    if (doc.status !== 'ready') {
      return res.status(400).json({ error: 'Document is still processing' });
    }

    const result = await answerQuestion(question, doc.chunks);

    await Progress.findOneAndUpdate(
      { documentId },
      { $inc: { chatQuestions: 1 } },
      { upsert: true }
    );

    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
