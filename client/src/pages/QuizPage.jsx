import { useState, useEffect } from 'react';
import {
  ClipboardList, Loader2, CheckCircle, XCircle, Trophy, RotateCcw, Sparkles, BookOpen, Trash2,
} from 'lucide-react';
import { quiz as quizApi } from '../api';
import { useDocument } from '../context/DocumentContext';

function QuizCard({ question, index, total, selected, onSelect, showResult }) {
  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500">Question {index + 1} of {total}</span>
        <div className="bg-slate-800 h-1.5 flex-1 mx-4 rounded-full">
          <div
            className="bg-brand-500 h-1.5 rounded-full transition-all"
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </div>
      </div>
      <p className="text-slate-100 font-medium">{question.question}</p>
      <div className="grid gap-2">
        {question.options.map((opt, i) => {
          let cls = 'border border-slate-700 rounded-xl px-4 py-3 text-sm text-left transition-all w-full ';
          if (!showResult) {
            cls += selected === i ? 'border-brand-500 bg-brand-500/10 text-white' : 'hover:border-slate-500 text-slate-300';
          } else {
            if (i === question.correctAnswer) cls += 'border-green-500 bg-green-500/10 text-green-300';
            else if (selected === i && i !== question.correctAnswer) cls += 'border-red-500 bg-red-500/10 text-red-300';
            else cls += 'text-slate-500 opacity-50';
          }
          return (
            <button key={i} className={cls} onClick={() => !showResult && onSelect(i)} disabled={showResult}>
              <span className="font-mono text-xs mr-2 opacity-60">{String.fromCharCode(65 + i)}.</span>
              {opt}
            </button>
          );
        })}
      </div>
      {showResult && question.explanation && (
        <div className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-400">
          <span className="text-slate-300 font-medium">Explanation: </span>{question.explanation}
        </div>
      )}
    </div>
  );
}

