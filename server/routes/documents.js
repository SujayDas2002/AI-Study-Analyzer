const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();

const Document = require('../models/Document');
const Progress = require('../models/Progress');
const { parsePDF, chunkText } = require('../services/pdf');
const { getEmbeddings } = require('../services/openai');

const storage = multer.diskStorage({
  destination: path.join(__dirname, '../uploads'),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF files are allowed'));
  },
});

// POST /api/documents/upload
router.post('/upload', upload.single('pdf'), async (req, res, next) => {
  const filePath = req.file?.path;
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const doc = await Document.create({
      name: path.parse(req.file.originalname).name,
      originalName: req.file.originalname,
      size: req.file.size,
      status: 'processing',
    });

    // Respond immediately so the client can poll
    res.status(202).json({ documentId: doc._id, message: 'Processing started' });

    // Process asynchronously
    (async () => {
      try {
        const { text, pageCount } = await parsePDF(filePath);
        const chunks = chunkText(text);

        // Batch embed all chunks
        const embeddings = await getEmbeddings(chunks);

        doc.rawText = text;
        doc.pageCount = pageCount;
        doc.chunks = chunks.map((text, i) => ({ text, embedding: embeddings[i], index: i }));
        doc.status = 'ready';
        await doc.save();

        // Init progress record
        await Progress.create({ documentId: doc._id });
      } catch (err) {
        console.error('Processing error:', err.message);
        await Document.findByIdAndUpdate(doc._id, { status: 'error' });
      } finally {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      }
    })();
  } catch (err) {
    if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
    next(err);
  }
});

// GET /api/documents
router.get('/', async (req, res, next) => {
  try {
    const docs = await Document.find({}, '-chunks -rawText').sort({ createdAt: -1 });
    res.json(docs);
  } catch (err) {
    next(err);
  }
});

// GET /api/documents/:id/status
router.get('/:id/status', async (req, res, next) => {
  try {
    const doc = await Document.findById(req.params.id, 'status name pageCount');
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/documents/:id
router.delete('/:id', async (req, res, next) => {
  try {
    await Document.findByIdAndDelete(req.params.id);
    res.json({ message: 'Document deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
