import { useEffect, useState } from 'react';
import { Award, Play, RotateCcw, Timer, Trophy } from 'lucide-react';

type MiniGameId =
  | 'pola-gambar'
  | 'matematika-cepat'
  | 'tebak-rumus'
  | 'kuis-pancasila'
  | 'deret-angka'
  | 'benar-salah'
  | 'tantangan-60'
  | 'ranking-harian';

interface GameItem {
  id: MiniGameId;
  title: string;
  desc: string;
  category: string;
}

const GAME_CATALOG: GameItem[] = [
  { id: 'pola-gambar', title: 'Tebak Pola Gambar', desc: 'Tebak rotasi & arah bentuk geometris berikutnya.', category: 'TIU Figural' },
  { id: 'matematika-cepat', title: 'Matematika Cepat', desc: 'Latihan hitung tambah, kurang, kali, dan persen kilat.', category: 'TIU Numerik' },
  { id: 'tebak-rumus', title: 'Tebak Rumus', desc: 'Cocokkan masalah SKD dengan rumus cepat yang tepat.', category: 'TIU Rumus' },
  { id: 'kuis-pancasila', title: 'Kuis Pancasila', desc: 'Klasifikasikan perilaku ASN ke sila Pancasila yang sesuai.', category: 'TWK' },
  { id: 'deret-angka', title: 'Deret Angka', desc: 'Temukan angka lanjutan dari pola aritmatika & geometri.', category: 'TIU Deret' },
  { id: 'benar-salah', title: 'Benar atau Salah', desc: 'Uji ketajaman konsep regulasi, EYD V, dan TKP dalam detik.', category: 'Campuran' },
  { id: 'tantangan-60', title: 'Tantangan 60 Detik', desc: 'Jawab sebanyak mungkin soal cepat sebelum waktu habis.', category: 'Kecepatan' },
  { id: 'ranking-harian', title: 'Ranking Harian', desc: 'Ringkasan skor terbaik pribadi Anda hari ini.', category: 'Rekor Pribadi' },
];

interface QuizPrompt {
  prompt: string;
  options: string[];
  answerIndex: number;
  svgRotationDeg?: number[];
}

