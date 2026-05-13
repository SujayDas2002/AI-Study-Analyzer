import { useState, useEffect } from 'react';
import { BarChart2, MessageSquare, ClipboardList, Layers, Clock, TrendingUp } from 'lucide-react';
import { progress as progressApi } from '../api';
import { useDocument } from '../context/DocumentContext';

function StatCard({ icon: Icon, label, value, sub, color = 'text-brand-400' }) {
  return (
    <div className="card flex items-center gap-4">
      <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center flex-shrink-0">
        <Icon size={18} className={color} />
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-100">{value}</p>
        <p className="text-xs text-slate-500">{label}</p>
        {sub && <p className="text-xs text-slate-600 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function ScoreBar({ score, total, date }) {
  const pct = Math.round((score / total) * 100);
  const color = pct >= 80 ? 'bg-green-500' : pct >= 60 ? 'bg-yellow-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-slate-500 w-24 flex-shrink-0">
        {new Date(date).toLocaleDateString()}
      </span>
      <div className="flex-1 bg-slate-800 rounded-full h-2">
        <div className={`${color} h-2 rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`text-xs font-medium w-10 text-right ${pct >= 80 ? 'text-green-400' : pct >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>
        {pct}%
      </span>
    </div>
  );
}

function formatTime(secs) {
  if (secs < 60) return `${secs}s`;
  if (secs < 3600) return `${Math.round(secs / 60)}m`;
  return `${(secs / 3600).toFixed(1)}h`;
}

export default function ProgressPage() {
  const { activeDoc } = useDocument();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    load();
  }, [activeDoc]);

  async function load() {
    setLoading(true);
    try {
      const { data } = await progressApi.list(activeDoc?._id);
      setRecords(data);
    } catch {}
    finally { setLoading(false); }
  }

  const total = records.reduce(
    (acc, r) => ({
      quizzes: acc.quizzes + r.quizzesTaken,
      questions: acc.questions + r.totalQuestions,
      correct: acc.correct + r.correctAnswers,
      flashcards: acc.flashcards + r.flashcardsReviewed,
      chat: acc.chat + r.chatQuestions,
      time: acc.time + r.studyTime,
    }),
    { quizzes: 0, questions: 0, correct: 0, flashcards: 0, chat: 0, time: 0 }
  );

  const accuracy = total.questions > 0 ? Math.round((total.correct / total.questions) * 100) : 0;

  if (!activeDoc && records.length === 0 && !loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-3">
        <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center">
          <BarChart2 className="text-slate-500" size={28} />
        </div>
        <p className="text-slate-300 font-medium">No progress data yet</p>
        <p className="text-slate-500 text-sm">Upload a document and start studying to track progress.</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Progress</h1>
        <p className="text-slate-400 text-sm mt-1">
          {activeDoc ? `Showing stats for "${activeDoc.name}"` : 'All documents combined'}
        </p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-500">Loading…</div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <StatCard icon={ClipboardList} label="Quizzes taken" value={total.quizzes} color="text-brand-400" />
            <StatCard icon={TrendingUp} label="Quiz accuracy" value={`${accuracy}%`} sub={`${total.correct}/${total.questions} correct`} color="text-green-400" />
            <StatCard icon={Layers} label="Cards reviewed" value={total.flashcards} color="text-yellow-400" />
            <StatCard icon={MessageSquare} label="Questions asked" value={total.chat} color="text-blue-400" />
            <StatCard icon={Clock} label="Study time" value={formatTime(total.time)} color="text-purple-400" />
          </div>

          {/* Quiz history charts per document */}
          {records.map((rec) => rec.quizHistory?.length > 0 && (
            <div key={rec._id} className="card space-y-4">
              <h2 className="text-sm font-medium text-slate-300">
                Quiz history{rec.documentId?.name ? ` — ${rec.documentId.name}` : ''}
              </h2>
              <div className="space-y-2">
                {rec.quizHistory.slice().reverse().slice(0, 10).map((h, i) => (
                  <ScoreBar key={i} score={h.score} total={h.total} date={h.date} />
                ))}
              </div>
            </div>
          ))}

          {records.every((r) => !r.quizHistory?.length) && total.quizzes === 0 && (
            <div className="card text-center py-8">
              <p className="text-slate-500 text-sm">Take a quiz to see your score history here.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
