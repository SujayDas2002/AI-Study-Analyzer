import { Routes, Route, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import {
  BookOpen, MessageSquare, ClipboardList, Layers, BarChart2, ChevronDown, Menu, X,
} from 'lucide-react';

import UploadPage from './pages/UploadPage';
import ChatPage from './pages/ChatPage';
import QuizPage from './pages/QuizPage';
import FlashcardsPage from './pages/FlashcardsPage';
import ProgressPage from './pages/ProgressPage';
import { DocumentContext } from './context/DocumentContext';

const NAV = [
  { to: '/',           label: 'Upload',     Icon: BookOpen },
  { to: '/chat',       label: 'Chat',       Icon: MessageSquare },
  { to: '/quiz',       label: 'Quiz',       Icon: ClipboardList },
  { to: '/flashcards', label: 'Flashcards', Icon: Layers },
  { to: '/progress',   label: 'Progress',   Icon: BarChart2 },
];

export default function App() {
  const [activeDoc, setActiveDoc] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <DocumentContext.Provider value={{ activeDoc, setActiveDoc }}>
      <div className="min-h-screen flex flex-col">
        {/* Top bar */}
        <header className="bg-slate-900 border-b border-slate-800 px-4 h-14 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <BookOpen className="text-brand-400 w-5 h-5" />
            <span className="font-semibold text-slate-100 text-sm">AI Study Analyzer</span>
          </div>

          {activeDoc && (
            <span className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400 badge bg-slate-800">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
              {activeDoc.name}
            </span>
          )}

          <button
            className="sm:hidden text-slate-400"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </header>

        <div className="flex flex-1">
          {/* Sidebar */}
          <nav
            className={`
              fixed sm:static inset-y-0 left-0 z-20 w-56 bg-slate-900 border-r border-slate-800
              flex flex-col pt-14 sm:pt-0 transition-transform duration-200
              ${mobileOpen ? 'translate-x-0' : '-translate-x-full sm:translate-x-0'}
            `}
          >
            <div className="flex flex-col gap-1 p-3 mt-2">
              {NAV.map(({ to, label, Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                      isActive
                        ? 'bg-brand-600 text-white'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
                    }`
                  }
                >
                  <Icon size={16} />
                  {label}
                </NavLink>
              ))}
            </div>
          </nav>

          {/* Overlay for mobile */}
          {mobileOpen && (
            <div
              className="fixed inset-0 z-10 bg-black/50 sm:hidden"
              onClick={() => setMobileOpen(false)}
            />
          )}

          {/* Main content */}
          <main className="flex-1 overflow-auto p-4 sm:p-6">
            <Routes>
              <Route path="/"           element={<UploadPage />} />
              <Route path="/chat"       element={<ChatPage />} />
              <Route path="/quiz"       element={<QuizPage />} />
              <Route path="/flashcards" element={<FlashcardsPage />} />
              <Route path="/progress"   element={<ProgressPage />} />
            </Routes>
          </main>
        </div>
      </div>
    </DocumentContext.Provider>
  );
}