const STATIC_QUIZZES: Record<Exclude<MiniGameId, 'ranking-harian'>, QuizPrompt[]> = {
  'pola-gambar': [
    { prompt: 'Panah berputar searah jarum jam: 0° → 90° → 180° → ?', options: ['225°', '270°', '315°', '90°'], answerIndex: 1, svgRotationDeg: [0, 90, 180] },
    { prompt: 'Segitiga berputar 45° tiap langkah: 45° → 90° → 135° → ?', options: ['160°', '180°', '210°', '270°'], answerIndex: 1, svgRotationDeg: [45, 90, 135] },
    { prompt: 'Arah panah berputar mundur 90°: 270° → 180° → 90° → ?', options: ['0°', '45°', '180°', '315°'], answerIndex: 0, svgRotationDeg: [270, 180, 90] },
  ],
  'matematika-cepat': [
    { prompt: 'Berapa hasil dari 37,5% × 80?', options: ['25', '30', '32', '35'], answerIndex: 1 },
    { prompt: 'Berapa 24 × 15 + 40?', options: ['360', '380', '400', '420'], answerIndex: 2 },
    { prompt: 'Jika 3x = 81, maka nilai x + 9 adalah...', options: ['32', '34', '36', '38'], answerIndex: 2 },
    { prompt: 'Diskon 20% dilanjutkan diskon 10% setara dengan diskon tunggal...', options: ['30%', '28%', '25%', '22%'], answerIndex: 1 },
    { prompt: 'Berapa 12,5% dari 640?', options: ['64', '72', '80', '96'], answerIndex: 2 },
  ],
  'tebak-rumus': [
    { prompt: 'Dua orang bekerja bersama (waktu A dan B). Rumus waktu gabungan:', options: ['(A + B) / 2', '(A × B) / (A + B)', '(A + B) / (A × B)', 'A × B − A'], answerIndex: 1 },
    { prompt: 'Dua kendaraan berpapasan pada jarak s dengan kecepatan v1 & v2:', options: ['s / (v1 − v2)', 's / (v1 + v2)', '(v1 + v2) / s', 's × (v1 + v2)'], answerIndex: 1 },
    { prompt: 'Modus Tollens dari premis P → Q dan ¬Q adalah:', options: ['P', 'Q', '¬P', 'P ∧ Q'], answerIndex: 2 },
  ],
  'kuis-pancasila': [
    { prompt: 'Menjaga toleransi antarumat beragama merupakan pengamalan:', options: ['Sila ke-1', 'Sila ke-2', 'Sila ke-3', 'Sila ke-5'], answerIndex: 0 },
    { prompt: 'Mengutamakan kepentingan bangsa di atas golongan adalah:', options: ['Sila ke-2', 'Sila ke-3', 'Sila ke-4', 'Sila ke-5'], answerIndex: 1 },
    { prompt: 'Menghormati hasil musyawarah mufakat merupakan cerminan:', options: ['Sila ke-1', 'Sila ke-2', 'Sila ke-4', 'Sila ke-5'], answerIndex: 2 },
    { prompt: 'Pemerataan akses layanan publik bagi seluruh rakyat adalah:', options: ['Sila ke-2', 'Sila ke-3', 'Sila ke-4', 'Sila ke-5'], answerIndex: 3 },
  ],
  'deret-angka': [
    { prompt: '2, 5, 11, 23, 47, ...', options: ['91', '93', '95', '99'], answerIndex: 2 },
    { prompt: '4, 9, 16, 25, 36, ...', options: ['42', '48', '49', '52'], answerIndex: 2 },
    { prompt: '100, 95, 85, 70, 50, ...', options: ['20', '25', '30', '35'], answerIndex: 1 },
    { prompt: '3, 6, 12, 24, 48, ...', options: ['72', '84', '96', '108'], answerIndex: 2 },
  ],
  'benar-salah': [
    { prompt: 'Penulisan kata depan tempat "dikantor" serangkai adalah benar.', options: ['Benar', 'Salah'], answerIndex: 1 },
    { prompt: 'Pasal 27 Ayat (3) UUD 1945 mengatur hak & kewajiban bela negara.', options: ['Benar', 'Salah'], answerIndex: 0 },
    { prompt: 'Pada referensi SKD 2024, jawaban salah TWK mendapat pengurangan −1.', options: ['Benar', 'Salah'], answerIndex: 1 },
    { prompt: 'Pelayanan publik TKP mengutamakan kecepatan sesuai SOP dan empati.', options: ['Benar', 'Salah'], answerIndex: 0 },
  ],
  'tantangan-60': [
    { prompt: '15% dari 200 =', options: ['25', '30', '35', '40'], answerIndex: 1 },
    { prompt: 'Penulisan baku yang tepat:', options: ['Resiko', 'Risiko'], answerIndex: 1 },
    { prompt: '1, 1, 2, 3, 5, 8, ...', options: ['11', '12', '13', '15'], answerIndex: 2 },
    { prompt: 'Pasal negara hukum UUD 1945:', options: ['Pasal 1 (3)', 'Pasal 2 (1)', 'Pasal 5 (1)', 'Pasal 29 (1)'], answerIndex: 0 },
    { prompt: '18 × 5 =', options: ['80', '85', '90', '95'], answerIndex: 2 },
  ],
};

interface EduGamesViewProps {
  bestScores: Record<string, number>;
  onRecordGameScore: (gameId: string, score: number) => void;
  playerName: string;
}

