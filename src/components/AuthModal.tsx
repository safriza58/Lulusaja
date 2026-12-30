import { useState } from 'react';
import { X, LogIn, Mail, ArrowRight, Shield, Lock } from 'lucide-react';
import {
  signInWithGoogle,
  signInWithEmailPassword,
  resetPasswordByEmail,
} from '../lib/firebase';
import { BrandLogo } from './BrandLogo';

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
  const [mode, setMode] = useState<'main' | 'email' | 'reset'>('main');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Masukkan email dan kata sandi terlebih dahulu.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const user = await signInWithEmailPassword(email.trim(), password);
      setPassword('');
      onSuccessMessage(`Berhasil masuk sebagai ${user.displayName || user.email}.`);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('auth/operation-not-allowed')) {
        setError('Penyedia Email/Password belum diaktifkan di Firebase Console. Aktifkan di menu Authentication > Sign-in method.');
      } else if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password') || msg.includes('auth/user-not-found')) {
        setError('Email atau kata sandi tidak sesuai.');
      } else {
        setError('Gagal masuk dengan Email dan Kata Sandi. Periksa koneksi atau konfigurasi Firebase.');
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-md rounded-[16px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] p-6 sm:p-8 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup jendela masuk"
          className="absolute right-4 top-4 rounded-[10px] p-2 text-[#475569] dark:text-[#94A3B8] hover:bg-[#F0FDFA] dark:hover:bg-[#1E293B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-6">
          <BrandLogo size="md" />
        </div>

        {mode === 'main' && (
          <>
            <h2 id="auth-modal-title" className="font-heading text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1.5">
              Masuk ke Ruang Belajarmu
            </h2>
            <p className="text-[14px] leading-relaxed text-[#475569] dark:text-[#94A3B8] mb-6">
              Sinkronkan riwayat simulasi, Buku Kesalahan, dan progres belajar lintas perangkat menggunakan akun terdaftar.
            </p>

            {error && (
              <div className="mb-4 rounded-[10px] border border-[#DC2626]/30 bg-[#DC2626]/8 px-3.5 py-2.5 text-[13px] text-[#DC2626] dark:text-[#FCA5A5]">
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-2.5 rounded-[10px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#0D9488] disabled:opacity-60 px-4 py-3 text-[14px] font-semibold text-white dark:text-[#042F2E] transition-colors mb-3"
            >
              <LogIn className="h-4 w-4" />
              {loading ? 'Menghubungkan...' : 'Masuk dengan Google'}
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('email');
                setError('');
              }}
              className="w-full flex items-center justify-center gap-2.5 rounded-[10px] bg-[#0F172A] hover:bg-[#1E293B] dark:bg-[#1E293B] dark:hover:bg-[#334155] px-4 py-3 text-[14px] font-semibold text-white transition-colors mb-3"
            >
              <Mail className="h-4 w-4" />
              Masuk dengan Email &amp; Kata Sandi
            </button>

            <button
              type="button"
              onClick={() => {
                onContinueAsGuest();
                onClose();
              }}
              className="w-full flex items-center justify-center gap-2 rounded-[10px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#0B1120]/40 hover:border-[#0F766E] dark:hover:border-[#2DD4BF] px-4 py-3 text-[14px] font-medium text-[#0F172A] dark:text-[#F8FAFC] transition-colors mb-5"
            >
              Lanjutkan Belajar di Perangkat Ini
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="rounded-[12px] bg-[#F8FAFC] dark:bg-[#0B1120]/60 border border-[#E2E8F0] dark:border-[#273244] p-3.5 text-[12px] text-[#475569] dark:text-[#94A3B8]">
              <div className="flex items-start gap-2">
                <Shield className="h-4 w-4 text-[#059669] dark:text-[#34D399] shrink-0 mt-0.5" />
                <p>
                  Autentikasi akun diverifikasi aman secara langsung oleh layanan autentikasi. Kata sandi tidak pernah disimpan di kode aplikasi.
                </p>
              </div>
            </div>
          </>
        )}

        {mode === 'email' && (
          <>
            <h2 id="auth-modal-title" className="font-heading text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1.5">
              Masuk Email &amp; Kata Sandi
            </h2>
            <p className="text-[14px] text-[#475569] dark:text-[#94A3B8] mb-5">
              Gunakan alamat email dan kata sandi akun terdaftar kamu.
            </p>

            {error && (
              <div className="mb-4 rounded-[10px] border border-[#DC2626]/30 bg-[#DC2626]/8 px-3.5 py-2.5 text-[13px] text-[#DC2626] dark:text-[#FCA5A5]">
                {error}
              </div>
            )}

            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <label htmlFor="auth-email" className="block text-[13px] font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1.5">
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-[#475569] dark:text-[#94A3B8] absolute left-3 top-3" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full rounded-[10px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#0B1120]/60 pl-9 pr-3 py-2.5 text-[14px] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B]/70 focus:border-[#0F766E] dark:focus:border-[#2DD4BF] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="auth-password" className="block text-[13px] font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-[#475569] dark:text-[#94A3B8] absolute left-3 top-3" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full rounded-[10px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#0B1120]/60 pl-9 pr-3 py-2.5 text-[14px] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B]/70 focus:border-[#0F766E] dark:focus:border-[#2DD4BF] focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-[10px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#0D9488] disabled:opacity-60 px-4 py-2.5 text-[14px] font-semibold text-white dark:text-[#042F2E] transition-colors"
              >
                {loading ? 'Memverifikasi...' : 'Masuk Sekarang'}
              </button>
            </form>

            <div className="mt-4 flex items-center justify-between text-[13px]">
              <button
                type="button"
                onClick={() => {
                  setMode('main');
                  setError('');
                }}
                className="font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
              >
                ← Pilihan lain
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setResetEmail(email);
                  setError('');
                  setResetDone(false);
                }}
                className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline"
              >
                Lupa kata sandi?
              </button>
            </div>
          </>
        )}

        {mode === 'reset' && (
          <>
            <h2 id="auth-modal-title" className="font-heading text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1.5">
              Reset Kata Sandi
            </h2>
            <p className="text-[14px] text-[#475569] dark:text-[#94A3B8] mb-5">
              Masukkan email terdaftar untuk menerima tautan pengaturan ulang kata sandi.
            </p>
            {error && (
              <div className="mb-4 rounded-[10px] border border-[#DC2626]/30 bg-[#DC2626]/8 px-3.5 py-2.5 text-[13px] text-[#DC2626] dark:text-[#FCA5A5]">
                {error}
              </div>
            )}
            {resetDone ? (
              <div className="rounded-[10px] border border-[#059669]/30 bg-[#059669]/10 px-4 py-3 text-[14px] text-[#059669] dark:text-[#6EE7B7] mb-4">
                Tautan reset kata sandi telah dikirim jika email terdaftar.
              </div>
            ) : (
              <form onSubmit={handleReset} className="space-y-4">
                <div>
                  <label htmlFor="reset-email" className="block text-[13px] font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1.5">
                    Alamat Email
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-[#475569] dark:text-[#94A3B8] absolute left-3 top-3" />
                    <input
                      id="reset-email"
                      type="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full rounded-[10px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#0B1120]/60 pl-9 pr-3 py-2.5 text-[14px] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B]/70 focus:border-[#0F766E] dark:focus:border-[#2DD4BF] focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-[10px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#0D9488] disabled:opacity-60 px-4 py-2.5 text-[14px] font-semibold text-white dark:text-[#042F2E] transition-colors"
                >
                  {loading ? 'Mengirim...' : 'Kirim Tautan Reset'}
                </button>
              </form>
            )}
            <button
              type="button"
              onClick={() => setMode('main')}
              className="mt-4 w-full text-center text-[13px] font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
            >
              ← Kembali ke pilihan masuk
            </button>
          </>
        )}
      </div>
    </div>
  );
}
