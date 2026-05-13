const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  options: [{ type: String }],
  correctAnswer: { type: Number, required: true }, // index into options
  explanation: { type: String, default: '' },
});

const attemptSchema = new mongoose.Schema({
  answers: [{ type: Number }], // user's chosen option indices
  score: { type: Number, required: true },
  total: { type: Number, required: true },
  completedAt: { type: Date, default: Date.now },
});

const quizSchema = new mongoose.Schema(
  {
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    title: { type: String, required: true },
    questions: [questionSchema],
    attempts: [attemptSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Quiz', quizSchema);
