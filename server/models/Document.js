const mongoose = require('mongoose');

const chunkSchema = new mongoose.Schema({
  text: { type: String, required: true },
  embedding: { type: [Number], required: true },
  index: { type: Number, required: true },
});

const documentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    originalName: { type: String, required: true },
    size: { type: Number, required: true },
    pageCount: { type: Number, default: 0 },
    chunks: [chunkSchema],
    rawText: { type: String, default: '' },
    status: { type: String, enum: ['processing', 'ready', 'error'], default: 'processing' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Document', documentSchema);
