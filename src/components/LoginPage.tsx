import React, { useState } from 'react';
import { Eye, EyeOff, Lock, User, ArrowRight, ShieldAlert, FilePlus2, QrCode } from 'lucide-react';
import { SchoolSettings, UserAccount } from '../types';
import { SchoolLogo } from './SchoolLogo';
import { GoogleSignInButton } from './GoogleSignInButton';
import { PublicReportQrModal } from './PublicReportQrModal';

interface LoginPageProps {
  users: UserAccount[];
  settings: SchoolSettings;
  onLogin: (user: UserAccount) => void;
  onGoogleLogin: () => Promise<void>;
  onOpenPublicForm: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  isGoogleSigningIn: boolean;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  users,
  settings,
  onLogin,
  onGoogleLogin,
  onOpenPublicForm,
  onNotify,
  isGoogleSigningIn,
}) => {
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [username, setUsername] = useState('admin.spenta');
  const [password, setPassword] = useState('demo123');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanUser = username.trim();
    if (!cleanUser) {
      setErrorMsg('Username wajib diisi.');
      return;
    }
    if (!password) {
      setErrorMsg('Password wajib diisi.');
      return;
    }

    const found = users.find(
      (u) => u.username.toLowerCase() === cleanUser.toLowerCase()
    );

    if (!found) {
      setErrorMsg('Username tidak ditemukan pada daftar akun demonstrasi.');
      return;
    }

    if (!found.active) {
      setErrorMsg('Akun pengguna ini sedang dinonaktifkan oleh Administrator.');
      return;
    }

    if ((found.password || 'demo123') !== password) {
      setErrorMsg('Password tidak sesuai. Gunakan password akun demo: demo123');
      return;
    }

    onLogin(found);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Institutional Panel */}
      <div className="lg:w-[46%] bg-[#0B2545] text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-15"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 20%, #38BDF8 0%, transparent 45%), radial-gradient(circle at 85% 82%, #0284C7 0%, transparent 40%)',
          }}
        />

        <div className="relative z-10">
          <div className="flex items-center gap-4">
            <SchoolLogo size={60} variant="light" className="shrink-0" />
            <div>
              <p className="text-xs font-medium tracking-wide text-sky-300">
                Portal Resmi Kedisiplinan
              </p>
              <h2 className="text-base sm:text-lg font-bold text-white leading-snug">
                SMP Negeri 3 Kota Cirebon
              </h2>
              <p className="text-xs text-slate-300">
                Jl. Pronggol No. 52 Pegambiran, Kec. Lemahwungkuk - Kota Cirebon
              </p>
            </div>
          </div>

          <div className="mt-10 lg:mt-12 max-w-lg">
            <p className="text-xs font-semibold text-sky-300 tracking-wide mb-2.5">
              Sistem Informasi Kedisiplinan &amp; Pembinaan Karakter Siswa
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight [text-wrap:balance]">
              SPENTA DISCIPLINE
            </h1>
            <p className="mt-3 text-sm sm:text-base font-medium text-sky-200 leading-snug">
              Membangun Disiplin, Menumbuhkan Karakter, Mewujudkan Generasi Berintegritas.
            </p>
            <div className="mt-5 space-y-3.5 text-sm text-slate-200 leading-relaxed">
              <p>
                SPENTA DISCIPLINE merupakan platform digital terpadu yang dirancang untuk mendukung pengelolaan kedisiplinan dan pembinaan karakter peserta didik di SMP Negeri 3 Kota Cirebon.
              </p>
              <p>
                Melalui sistem yang terintegrasi, setiap catatan kedisiplinan, pencatatan poin pelanggaran, tindak lanjut pembinaan, hingga pemantauan perkembangan perilaku siswa dikelola secara sistematis, transparan, dan akuntabel.
              </p>
              <p>
                Menghadirkan kolaborasi antara pimpinan sekolah, guru BK, wali kelas, dan seluruh tenaga pendidik dalam menciptakan lingkungan pendidikan yang tertib, positif, dan berkarakter.
              </p>
            </div>
            <p className="mt-5 pt-4 border-t border-white/15 text-sm font-semibold text-white tracking-tight">
              Satu Sistem, Satu Komitmen, Bersama Membentuk Generasi yang Lebih Baik.
            </p>
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-white/15 space-y-3">
          <div className="grid grid-cols-3 gap-4 text-left">
            <div>
              <p className="text-xl font-bold tabular-nums text-white">3 Peran</p>
              <p className="text-xs text-slate-300 mt-0.5">Akses utama penuh</p>
            </div>
            <div>
              <p className="text-xl font-bold tabular-nums text-white">Guru BK</p>
              <p className="text-xs text-slate-300 mt-0.5">Dashboard + 6 modul</p>
            </div>
            <div>
              <p className="text-xl font-bold tabular-nums text-white">3 Menu</p>
              <p className="text-xs text-slate-300 mt-0.5">Wali kelas &amp; guru pelapor</p>
            </div>
          </div>
          <p className="text-xs text-sky-200/90 leading-relaxed pt-2">
            Catatan Tahap 1: Aplikasi berjalan dengan data contoh lokal untuk demonstrasi antarmuka dan alur kerja. Tidak menggunakan data pribadi siswa sungguhan dan belum terhubung ke server autentikasi produksi.
          </p>
        </div>
      </div>

      {/* Right Login Form & Demo Role Switcher */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14 bg-white lg:bg-slate-50">
        <div className="w-full max-w-md space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Masuk ke Sistem</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Gunakan akun petugas SPENTA yang terdaftar
                </p>
              </div>
              <SchoolLogo size={40} variant="navy" className="shrink-0 lg:hidden" />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800"
              >
                <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Username
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Contoh: admin.spenta"
                    autoComplete="username"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600 focus:border-sky-600"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    autoComplete="current-password"
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600 focus:border-sky-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full mt-2 inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 cursor-pointer min-h-[44px]"
              >
                <span>Masuk</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="flex-1 h-px bg-slate-200" />
              <span className="text-xs text-slate-400">atau hubungkan Google Drive</span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>

            <GoogleSignInButton
              onClick={onGoogleLogin}
              disabled={isGoogleSigningIn}
              label={isGoogleSigningIn ? 'Menghubungkan Google...' : 'Sign in with Google'}
              className="w-full"
            />
          </div>

          {/* Public Violation Report Shortcut */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3 shadow-sm">
            <button
              type="button"
              onClick={onOpenPublicForm}
              className="flex-1 flex items-center gap-3 text-left min-w-0 group cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 text-[#0B2545] flex items-center justify-center shrink-0 group-hover:bg-sky-100 transition-colors">
                <FilePlus2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 group-hover:text-sky-800 transition-colors truncate">
                  Lapor Pelanggaran Tanpa Login
                </p>
                <p className="text-xs text-slate-500 truncate">
                  Buka formulir input pelanggaran publik
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              title="Tampilkan QR Code & Link"
              aria-label="Tampilkan QR Code & Link formulir publik"
              className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#0B2545] shrink-0 cursor-pointer"
            >
              <QrCode className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      <PublicReportQrModal
        open={qrModalOpen}
        settings={settings}
        onClose={() => setQrModalOpen(false)}
        onOpenPublicForm={onOpenPublicForm}
        onNotify={onNotify}
      />
    </div>
  );
};
