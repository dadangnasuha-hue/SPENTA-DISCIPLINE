import React, { useMemo, useState } from 'react';
import { Upload, ShieldCheck, Send, FileText, QrCode } from 'lucide-react';
import {
  SchoolClass,
  SchoolSettings,
  Student,
  Teacher,
  UserAccount,
  ViolationReport,
  ViolationRule,
} from '../../types';
import { StatusText } from '../StatusText';
import { PublicReportQrModal } from '../PublicReportQrModal';
import { getRoleCapabilities, hasPrimaryAccess } from '../../utils/rbac';

interface ViolationInputViewProps {
  students: Student[];
  classes: SchoolClass[];
  rules: ViolationRule[];
  teachers: Teacher[];
  violations: ViolationReport[];
  settings: SchoolSettings;
  currentUser: UserAccount;
  onOpenPublicForm: () => void;
  onSubmitViolation: (
    payload: Omit<ViolationReport, 'id' | 'status' | 'createdAt'>
  ) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

export const ViolationInputView: React.FC<ViolationInputViewProps> = ({
  students,
  classes,
  rules,
  teachers,
  violations,
  settings,
  currentUser,
  onOpenPublicForm,
  onSubmitViolation,
  onNotify,
}) => {
  const activeRules = useMemo(() => rules.filter((r) => r.active), [rules]);
  const isAdmin = hasPrimaryAccess(currentUser.role);
  const capabilities = getRoleCapabilities(currentUser.role);

  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [classFilter, setClassFilter] = useState<string>('SEMUA');
  const [studentId, setStudentId] = useState<string>('');
  const [incidentDate, setIncidentDate] = useState<string>(() => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  });
  const [ruleId, setRuleId] = useState<string>(activeRules[0]?.id || '');
  const [chronology, setChronology] = useState<string>('');
  const [reporterName, setReporterName] = useState<string>(currentUser.fullName);
  const [attachmentName, setAttachmentName] = useState<string>('');
  const [attachmentDataUrl, setAttachmentDataUrl] = useState<string>('');
  const [errors, setErrors] = useState<Record<string, string>>({});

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
      onNotify('error', 'Ukuran lampiran terlalu besar', 'Maksimal ukuran berkas lampiran adalah 2 MB.');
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
    if (!selectedStudent) errs.studentId = 'Pilih siswa terlebih dahulu.';
    if (!incidentDate) errs.incidentDate = 'Tanggal kejadian wajib diisi.';
    if (!selectedRule) errs.ruleId = 'Pilih jenis pelanggaran.';
    if (chronology.trim().length < 10) {
      errs.chronology = 'Kronologi kejadian wajib diisi minimal 10 karakter.';
    }
    if (!reporterName.trim()) errs.reporterName = 'Nama guru pelapor wajib diisi.';

    setErrors(errs);
    if (Object.keys(errs).length > 0 || !selectedStudent || !selectedRule) return;

    onSubmitViolation({
      studentId: selectedStudent.id,
      studentName: selectedStudent.fullName,
      className: selectedStudent.className,
      incidentDate,
      ruleId: selectedRule.id,
      violationTitle: selectedRule.title,
      category: selectedRule.category,
      points: selectedRule.points,
      chronology: chronology.trim(),
      reporterName: reporterName.trim(),
      reporterId: currentUser.id,
      attachmentName: attachmentName || undefined,
      attachmentDataUrl: attachmentDataUrl || undefined,
    });

    onNotify(
      'success',
      'Laporan pelanggaran tersimpan',
      `Laporan untuk ${selectedStudent.fullName} berstatus "Menunggu Verifikasi". Poin belum ditambahkan sebelum diverifikasi.`
    );

