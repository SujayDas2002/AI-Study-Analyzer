const mongoose = require('mongoose');

const flashcardSchema = new mongoose.Schema(
  {
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    front: { type: String, required: true },
    back: { type: String, required: true },
    // Spaced repetition fields
    interval: { type: Number, default: 1 },     // days until next review
    easeFactor: { type: Number, default: 2.5 }, // SM-2 ease factor
    repetitions: { type: Number, default: 0 },
    nextReview: { type: Date, default: Date.now },
    lastRating: { type: Number, default: null }, // 0=again, 1=hard, 2=good, 3=easy
  },
  { timestamps: true }
);

module.exports = mongoose.model('Flashcard', flashcardSchema);
