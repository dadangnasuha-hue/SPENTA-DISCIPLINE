import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Send,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  SchoolClass,
  SchoolSettings,
  Student,
  ViolationReport,
  ViolationRule,
} from '../../types';
import { SchoolLogo } from '../SchoolLogo';

interface PublicViolationFormViewProps {
  students: Student[];
  classes: SchoolClass[];
  rules: ViolationRule[];
  settings: SchoolSettings;
  onSubmitPublicViolation: (
    payload: Omit<ViolationReport, 'id' | 'status' | 'createdAt'>
  ) => ViolationReport;
  onBackToApp: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

function todayIsoDate(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const PublicViolationFormView: React.FC<PublicViolationFormViewProps> = ({
  students,
  classes,
  rules,
  settings,
  onSubmitPublicViolation,
  onBackToApp,
  onNotify,
}) => {
  const activeRules = useMemo(() => rules.filter((r) => r.active), [rules]);

  const [classFilter, setClassFilter] = useState<string>('SEMUA');
  const [studentId, setStudentId] = useState<string>('');
  const [incidentDate, setIncidentDate] = useState<string>(() => todayIsoDate());
  const [ruleId, setRuleId] = useState<string>(activeRules[0]?.id || '');
  const [chronology, setChronology] = useState<string>('');
  const [reporterName, setReporterName] = useState<string>('');
  const [reporterRole, setReporterRole] = useState<string>('Guru / Piket');
  const [attachmentName, setAttachmentName] = useState<string>('');
  const [attachmentDataUrl, setAttachmentDataUrl] = useState<string>('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedReport, setSubmittedReport] = useState<ViolationReport | null>(null);

  const selectableStudents = useMemo(() => {
    return students.filter((s) =>
      classFilter === 'SEMUA' ? true : s.className === classFilter
    );
  }, [students, classFilter]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === studentId),
    [students, studentId]
  );

  const selectedRule = useMemo(
    () => activeRules.find((r) => r.id === ruleId),
    [activeRules, ruleId]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onNotify(
        'error',
        'Ukuran lampiran terlalu besar',
        'Maksimal ukuran berkas lampiran adalah 2 MB.'
      );
      return;
    }
    setAttachmentName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachmentDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!reporterName.trim()) errs.reporterName = 'Nama pelapor wajib diisi.';
    if (!selectedStudent) errs.studentId = 'Pilih siswa terlebih dahulu.';
    if (!incidentDate) errs.incidentDate = 'Tanggal kejadian wajib diisi.';
    if (!selectedRule) errs.ruleId = 'Pilih jenis pelanggaran.';
    if (chronology.trim().length < 10) {
      errs.chronology = 'Kronologi kejadian wajib diisi minimal 10 karakter.';
    }

    setErrors(errs);
    if (Object.keys(errs).length > 0 || !selectedStudent || !selectedRule) return;

    const fullReporterLabel = reporterRole
      ? `${reporterName.trim()} (${reporterRole})`
      : reporterName.trim();

    const created = onSubmitPublicViolation({
      studentId: selectedStudent.id,
      studentName: selectedStudent.fullName,
      className: selectedStudent.className,
      incidentDate,
      ruleId: selectedRule.id,
      violationTitle: selectedRule.title,
      category: selectedRule.category,
      points: selectedRule.points,
      chronology: chronology.trim(),
      reporterName: fullReporterLabel,
      reporterId: 'public-link',
      attachmentName: attachmentName || undefined,
      attachmentDataUrl: attachmentDataUrl || undefined,
    });

    setSubmittedReport(created);
    onNotify(
      'success',
      'Laporan berhasil dikirim',
      `Laporan untuk ${selectedStudent.fullName} masuk ke antrean Verifikasi Pelanggaran.`
    );
  };

  const handleResetForm = () => {
    setSubmittedReport(null);
    setStudentId('');
    setChronology('');
    setAttachmentName('');
    setAttachmentDataUrl('');
    setErrors({});
    setIncidentDate(todayIsoDate());
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col relative overflow-x-clip">
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0">
        <img
          src="/assets/aistudio/WhatsApp_Image_2026-12-15_at_12.00.48_dcba1590.jpeg"
          alt=""
          className="w-full h-full object-cover object-center opacity-[0.10] brightness-105 saturate-[0.85] blur-[1px] select-none"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-sky-50/75 via-slate-50/88 to-slate-100/92" />
      </div>

      {/* Top Institutional Header */}
      <header className="relative z-10 bg-[#0B2545] text-white border-b border-white/10 overflow-hidden">
        <img
          src="/assets/aistudio/WhatsApp_Image_2026-12-15_at_12.00.48_dcba1590.jpeg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-[50%_40%] opacity-35 brightness-[0.85] pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-r from-[#0B2545]/92 via-[#0B2545]/82 to-[#0B2545]/90"
        />
        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <SchoolLogo size={42} variant="light" className="shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-sky-300 tracking-wide truncate">
                SPENTA DISCIPLINE · Formulir Publik
              </p>
              <h1 className="text-sm sm:text-base font-bold text-white truncate">
                {settings.schoolName}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToApp}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Masuk Aplikasi</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {submittedReport ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 text-center space-y-5 shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-slate-900">
                Laporan Pelanggaran Terkirim
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                Terima kasih atas partisipasi Anda dalam menjaga kedisiplinan di {settings.schoolName}. Laporan telah tercatat dengan status <strong>Menunggu Verifikasi</strong>.
              </p>
            </div>

            <div className="text-left max-w-md mx-auto rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Kode Laporan</span>
                <span className="font-mono font-semibold text-[#0B2545]">
                  {submittedReport.id}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Siswa</span>
                <span className="font-semibold text-slate-900 text-right">
                  {submittedReport.studentName} ({submittedReport.className})
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Pelanggaran</span>
                <span className="font-medium text-slate-800 text-right max-w-[65%]">
                  {submittedReport.violationTitle}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Pelapor</span>
                <span className="text-slate-800 text-right">
                  {submittedReport.reporterName}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Status</span>
                <span className="font-semibold text-amber-700">
                  Menunggu Verifikasi
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleResetForm}
                className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white text-sm font-semibold cursor-pointer"
              >
                Kirim Laporan Lain
              </button>
              <button
                type="button"
                onClick={onBackToApp}
                className="w-full sm:w-auto px-5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                Kembali ke Halaman Login
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                Form Laporan Pelanggaran Siswa
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Sampaikan laporan pelanggaran tata tertib secara objektif tanpa perlu masuk ke aplikasi.
              </p>
            </div>

