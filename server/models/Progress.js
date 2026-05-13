const mongoose = require('mongoose');

const progressSchema = new mongoose.Schema(
  {
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    quizzesTaken: { type: Number, default: 0 },
    totalQuestions: { type: Number, default: 0 },
    correctAnswers: { type: Number, default: 0 },
    flashcardsReviewed: { type: Number, default: 0 },
    chatQuestions: { type: Number, default: 0 },
    studyTime: { type: Number, default: 0 }, // seconds
    quizHistory: [
      {
        score: Number,
        total: Number,
        date: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Progress', progressSchema);
