import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCw, Star } from 'lucide-react';
import type { ExamCategory } from '../types';
import {
  STATIC_FLASHCARD_DECK,
  updateFlashcardProgress,
  type FlashcardProgressRecord,
} from '../data/flashcards';

interface FlashcardsViewProps {
  progress: Record<string, FlashcardProgressRecord>;
  onUpdateProgress: (next: Record<string, FlashcardProgressRecord>) => void;
}

export function FlashcardsView({ progress, onUpdateProgress }: FlashcardsViewProps) {
  const [filterCat, setFilterCat] = useState<'ALL' | 'FAV' | 'DUE' | ExamCategory>('ALL');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const nowIso = new Date().toISOString();

  const filteredDeck = useMemo(() => {
    return STATIC_FLASHCARD_DECK.filter((card) => {
      const rec = progress[card.id];
      if (filterCat === 'FAV') return Boolean(rec?.favorite);
      if (filterCat === 'DUE') return !rec || rec.nextReviewAt <= nowIso;
      if (filterCat !== 'ALL') return card.category === filterCat;
      return true;
    });
  }, [filterCat, progress, nowIso]);

  const safeIdx = Math.min(currentIdx, Math.max(0, filteredDeck.length - 1));
  const current = filteredDeck[safeIdx];
  const currentRec = current ? progress[current.id] : undefined;

  const reviewedCount = Object.keys(progress).length;
  const favCount = Object.values(progress).filter((p) => p.favorite).length;
  const dueCount = STATIC_FLASHCARD_DECK.filter(
    (c) => !progress[c.id] || progress[c.id].nextReviewAt <= nowIso
  ).length;

  function handleRate(rating: 'easy' | 'medium' | 'hard') {
    if (!current) return;
    const updated = updateFlashcardProgress(currentRec, current.id, rating);
    onUpdateProgress({ ...progress, [current.id]: updated });
    setFlipped(false);
    if (safeIdx < filteredDeck.length - 1) {
      setCurrentIdx((i) => i + 1);
    } else {
      setCurrentIdx(0);
    }
  }

  function handleToggleFav() {
    if (!current) return;
    const base: FlashcardProgressRecord = currentRec ?? {
      cardId: current.id,
      difficulty: 'medium',
      repetitions: 0,
      intervalDays: 1,
      nextReviewAt: nowIso,
      lastReviewedAt: nowIso,
      favorite: false,
    };
    onUpdateProgress({
      ...progress,
      [current.id]: { ...base, favorite: !base.favorite },
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF]">
            Pengulangan Berjarak Otomatis · Kartu Statis Terverifikasi
          </p>
          <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
            Flashcard Pintar
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Ketuk kartu untuk melihat jawaban dan nilai tingkat penguasaan agar jadwal ulang diatur otomatis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
          <span>{reviewedCount}/{STATIC_FLASHCARD_DECK.length} dipelajari</span>
          <span aria-hidden="true">·</span>
          <span>{dueCount} jatuh tempo</span>
          <span aria-hidden="true">·</span>
          <span>{favCount} favorit</span>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 w-fit">
        {([
          { id: 'ALL', label: 'Semua' },
          { id: 'DUE', label: 'Tantangan Harian' },
          { id: 'TWK', label: 'TWK' },
          { id: 'TIU', label: 'TIU' },
          { id: 'TKP', label: 'TKP' },
          { id: 'FAV', label: 'Favorit' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setFilterCat(t.id);
              setCurrentIdx(0);
              setFlipped(false);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
              filterCat === t.id
                ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {!current ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center">
          <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {filterCat === 'FAV'
              ? 'Belum ada flashcard favorit. Tandai bintang pada kartu yang ingin Anda ulang.'
              : 'Semua kartu pada filter ini sudah selesai diulang untuk sementara.'}
          </p>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto space-y-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>
              {current.category} · {current.topic}
            </span>
            <span>
              Kartu {safeIdx + 1} / {filteredDeck.length}
            </span>
          </div>

          {/* Flip Card Container (compositor-only transform) */}
          <button
            type="button"
            onClick={() => setFlipped((v) => !v)}
            aria-label={flipped ? 'Tampilkan pertanyaan kartu' : 'Balik kartu untuk melihat jawaban'}
            className="w-full min-h-[260px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-left flex flex-col justify-between transition-transform duration-200 hover:border-[#0F766E] dark:hover:border-[#2DD4BF] active:scale-[0.99]"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                {flipped ? 'Jawaban & Penjelasan' : 'Pertanyaan'}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                <RotateCw className="h-3.5 w-3.5" />
                Ketuk untuk membalik
              </span>
            </div>

            <div className="my-6">
              {flipped ? (
                <div className="space-y-4">
                  <p className="text-base sm:text-lg font-medium text-navy-900 dark:text-white leading-relaxed">
                    {current.back}
                  </p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 pt-3 border-t border-slate-100 dark:border-slate-800 leading-relaxed">
                    Tips cepat: {current.tip}
                  </p>
                </div>
              ) : (
                <p className="text-lg sm:text-xl font-bold text-navy-900 dark:text-white leading-snug">
                  {current.front}
                </p>
              )}
            </div>

            <p className="text-[11px] text-slate-400 tabular-nums">
              {currentRec
                ? `Terakhir: ${currentRec.difficulty === 'easy' ? 'Mudah' : currentRec.difficulty === 'medium' ? 'Sedang' : 'Sulit'} · Interval ${currentRec.intervalDays} hari`
                : 'Belum pernah dinilai'}
            </p>
          </button>

          {/* Rating & Nav Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Kartu sebelumnya"
                onClick={() => {
                  setFlipped(false);
                  setCurrentIdx((i) => (i > 0 ? i - 1 : filteredDeck.length - 1));
                }}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-slate-600 dark:text-slate-300"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleToggleFav}
                aria-label={currentRec?.favorite ? 'Hapus dari favorit' : 'Simpan ke favorit'}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                  currentRec?.favorite
                    ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Star className="h-3.5 w-3.5" fill={currentRec?.favorite ? 'currentColor' : 'none'} />
                Favorit
              </button>
              <button
                type="button"
                aria-label="Kartu berikutnya"
                onClick={() => {
                  setFlipped(false);
                  setCurrentIdx((i) => (i + 1) % filteredDeck.length);
                }}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-slate-600 dark:text-slate-300"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleRate('hard')}
                className="rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-950/50 dark:hover:bg-red-900/60 border border-red-200 dark:border-red-900 px-3.5 py-2 text-xs font-semibold text-red-800 dark:text-red-300"
              >
                Sulit (1h)
              </button>
              <button
                type="button"
                onClick={() => handleRate('medium')}
                className="rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 border border-amber-200 dark:border-amber-900 px-3.5 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300"
              >
                Sedang
              </button>
              <button
                type="button"
                onClick={() => handleRate('easy')}
                className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white"
              >
                Mudah
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
