# AI Study Analyzer — Setup

## Prerequisites
- Node.js 18+
- MongoDB running locally (or a MongoDB Atlas connection string)
- OpenAI API key

## Quick Start

### 1. Install all dependencies
```bash
cd "AI study analyzer"
npm install
npm run install:all
```

### 2. Configure environment
```bash
cd server
copy .env.example .env
```
Edit `server/.env` and fill in:
```
OPENAI_API_KEY=sk-your-key-here
MONGODB_URI=mongodb://localhost:27017/ai-study-analyzer
PORT=5000
CLIENT_URL=http://localhost:5173
```

### 3. Run in development
```bash
# From the root folder:
npm run dev
```
- Frontend: http://localhost:5173  
- Backend:  http://localhost:5000

## How it works

| Feature | How |
|---|---|
| PDF Upload | `multer` → `pdf-parse` → text chunking |
| RAG Chat | OpenAI `text-embedding-3-small` + cosine similarity → `gpt-4o-mini` |
| Quiz | GPT-4o-mini generates JSON MCQs from document text |
| Flashcards | GPT-4o-mini generates front/back pairs; SM-2 spaced repetition |
| Progress | MongoDB tracks quiz scores, flashcard reviews, chat questions |

## Project Structure
```
AI study analyzer/
├── server/
│   ├── index.js              # Express entry point
│   ├── routes/               # documents, chat, quiz, flashcards, progress
│   ├── models/               # Mongoose schemas
│   └── services/
│       ├── openai.js         # Embeddings, RAG, generation
│       └── pdf.js            # PDF parsing + text chunking
└── client/
    └── src/
        ├── pages/            # UploadPage, ChatPage, QuizPage, FlashcardsPage, ProgressPage
        ├── context/          # DocumentContext (active document state)
        └── api.js            # Axios wrappers for all endpoints
```
