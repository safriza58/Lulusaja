import { useState } from 'react';
import { X, LogIn, Mail, ArrowRight, Shield } from 'lucide-react';
import { signInWithGoogle, resetPasswordByEmail } from '../lib/firebase';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onContinueAsGuest: () => void;
  onSuccessMessage: (msg: string) => void;
}

export function AuthModal({
  open,
  onClose,
  onContinueAsGuest,
  onSuccessMessage,
}: AuthModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'main' | 'reset'>('main');
  const [resetEmail, setResetEmail] = useState('');
  const [resetDone, setResetDone] = useState(false);

  if (!open) return null;

  async function handleGoogleLogin() {
    setError('');
    setLoading(true);
    try {
      const user = await signInWithGoogle();
      onSuccessMessage(`Selamat datang kembali, ${user.displayName || user.email}.`);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      if (msg.includes('popup-closed-by-user')) {
        setError('Jendela login Google ditutup sebelum selesai.');
      } else {
        setError('Login Google belum dapat diselesaikan. Anda tetap dapat masuk menggunakan mode belajar tamu.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    if (!resetEmail.trim()) {
      setError('Masukkan alamat email terlebih dahulu.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await resetPasswordByEmail(resetEmail.trim());
      setResetDone(true);
    } catch {
      setError('Email reset belum dapat dikirim. Pastikan penyedia Email/Password aktif di Firebase Console.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup jendela masuk"
          className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5 mb-5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 dark:bg-blue-600 text-white text-sm font-extrabold">
            LA
          </span>
          <span className="font-bold text-lg text-navy-900 dark:text-white">LulusAja</span>
        </div>

        {mode === 'main' ? (
          <>
            <h2 id="auth-modal-title" className="text-xl font-bold text-navy-900 dark:text-white mb-1.5">
              Masuk ke Ruang Belajarmu
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
              Sinkronkan riwayat simulasi, Buku Kesalahan, bookmark soal, dan progres belajar lintas perangkat menggunakan akun Google.
            </p>

            {error && (
              <div className="mb-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 px-4 py-3 text-sm font-semibold text-white transition-colors mb-3"
            >
              <LogIn className="h-4 w-4" />
              {loading ? 'Menghubungkan...' : 'Masuk dengan Google'}
            </button>

            <button
              type="button"
              onClick={() => {
                onContinueAsGuest();
                onClose();
              }}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 px-4 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 transition-colors mb-5"
            >
              Lanjutkan Belajar di Perangkat Ini
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5 text-xs text-slate-600 dark:text-slate-300 space-y-2">
              <div className="flex items-start gap-2">
                <Shield className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <p>
                  Login Google menggunakan Firebase Authentication. Jika ingin mengaktifkan login Email & Kata Sandi, administrator dapat menyalakannya dari Firebase Console.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setError('');
                  setResetDone(false);
                }}
                className="font-semibold text-blue-700 dark:text-blue-400 hover:underline pl-6"
              >
                Lupa kata sandi akun email?
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 id="auth-modal-title" className="text-xl font-bold text-navy-900 dark:text-white mb-1.5">
              Reset Kata Sandi
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-5">
              Masukkan email terdaftar untuk menerima tautan pengaturan ulang kata sandi.
            </p>
            {error && (
              <div className="mb-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}
            {resetDone ? (
              <div className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300 mb-4">
                Tautan reset kata sandi telah dikirim jika email terdaftar.
              </div>
            ) : (
              <form onSubmit={handleReset} className="space-y-4">
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Alamat Email
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      id="reset-email"
                      type="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white"
                >
                  {loading ? 'Mengirim...' : 'Kirim Tautan Reset'}
                </button>
              </form>
            )}
            <button
              type="button"
              onClick={() => setMode('main')}
              className="mt-4 w-full text-center text-xs font-semibold text-slate-600 dark:text-slate-400 hover:underline"
            >
              ← Kembali ke pilihan masuk
            </button>
          </>
        )}
      </div>
    </div>
  );
}
