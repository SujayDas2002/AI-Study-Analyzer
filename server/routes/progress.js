const express = require('express');
const router = express.Router();
const Progress = require('../models/Progress');

// GET /api/progress?documentId=xxx
router.get('/', async (req, res, next) => {
  try {
    const { documentId } = req.query;
    const filter = documentId ? { documentId } : {};
    const records = await Progress.find(filter).populate('documentId', 'name originalName');
    res.json(records);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/progress/:documentId/study-time
router.patch('/:documentId/study-time', async (req, res, next) => {
  try {
    const { seconds } = req.body;
    if (!seconds) return res.status(400).json({ error: 'seconds is required' });

    const record = await Progress.findOneAndUpdate(
      { documentId: req.params.documentId },
      { $inc: { studyTime: seconds } },
      { upsert: true, new: true }
    );
    res.json(record);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