    setStudentId('');
    setChronology('');
    setAttachmentName('');
    setAttachmentDataUrl('');
    setErrors({});
  };

  const myRecentReports = useMemo(() => {
    return [...violations]
      .filter((v) => v.reporterId === currentUser.id || v.reporterName === currentUser.fullName)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6);
  }, [violations, currentUser]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Input Pelanggaran Siswa</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Catat laporan kejadian pelanggaran tata tertib secara objektif beserta kronologi yang jelas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setQrModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-[#0B2545] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          <QrCode className="w-4 h-4 text-sky-700" />
          <span>Link &amp; QR Form Publik</span>
        </button>
      </div>

      {/* Policy Notice */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950">
        <ShieldCheck className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Kebijakan Validasi Poin Pelanggaran</p>
          <p className="mt-0.5 text-sky-900 leading-relaxed">
            Setiap laporan baru otomatis berstatus <strong>Menunggu Verifikasi</strong>. Poin pelanggaran <strong>tidak langsung ditambahkan</strong> ke rekapitulasi siswa sebelum diverifikasi oleh <strong>Administrator, Kepala Sekolah, Wakasek Kesiswaan, atau Guru BK</strong>.
            {!capabilities.canVerifyViolation && (
              <>
                {' '}Akun <strong>{currentUser.role}</strong> memiliki akses ke Dashboard, Input Pelanggaran, dan Rekapitulasi Poin.
              </>
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
          noValidate
        >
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
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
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
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kelas (Otomatis)
              </label>
              <input
                type="text"
                readOnly
                value={selectedStudent ? `Kelas ${selectedStudent.className}` : '-'}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tanggal Kejadian *
              </label>
              <input
                type="date"
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
              {errors.incidentDate && (
                <p className="text-xs text-red-600 mt-1">{errors.incidentDate}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Jenis Pelanggaran (Master Tata Tertib) *
            </label>
            <select
              value={ruleId}
              onChange={(e) => setRuleId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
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
                Bobot Poin (Aktif Setelah Verifikasi)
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kronologi Kejadian *
            </label>
            <textarea
              rows={4}
              value={chronology}
              onChange={(e) => setChronology(e.target.value)}
              placeholder="Tuliskan waktu, tempat, dan uraian fakta kejadian secara objektif..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
            {errors.chronology && (
              <p className="text-xs text-red-600 mt-1">{errors.chronology}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Guru Pelapor *
              </label>
              {isAdmin ? (
                <select
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                >
                  <option value={currentUser.fullName}>{currentUser.fullName}</option>
                  {teachers
                    .filter((t) => t.fullName !== currentUser.fullName)
                    .map((t) => (
                      <option key={t.id} value={t.fullName}>
                        {t.fullName}
                      </option>
                    ))}
                </select>
              ) : (
                <input
                  type="text"
                  readOnly
                  value={currentUser.fullName}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-700"
                />
              )}
              {errors.reporterName && (
                <p className="text-xs text-red-600 mt-1">{errors.reporterName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Bukti / Lampiran (Opsional)
              </label>
              <label className="flex items-center gap-2 px-3 py-2 text-sm border border-dashed border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer">
                <Upload className="w-4 h-4 text-sky-700 shrink-0" />
                <span className="truncate text-slate-600">
                  {attachmentName || 'Unggah foto atau dokumen'}
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf,.doc,.docx"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
            >
              <Send className="w-4 h-4" />
              <span>Kirim Laporan (Menunggu Verifikasi)</span>
            </button>
          </div>
        </form>

        {/* Reporter's Recent Submissions */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-bold text-slate-900">
            Riwayat Laporan Anda
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Pantau status verifikasi laporan yang Anda kirimkan
          </p>

          {myRecentReports.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              Belum ada laporan yang dikirimkan dari akun ini.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {myRecentReports.map((rep) => (
                <div key={rep.id} className="py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {rep.studentName}
                    </p>
                    <StatusText status={rep.status} />
                  </div>
                  <p className="text-xs text-slate-600">{rep.violationTitle}</p>
                  <p className="text-[11px] font-mono tabular-nums text-slate-400">
                    {rep.incidentDate} · Kelas {rep.className} ·{' '}
                    {rep.status === 'Terverifikasi'
                      ? `+${rep.points} poin aktif`
                      : rep.status === 'Ditolak'
                        ? 'Ditolak (0 poin)'
                        : `${rep.points} poin (menunggu verifikasi)`}
                  </p>
                  {rep.rejectionReason && (
                    <p className="text-xs text-red-700 bg-red-50 px-2.5 py-1.5 rounded-md border border-red-100">
                      Alasan ditolak: {rep.rejectionReason}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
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