function ResultScreen({ score, total, results, onRetake, onNew }) {
  const pct = Math.round((score / total) * 100);
  const color = pct >= 80 ? 'text-green-400' : pct >= 60 ? 'text-yellow-400' : 'text-red-400';

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="card text-center space-y-3">
        <Trophy className="mx-auto text-yellow-400" size={40} />
        <h2 className="text-xl font-bold text-slate-100">Quiz Complete!</h2>
        <p className={`text-5xl font-bold ${color}`}>{pct}%</p>
        <p className="text-slate-400 text-sm">{score} / {total} correct</p>
        <div className="flex gap-3 justify-center pt-2">
          <button className="btn-secondary" onClick={onRetake}><RotateCcw size={14} className="mr-1.5 inline" />Retake</button>
          <button className="btn-primary" onClick={onNew}><Sparkles size={14} className="mr-1.5 inline" />New Quiz</button>
        </div>
      </div>

      <div className="space-y-3">
        {results.map((r, i) => (
          <div key={i} className={`card flex gap-3 items-start ${r.isCorrect ? 'border-green-500/30' : 'border-red-500/30'}`}>
            {r.isCorrect ? <CheckCircle size={16} className="text-green-400 mt-0.5 flex-shrink-0" /> : <XCircle size={16} className="text-red-400 mt-0.5 flex-shrink-0" />}
            <div>
              <p className="text-sm text-slate-200">{r.question}</p>
              {!r.isCorrect && (
                <p className="text-xs text-slate-500 mt-1">
                  You chose: <span className="text-red-400">{r.userAnswer !== undefined ? String.fromCharCode(65 + r.userAnswer) : '—'}</span>
                  {' · '}Correct: <span className="text-green-400">{String.fromCharCode(65 + r.correctAnswer)}</span>
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function QuizPage() {
  const { activeDoc } = useDocument();
  const [quizzes, setQuizzes] = useState([]);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [showAnswer, setShowAnswer] = useState(false);
  const [results, setResults] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [numQ, setNumQ] = useState(10);
  const [error, setError] = useState('');

  useEffect(() => {
    if (activeDoc) loadQuizzes();
  }, [activeDoc]);

  async function loadQuizzes() {
    try {
      const { data } = await quizApi.list(activeDoc._id);
      setQuizzes(data);
    } catch {}
  }

  async function generate() {
    setGenerating(true);
    setError('');
    try {
      const { data } = await quizApi.generate(activeDoc._id, numQ);
      setQuizzes((prev) => [data, ...prev]);
      startQuiz(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  }

  function startQuiz(q) {
    setActiveQuiz(q);
    setCurrentQ(0);
    setAnswers(new Array(q.questions.length).fill(undefined));
    setShowAnswer(false);
    setResults(null);
  }

  function selectAnswer(idx) {
    setAnswers((prev) => { const n = [...prev]; n[currentQ] = idx; return n; });
  }

  function next() {
    if (showAnswer) {
      if (currentQ < activeQuiz.questions.length - 1) {
        setCurrentQ((v) => v + 1);
        setShowAnswer(false);
      } else {
        submitQuiz();
      }
    } else {
      setShowAnswer(true);
    }
  }

  async function submitQuiz() {
    setSubmitting(true);
    try {
      const { data } = await quizApi.submit(activeQuiz._id, answers);
      setResults(data);
    } catch {
      setError('Submit failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteQuiz(id, e) {
    e.stopPropagation();
    await quizApi.delete(id);
    setQuizzes((prev) => prev.filter((q) => q._id !== id));
  }

  if (!activeDoc) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-3">
        <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center">
          <ClipboardList className="text-slate-500" size={28} />
        </div>
        <p className="text-slate-300 font-medium">No document selected</p>
        <p className="text-slate-500 text-sm">Go to Upload and select a document first.</p>
      </div>
    );
  }

  if (results) {
    return <ResultScreen {...results} onRetake={() => startQuiz(activeQuiz)} onNew={() => { setActiveQuiz(null); setResults(null); }} />;
  }

  if (activeQuiz) {
    const q = activeQuiz.questions[currentQ];
    const isLast = currentQ === activeQuiz.questions.length - 1;
    return (
      <div className="max-w-xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold text-slate-100">{activeQuiz.title}</h1>
          <button className="text-slate-500 hover:text-slate-300 text-xs" onClick={() => setActiveQuiz(null)}>Exit</button>
        </div>
        <QuizCard
          question={q}
          index={currentQ}
          total={activeQuiz.questions.length}
          selected={answers[currentQ]}
          onSelect={selectAnswer}
          showResult={showAnswer}
        />
        <div className="flex justify-end">
          <button
            className="btn-primary"
            disabled={answers[currentQ] === undefined || submitting}
            onClick={next}
          >
            {submitting ? <Loader2 size={14} className="animate-spin" /> : showAnswer ? (isLast ? 'Finish' : 'Next') : 'Check'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-slate-100">Quizzes</h1>

      <div className="card space-y-4">
        <h2 className="text-slate-200 font-medium">Generate a new quiz</h2>
        <div className="flex items-center gap-3">
          <label className="text-sm text-slate-400 whitespace-nowrap">Questions:</label>
          <select
            className="input w-28"
            value={numQ}
            onChange={(e) => setNumQ(Number(e.target.value))}
          >
            {[5, 10, 15, 20].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <button className="btn-primary flex items-center gap-2" onClick={generate} disabled={generating}>
            {generating ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            {generating ? 'Generating…' : 'Generate'}
          </button>
        </div>
        {error && <p className="text-red-400 text-sm">{error}</p>}
      </div>

      {quizzes.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Previous Quizzes</h2>
          {quizzes.map((q) => {
            const last = q.attempts?.at(-1);
            return (
              <div
                key={q._id}
                className="card flex items-center gap-3 cursor-pointer hover:border-slate-600 transition-colors"
                onClick={() => startQuiz(q)}
              >
                <ClipboardList size={18} className="text-brand-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-slate-200 text-sm font-medium truncate">{q.title}</p>
                  <p className="text-slate-500 text-xs">{q.questions.length} questions · {q.attempts?.length ?? 0} attempt{q.attempts?.length !== 1 ? 's' : ''}</p>
                </div>
                {last && (
                  <span className={`badge ${Math.round((last.score / last.total) * 100) >= 80 ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                    {Math.round((last.score / last.total) * 100)}%
                  </span>
                )}
                <button onClick={(e) => deleteQuiz(q._id, e)} className="text-slate-600 hover:text-red-400 p-1 transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
