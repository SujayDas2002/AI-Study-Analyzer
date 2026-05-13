import { useState, useEffect } from 'react';
import { Layers, Loader2, Sparkles, RotateCcw, ChevronLeft, ChevronRight, Plus, Trash2, BookOpen } from 'lucide-react';
import { flashcards as fcApi } from '../api';
import { useDocument } from '../context/DocumentContext';

const RATINGS = [
  { label: 'Again', value: 0, cls: 'bg-red-600 hover:bg-red-700' },
  { label: 'Hard',  value: 1, cls: 'bg-orange-600 hover:bg-orange-700' },
  { label: 'Good',  value: 2, cls: 'bg-brand-600 hover:bg-brand-700' },
  { label: 'Easy',  value: 3, cls: 'bg-green-600 hover:bg-green-700' },
];

export default function FlashcardsPage() {
  const { activeDoc } = useDocument();
  const [cards, setCards] = useState([]);
  const [studyMode, setStudyMode] = useState(false);
  const [current, setCurrent] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [count, setCount] = useState(15);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');

  useEffect(() => {
    if (activeDoc) loadCards();
  }, [activeDoc]);

  async function loadCards() {
    try {
      const { data } = await fcApi.list(activeDoc._id);
      setCards(data);
    } catch {}
  }

  async function generate() {
    setGenerating(true);
    setError('');
    try {
      const { data } = await fcApi.generate(activeDoc._id, count);
      setCards((prev) => [...data, ...prev]);
    } catch (err) {
      setError(err.response?.data?.error || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  }

  async function rate(rating) {
    const card = cards[current];
    try {
      const { data } = await fcApi.review(card._id, rating);
      setCards((prev) => prev.map((c) => (c._id === data._id ? data : c)));
    } catch {}
    next();
  }

  function next() {
    setFlipped(false);
    setCurrent((v) => Math.min(v + 1, cards.length - 1));
  }

  function prev() {
    setFlipped(false);
    setCurrent((v) => Math.max(v - 1, 0));
  }

  async function deleteCard(id, e) {
    e.stopPropagation();
    await fcApi.delete(id);
    setCards((prev) => prev.filter((c) => c._id !== id));
  }

  async function createCard(e) {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    try {
      const { data } = await fcApi.create(activeDoc._id, newFront, newBack);
      setCards((prev) => [data, ...prev]);
      setNewFront('');
      setNewBack('');
      setShowCreate(false);
    } catch {}
  }

  if (!activeDoc) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-3">
        <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center">
          <Layers className="text-slate-500" size={28} />
        </div>
        <p className="text-slate-300 font-medium">No document selected</p>
        <p className="text-slate-500 text-sm">Go to Upload and select a document first.</p>
      </div>
    );
  }

  if (studyMode && cards.length > 0) {
    const card = cards[current];
    return (
      <div className="max-w-xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold text-slate-100">Study Mode</h1>
          <button className="text-slate-500 hover:text-slate-300 text-xs" onClick={() => setStudyMode(false)}>Exit</button>
        </div>

        <p className="text-xs text-center text-slate-500">{current + 1} / {cards.length}</p>

        {/* Card */}
        <div
          className="card min-h-52 flex flex-col items-center justify-center cursor-pointer select-none text-center gap-3 transition-all hover:border-slate-600"
          onClick={() => setFlipped((v) => !v)}
        >
          <span className="text-xs text-slate-500 uppercase tracking-wider">{flipped ? 'Answer' : 'Question'}</span>
          <p className="text-slate-100 text-lg font-medium leading-relaxed px-4">
            {flipped ? card.back : card.front}
          </p>
          {!flipped && (
            <p className="text-xs text-slate-600 mt-2">Tap to reveal answer</p>
          )}
        </div>

        {flipped ? (
          <div className="grid grid-cols-4 gap-2">
            {RATINGS.map((r) => (
              <button
                key={r.value}
                onClick={() => rate(r.value)}
                className={`${r.cls} text-white text-sm font-medium py-2 rounded-lg transition-colors`}
              >
                {r.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex gap-3 justify-center">
            <button className="btn-secondary" onClick={prev} disabled={current === 0}><ChevronLeft size={16} /></button>
            <button className="btn-secondary" onClick={() => setFlipped(true)}>Show Answer</button>
            <button className="btn-secondary" onClick={next} disabled={current === cards.length - 1}><ChevronRight size={16} /></button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-100">Flashcards</h1>
        {cards.length > 0 && (
          <button className="btn-primary flex items-center gap-2" onClick={() => { setCurrent(0); setFlipped(false); setStudyMode(true); }}>
            <BookOpen size={14} /> Study ({cards.length})
          </button>
        )}
      </div>

      <div className="card space-y-4">
        <div className="flex items-center gap-3 flex-wrap">
          <label className="text-sm text-slate-400 whitespace-nowrap">Generate:</label>
          <select className="input w-24" value={count} onChange={(e) => setCount(Number(e.target.value))}>
            {[10, 15, 20, 25].map((n) => <option key={n} value={n}>{n} cards</option>)}
          </select>
          <button className="btn-primary flex items-center gap-2" onClick={generate} disabled={generating}>
            {generating ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            {generating ? 'Generating…' : 'Generate'}
          </button>
          <button className="btn-secondary flex items-center gap-2" onClick={() => setShowCreate((v) => !v)}>
            <Plus size={14} /> Custom
          </button>
        </div>
        {error && <p className="text-red-400 text-sm">{error}</p>}
      </div>

      {showCreate && (
        <form onSubmit={createCard} className="card space-y-3">
          <h3 className="text-sm font-medium text-slate-300">Create flashcard</h3>
          <input className="input" placeholder="Front (question / term)" value={newFront} onChange={(e) => setNewFront(e.target.value)} />
          <textarea className="input resize-none" rows={3} placeholder="Back (answer / definition)" value={newBack} onChange={(e) => setNewBack(e.target.value)} />
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">Add Card</button>
            <button type="button" className="btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
          </div>
        </form>
      )}

      {cards.length > 0 ? (
        <div className="grid gap-3">
          {cards.map((card) => (
            <div key={card._id} className="card flex gap-4 items-start">
              <div className="flex-1 grid sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Front</p>
                  <p className="text-sm text-slate-200">{card.front}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Back</p>
                  <p className="text-sm text-slate-400">{card.back}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2 flex-shrink-0">
                {card.repetitions > 0 && (
                  <span className="badge bg-slate-800 text-slate-500 text-xs">Rep {card.repetitions}</span>
                )}
                <button onClick={(e) => deleteCard(card._id, e)} className="text-slate-600 hover:text-red-400 transition-colors p-1">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        !generating && (
          <p className="text-center text-slate-600 text-sm py-8">No flashcards yet — generate some above.</p>
        )
      )}
    </div>
  );
}