export function EduGamesView({ bestScores, onRecordGameScore, playerName }: EduGamesViewProps) {
  const [activeGame, setActiveGame] = useState<MiniGameId | null>(null);
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [feedback, setFeedback] = useState<'ok' | 'bad' | null>(null);
  const [timeLeft, setTimeLeft] = useState(60);

  useEffect(() => {
    if (activeGame !== 'tantangan-60' || finished) return;
    if (timeLeft <= 0) {
      setFinished(true);
      onRecordGameScore('tantangan-60', score);
      return;
    }
    const timer = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [activeGame, finished, timeLeft, score, onRecordGameScore]);

  function startGame(id: MiniGameId) {
    setActiveGame(id);
    setQIdx(0);
    setScore(0);
    setFinished(false);
    setFeedback(null);
    setTimeLeft(60);
  }

  function answerQuestion(optIdx: number) {
    if (!activeGame || activeGame === 'ranking-harian' || finished || feedback !== null) return;
    const deck = STATIC_QUIZZES[activeGame];
    const current = deck[qIdx];
    const correct = optIdx === current.answerIndex;
    const nextScore = correct ? score + 10 : score;
    setScore(nextScore);
    setFeedback(correct ? 'ok' : 'bad');

    window.setTimeout(() => {
      setFeedback(null);
      if (qIdx + 1 >= deck.length) {
        setFinished(true);
        onRecordGameScore(activeGame, nextScore);
      } else {
        setQIdx((i) => i + 1);
      }
    }, 550);
  }

  const totalBest = Object.values(bestScores).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF]">
            Latihan Ringan Tanpa Batas · Skor Tersimpan Lokal
          </p>
          <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
            Game Edukasi CPNS
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Asah kecepatan berhitung, pola figural, dan hafalan pilar kebangsaan lewat 8 permainan singkat.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
          <Trophy className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <span>Total Skor Terbaik: <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{totalBest}</strong></span>
        </div>
      </div>

      {!activeGame ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {GAME_CATALOG.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => startGame(g.id)}
              className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#0F766E] dark:hover:border-[#2DD4BF] p-5 flex flex-col justify-between gap-4 transition-colors"
            >
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {g.category}
                  {bestScores[g.id] !== undefined ? ` · Terbaik ${bestScores[g.id]}` : ''}
                </p>
                <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-1">
                  {g.title}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                  {g.desc}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                <Play className="h-3.5 w-3.5" />
                {g.id === 'ranking-harian' ? 'Lihat Skor' : 'Mulai'}
              </span>
            </button>
          ))}
        </div>
      ) : activeGame === 'ranking-harian' ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Rekor Pribadi Harian — {playerName}
            </h2>
            <button
              type="button"
              onClick={() => setActiveGame(null)}
              className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline"
            >
              Kembali ke Daftar Game
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Menampilkan rekor asli Anda dari perangkat ini tanpa peserta fiktif.
          </p>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {GAME_CATALOG.filter((g) => g.id !== 'ranking-harian').map((g) => (
              <div key={g.id} className="py-3 flex items-center justify-between text-sm">
                <div>
                  <p className="font-semibold text-navy-900 dark:text-white">{g.title}</p>
                  <p className="text-xs text-slate-500">{g.category}</p>
                </div>
                <span className="font-mono font-bold tabular-nums text-navy-900 dark:text-white">
                  {bestScores[g.id] ?? 0} poin
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="max-w-xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="font-semibold text-navy-900 dark:text-white">
              {GAME_CATALOG.find((g) => g.id === activeGame)?.title}
            </span>
            <div className="flex items-center gap-3">
              {activeGame === 'tantangan-60' && (
                <span className="inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-400">
                  <Timer className="h-3.5 w-3.5" /> {timeLeft} dtk
                </span>
              )}
              <span>Skor: <strong className="text-navy-900 dark:text-white">{score}</strong></span>
            </div>
          </div>

          {finished ? (
            <div className="text-center py-6 space-y-4">
              <Award className="h-10 w-10 text-emerald-600 mx-auto" />
              <div>
                <h2 className="text-xl font-bold text-navy-900 dark:text-white">
                  Sesi Selesai!
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
                  Skor Anda: <strong>{score}</strong> · Rekor terbaik: <strong>{Math.max(score, bestScores[activeGame] ?? 0)}</strong>
                </p>
              </div>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startGame(activeGame)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-4 py-2 text-xs font-semibold text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Main Lagi
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGame(null)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Pilih Game Lain
                </button>
              </div>
            </div>
          ) : (() => {
            const deck = STATIC_QUIZZES[activeGame];
            const item = deck[qIdx];
            return (
              <div className="space-y-5">
                <p className="text-xs text-slate-500 tabular-nums">
                  Pertanyaan {qIdx + 1} dari {deck.length}
                </p>

                {item.svgRotationDeg && (
                  <div className="flex items-center justify-center gap-4 py-3">
                    {item.svgRotationDeg.map((deg, idx) => (
                      <div
                        key={idx}
                        className="h-16 w-16 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center bg-slate-50 dark:bg-slate-800"
                      >
                        <svg
                          viewBox="0 0 40 40"
                          className="h-9 w-9 text-[#0F766E] dark:text-[#2DD4BF]"
                          style={{ transform: `rotate(${deg}deg)` }}
                          aria-label={`Arah ${deg} derajat`}
                        >
                          <path d="M20 5 L30 22 H23 V35 H17 V22 H10 Z" fill="currentColor" />
                        </svg>
                      </div>
                    ))}
                    <div className="h-16 w-16 rounded-xl border border-dashed border-[#0F766E] dark:border-[#2DD4BF] flex items-center justify-center text-lg font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                      ?
                    </div>
                  </div>
                )}

                <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                  {item.prompt}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {item.options.map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => answerQuestion(idx)}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#0F766E] dark:hover:border-[#2DD4BF] bg-slate-50 dark:bg-slate-800 px-4 py-3 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] text-left transition-colors"
                    >
                      {opt}
                    </button>
                  ))}
                </div>

                {feedback && (
                  <p
                    className={`text-xs font-semibold ${
                      feedback === 'ok'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-700 dark:text-red-400'
                    }`}
                  >
                    {feedback === 'ok' ? 'Benar! +10 poin' : 'Kurang tepat, lanjut ke soal berikutnya.'}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => setActiveGame(null)}
                  className="text-xs text-slate-500 hover:underline"
                >
                  Keluar dari permainan
                </button>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
