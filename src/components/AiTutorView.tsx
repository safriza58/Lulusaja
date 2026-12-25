import { useState } from 'react';
import { Bot, Send, AlertCircle, BookOpen } from 'lucide-react';
import type { OptionKey, Question } from '../types';
import { authorizedFetch } from '../lib/apiClient';

interface AiTutorViewProps {
  questions: Question[];
  contextQuestionId?: string | null;
  contextSelectedKey?: OptionKey;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  isAiGeneratedQuestion?: boolean;
}

const QUICK_ACTIONS = [
  { id: 'simpler', label: 'Jelaskan Lebih Sederhana' },
  { id: 'shortcut', label: 'Berikan Cara Cepat' },
  { id: 'why_wrong', label: 'Mengapa Jawaban Saya Salah?' },
  { id: 'another_example', label: 'Berikan Contoh Lain' },
  { id: 'similar_question', label: 'Buatkan Soal Serupa' },
  { id: 'from_basics', label: 'Ajari Saya dari Dasar' },
] as const;

export function AiTutorView({
  questions,
  contextQuestionId,
  contextSelectedKey,
}: AiTutorViewProps) {
  const [selectedQId, setSelectedQId] = useState<string>(contextQuestionId || '');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [remainingQuota, setRemainingQuota] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Halo! Saya Tutor AI LulusAja. Pilih salah satu soal sebagai acuan (opsional) atau tanyakan materi TWK, TIU, maupun TKP yang ingin kamu pahami lebih dalam.',
    },
  ]);

  const activeQuestion = questions.find((q) => q.id === selectedQId);

  async function sendToTutor(
    messageText: string,
    actionType:
      | 'chat'
      | 'simpler'
      | 'shortcut'
      | 'why_wrong'
      | 'another_example'
      | 'similar_question'
      | 'from_basics'
      | 'study_plan' = 'chat'
  ) {
    const trimmed = messageText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const historyPayload = messages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .slice(-6)
        .map((m) => ({ role: m.role as 'user' | 'assistant', text: m.text }));

      const res = await authorizedFetch('/api/ai/tutor', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          actionType,
          questionId: selectedQId || undefined,
          selectedKey: contextQuestionId === selectedQId ? contextSelectedKey : undefined,
          history: historyPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'error',
            text: data.error || 'Terjadi kendala saat menghubungi layanan AI Tutor.',
          },
        ]);
        return;
      }

      if (typeof data.remainingQuota === 'number') {
        setRemainingQuota(data.remainingQuota);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          isAiGeneratedQuestion: Boolean(data.isAiGeneratedQuestion),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'error',
          text: 'Koneksi ke server AI Tutor terputus. Pastikan server berjalan dan coba lagi.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleQuickAction(action: (typeof QUICK_ACTIONS)[number]) {
    const prompt = activeQuestion
      ? `${action.label} untuk soal ${activeQuestion.category} — ${activeQuestion.subcategory} yang dipilih.`
      : `${action.label} untuk topik SKD CPNS yang sedang saya pelajari (persentase TIU / Pancasila / pelayanan publik).`;
    sendToTutor(prompt, action.id);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white">AI Tutor CPNS</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Asisten belajar opsional berbasis data soal terverifikasi. AI tidak mengubah kunci jawaban maupun skor resmi simulasi.
          </p>
        </div>
        {remainingQuota !== null && (
          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Sisa kuota menit ini: {remainingQuota}
          </p>
        )}
      </div>

      {/* Question Context Selector */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 shrink-0">
          <BookOpen className="h-4 w-4 text-blue-700 dark:text-blue-400" />
          <label htmlFor="ai-question-context">Konteks Soal:</label>
        </div>
        <select
          id="ai-question-context"
          value={selectedQId}
          onChange={(e) => setSelectedQId(e.target.value)}
          className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-800 dark:text-slate-100"
        >
          <option value="">Umum (tanpa soal spesifik)</option>
          {questions.map((q) => (
            <option key={q.id} value={q.id}>
              [{q.category}] {q.subcategory} — {q.prompt.slice(0, 70)}...
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() =>
            sendToTutor(
              'Buatkan rencana belajar SKD CPNS 4 minggu yang realistis untuk pemula (1 jam per hari).',
              'study_plan'
            )
          }
          className="rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
        >
          Buat Rencana Belajar
        </button>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2">
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action.id}
            type="button"
            disabled={loading}
            onClick={() => handleQuickAction(action)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-500 hover:text-blue-700 dark:hover:text-blue-400 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors disabled:opacity-50"
          >
            {action.label}
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-[460px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-blue-700 text-white'
                    : m.role === 'error'
                      ? 'border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-300 flex items-start gap-2'
                      : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-100'
                }`}
              >
                {m.role === 'error' && <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />}
                <div>
                  {m.role === 'assistant' && m.isAiGeneratedQuestion && (
                    <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 mb-1">
                      Soal buatan AI — perlu tinjauan editor sebelum masuk bank soal terverifikasi.
                    </p>
                  )}
                  {m.text}
                </div>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-500 pl-2">
              <Bot className="h-4 w-4 animate-pulse text-blue-600" />
              <span>AI Tutor sedang menyusun penjelasan...</span>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendToTutor(input, 'chat');
          }}
          className="border-t border-slate-200 dark:border-slate-800 p-3 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tanyakan soal, rumus TIU, pasal UUD 1945, atau strategi TKP..."
            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || input.trim().length < 2}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 px-4 py-2.5 text-sm font-semibold text-white"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Kirim</span>
          </button>
        </form>
      </div>
    </div>
  );
}