            <div className="flex items-start gap-3 p-4 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950">
              <ShieldCheck className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Laporan Anda langsung terintegrasi ke menu <strong>Verifikasi Pelanggaran</strong> dengan status <strong>Menunggu Verifikasi</strong>. Poin pelanggaran hanya berlaku setelah diperiksa oleh Administrator, Kepala Sekolah, Wakasek Kesiswaan, atau Guru BK.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-5 shadow-sm"
              noValidate
            >
              {/* Reporter Identity */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nama Pelapor *
                  </label>
                  <input
                    type="text"
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                  {errors.reporterName && (
                    <p className="text-xs text-red-600 mt-1">{errors.reporterName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Status Pelapor
                  </label>
                  <select
                    value={reporterRole}
                    onChange={(e) => setReporterRole(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                  >
                    <option value="Guru / Piket">Guru / Piket</option>
                    <option value="Wali Kelas">Wali Kelas</option>
                    <option value="Tenaga Kependidikan">Staf / Tendik</option>
                    <option value="Orang Tua / Wali">Orang Tua / Wali</option>
                    <option value="Siswa">Siswa</option>
                    <option value="Umum">Lainnya</option>
                  </select>
                </div>
              </div>

              {/* Class & Student */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Filter Kelas
                  </label>
                  <select
                    value={classFilter}
                    onChange={(e) => {
                      setClassFilter(e.target.value);
                      setStudentId('');
                    }}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                  >
                    <option value="SEMUA">Semua Kelas</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nama Siswa *
                  </label>
                  <select
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                  >
                    <option value="">-- Pilih Siswa --</option>
                    {selectableStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName} ({s.className} · NIS {s.nis})
                      </option>
                    ))}
                  </select>
                  {errors.studentId && (
                    <p className="text-xs text-red-600 mt-1">{errors.studentId}</p>
                  )}
                </div>
              </div>

              {/* Date & Rule */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tanggal Kejadian *
                  </label>
                  <input
                    type="date"
                    value={incidentDate}
                    onChange={(e) => setIncidentDate(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                  {errors.incidentDate && (
                    <p className="text-xs text-red-600 mt-1">{errors.incidentDate}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Jenis Pelanggaran (Master Tata Tertib) *
                  </label>
                  <select
                    value={ruleId}
                    onChange={(e) => setRuleId(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                  >
                    {activeRules.map((r) => (
                      <option key={r.id} value={r.id}>
                        [{r.code}] {r.title} ({r.points} poin)
                      </option>
                    ))}
                  </select>
                  {errors.ruleId && (
                    <p className="text-xs text-red-600 mt-1">{errors.ruleId}</p>
                  )}
                </div>
              </div>

              {/* Rule Info Preview */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Kategori Pelanggaran
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={selectedRule?.category || '-'}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Estimasi Bobot Poin
                  </label>
                  <div className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 flex items-center justify-between">
                    <span className="font-mono tabular-nums font-bold text-[#0B2545]">
                      {selectedRule ? `${selectedRule.points} poin` : '0 poin'}
                    </span>
                    <span className="text-[11px] text-amber-700 font-medium">
                      Menunggu Verifikasi
                    </span>
                  </div>
                </div>
              </div>

              {/* Chronology */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kronologi Kejadian *
                </label>
                <textarea
                  rows={4}
                  value={chronology}
                  onChange={(e) => setChronology(e.target.value)}
                  placeholder="Tuliskan waktu, tempat, dan uraian fakta kejadian secara objektif..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
                {errors.chronology && (
                  <p className="text-xs text-red-600 mt-1">{errors.chronology}</p>
                )}
              </div>

              {/* Attachment */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Bukti / Lampiran (Opsional, maks. 2 MB)
                </label>
                <label className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm border border-dashed border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer">
                  <Upload className="w-4 h-4 text-sky-700 shrink-0" />
                  <span className="truncate text-slate-600">
                    {attachmentName || 'Unggah foto atau dokumen pendukung'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,.pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end">
                <button
                  type="submit"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
                >
                  <Send className="w-4 h-4" />
                  <span>Kirim Laporan Pelanggaran</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      <footer className="relative z-10 py-5 px-4 text-center text-xs text-slate-600 border-t border-slate-200/80 bg-white/85 backdrop-blur-xs space-y-1">
        <p className="font-semibold text-[#0B2545]">
          Copyright © {new Date().getFullYear()} SMPN 3 Kota Cirebon · SPENTA DISCIPLINE
        </p>
        <p className="text-slate-500">
          {settings.schoolName} · {settings.address}
        </p>
      </footer>
    </div>
  );
};
