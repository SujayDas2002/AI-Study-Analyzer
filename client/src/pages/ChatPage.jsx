import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, ChevronDown, Loader2, BookOpen } from 'lucide-react';
import { chat as chatApi } from '../api';
import { useDocument } from '../context/DocumentContext';

function Message({ role, content, sources }) {
  const [showSources, setShowSources] = useState(false);
  const isAI = role === 'assistant';

  return (
    <div className={`flex gap-3 ${isAI ? '' : 'flex-row-reverse'}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isAI ? 'bg-brand-600' : 'bg-slate-700'}`}>
        {isAI ? <Bot size={16} /> : <User size={16} />}
      </div>
      <div className={`max-w-[75%] space-y-1 ${isAI ? '' : 'items-end flex flex-col'}`}>
        <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isAI ? 'bg-slate-800 text-slate-100 rounded-tl-sm' : 'bg-brand-600 text-white rounded-tr-sm'
        }`}>
          {content}
        </div>
        {isAI && sources?.length > 0 && (
          <button
            onClick={() => setShowSources((v) => !v)}
            className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-300 transition-colors"
          >
            <BookOpen size={11} /> {sources.length} source{sources.length > 1 ? 's' : ''}
            <ChevronDown size={11} className={`transition-transform ${showSources ? 'rotate-180' : ''}`} />
          </button>
        )}
        {showSources && (
          <div className="space-y-1 mt-1 max-w-full">
            {sources.map((s, i) => (
              <div key={i} className="bg-slate-800/60 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-400">
                <span className="text-slate-500 mr-1">[{i + 1}]</span> {s.text}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ChatPage() {
  const { activeDoc } = useDocument();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(e) {
    e.preventDefault();
    const q = input.trim();
    if (!q || loading || !activeDoc) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: q }]);
    setLoading(true);

    try {
      const { data } = await chatApi.ask(activeDoc._id, q);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.answer, sources: data.sourceChunks },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: '⚠️ ' + (err.response?.data?.error || 'Something went wrong. Please try again.') },
      ]);
    } finally {
      setLoading(false);
    }
  }

  if (!activeDoc) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-3">
        <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center">
          <BookOpen className="text-slate-500" size={28} />
        </div>
        <p className="text-slate-300 font-medium">No document selected</p>
        <p className="text-slate-500 text-sm">Go to Upload and select a document to start chatting.</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="card mb-4 flex items-center gap-3 py-3">
        <div className="w-8 h-8 bg-brand-600/20 rounded-lg flex items-center justify-center">
          <BookOpen size={16} className="text-brand-400" />
        </div>
        <div>
          <p className="text-sm font-medium text-slate-100">{activeDoc.name}</p>
          <p className="text-xs text-slate-500">Ask any question about this document</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1">
        {messages.length === 0 && (
          <div className="text-center py-16 space-y-2">
            <Bot className="mx-auto text-slate-600" size={40} />
            <p className="text-slate-400">Ask a question about <span className="text-slate-200">{activeDoc.name}</span></p>
            <div className="flex flex-wrap gap-2 justify-center mt-4">
              {['Summarize the main topics', 'What are the key concepts?', 'Explain the most important idea'].map((q) => (
                <button
                  key={q}
                  onClick={() => setInput(q)}
                  className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-full transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((msg, i) => (
          <Message key={i} {...msg} />
        ))}
        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center flex-shrink-0">
              <Bot size={16} />
            </div>
            <div className="bg-slate-800 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2">
              <Loader2 size={14} className="animate-spin text-brand-400" />
              <span className="text-sm text-slate-400">Thinking…</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className="mt-4 flex gap-2">
        <input
          className="input flex-1"
          placeholder="Ask a question…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
        />
        <button type="submit" className="btn-primary px-3" disabled={!input.trim() || loading}>
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
