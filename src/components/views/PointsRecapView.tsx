import React, { useMemo, useState } from 'react';
import { Search, Eye, Award, Plus, X, ShieldAlert } from 'lucide-react';
import {
  CoachingRecord,
  PositiveRecord,
  SchoolClass,
  SchoolSettings,
  Student,
  UserAccount,
  ViolationReport,
} from '../../types';
import { getRoleCapabilities } from '../../utils/rbac';
import { StatusText } from '../StatusText';

interface PointsRecapViewProps {
  students: Student[];
  classes: SchoolClass[];
  violations: ViolationReport[];
  positiveRecords: PositiveRecord[];
  coachings: CoachingRecord[];
  settings: SchoolSettings;
  currentUser: UserAccount;
  onAddPositive: (record: Omit<PositiveRecord, 'id'>) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

export const PointsRecapView: React.FC<PointsRecapViewProps> = ({
  students,
  classes,
  violations,
  positiveRecords,
  coachings,
  settings,
  currentUser,
  onAddPositive,
  onNotify,
}) => {
  const capabilities = getRoleCapabilities(currentUser.role);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState(
    capabilities.scopeToAssignedClassOnly && currentUser.assignedClass
      ? currentUser.assignedClass
      : 'SEMUA'
  );
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [positiveModalOpen, setPositiveModalOpen] = useState(false);

  const [posForm, setPosForm] = useState<{
    studentId: string;
    date: string;
    title: string;
    category: PositiveRecord['category'];
    positivePoints: number;
    notes: string;
  }>({
    studentId: students[0]?.id || '',
    date: '2026-12-16',
    title: '',
    category: 'Perilaku Teladan',
    positivePoints: 10,
    notes: '',
  });

  const getFollowUpStatus = (totalViolationPoints: number): string => {
    if (totalViolationPoints >= settings.thresholdKonferensiKasus) {
      return 'Konferensi Kasus / SP Khusus';
    }
    if (totalViolationPoints >= settings.thresholdPemanggilan) {
      return 'Pemanggilan Orang Tua & BK';
    }
    if (totalViolationPoints >= settings.thresholdWaliKelas) {
      return 'Pembinaan Wali Kelas';
    }
    return 'Aman';
  };

  const recapRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter((s) => {
        if (
          capabilities.scopeToAssignedClassOnly &&
          currentUser.assignedClass &&
          s.className !== currentUser.assignedClass
        ) {
          return false;
        }
        if (classFilter !== 'SEMUA' && s.className !== classFilter) return false;
        if (!q) return true;
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.nis.toLowerCase().includes(q)
        );
      })
      .map((s) => {
        const studentViolations = violations.filter((v) => v.studentId === s.id);
        const verifiedViolations = studentViolations.filter(
          (v) => v.status === 'Terverifikasi'
        );
        const totalViolationPoints = verifiedViolations.reduce(
          (sum, v) => sum + v.points,
          0
        );
        const studentPositives = positiveRecords.filter((p) => p.studentId === s.id);
        const totalPositivePoints = studentPositives.reduce(
          (sum, p) => sum + p.positivePoints,
          0
        );
        const studentCoachings = coachings.filter((c) => c.studentId === s.id);

        return {
          student: s,
          totalViolationPoints,
          totalPositivePoints,
          verifiedCount: verifiedViolations.length,
          allViolations: studentViolations,
          positives: studentPositives,
          coachings: studentCoachings,
          followUpStatus: getFollowUpStatus(totalViolationPoints),
        };
      })
      .sort((a, b) => b.totalViolationPoints - a.totalViolationPoints);
  }, [
    students,
    violations,
    positiveRecords,
    coachings,
    search,
    classFilter,
    settings,
    capabilities.scopeToAssignedClassOnly,
    currentUser.assignedClass,
  ]);

  const activeDetail = useMemo(
    () => recapRows.find((r) => r.student.id === selectedStudentId) || null,
    [recapRows, selectedStudentId]
  );

  const handleSavePositive = (e: React.FormEvent) => {
    e.preventDefault();
    const targetStudent = students.find((s) => s.id === posForm.studentId);
    if (!targetStudent || !posForm.title.trim()) {
      onNotify('error', 'Data belum lengkap', 'Siswa dan uraian prestasi/perilaku positif wajib diisi.');
      return;
    }
    onAddPositive({
      studentId: targetStudent.id,
      studentName: targetStudent.fullName,
      className: targetStudent.className,
      date: posForm.date,
      title: posForm.title.trim(),
      category: posForm.category,
      positivePoints: Number(posForm.positivePoints) || 5,
      recordedBy: currentUser.fullName,
      notes: posForm.notes.trim() || 'Catatan prestasi/perilaku positif terpisah dari riwayat pelanggaran.',
    });
    onNotify(
      'success',
      'Prestasi positif dicatat',
      `+${posForm.positivePoints} poin positif untuk ${targetStudent.fullName}. Riwayat pelanggaran tetap terjaga utuh.`
    );
    setPositiveModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Rekapitulasi Poin Siswa</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Akumulasi poin pelanggaran terverifikasi, catatan prestasi positif terpisah, dan status tindak lanjut.
          </p>
        </div>

        {capabilities.canRecordPositive && (
          <button
            type="button"
            onClick={() => {
              setPosForm({
                studentId: recapRows[0]?.student.id || students[0]?.id || '',
                date: '2026-12-16',
                title: '',
                category: 'Perilaku Teladan',
                positivePoints: 10,
                notes: '',
              });
              setPositiveModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            <span>Catat Prestasi Positif</span>
          </button>
        )}
      </div>

      {/* Explicit Separation Policy */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950">
        <ShieldAlert className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
        <span>
          <strong>Prinsip Pemisahan Catatan:</strong> Poin prestasi positif dicatat pada kolom tersendiri sebagai apresiasi pembinaan karakter dan <strong>tidak menghapus atau mengurangi</strong> riwayat maupun total poin pelanggaran siswa.
        </span>
      </div>

      {/* Search & Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama siswa atau NIS..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
          />
        </div>
        <select
          aria-label="Filter kelas"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          disabled={Boolean(capabilities.scopeToAssignedClassOnly && currentUser.assignedClass)}
          className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 disabled:bg-slate-100"
        >
          <option value="SEMUA">Semua Kelas</option>
          {classes.map((c) => (
            <option key={c.id} value={c.name}>
              Kelas {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Recap Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Nama Siswa</th>
                <th className="py-3 px-4">Kelas</th>
                <th className="py-3 px-4 text-right">Total Poin Pelanggaran</th>
                <th className="py-3 px-4 text-right">Poin Positif (Terpisah)</th>
                <th className="py-3 px-4 text-right">Riwayat Pelanggaran</th>
                <th className="py-3 px-4 text-right">Riwayat Pembinaan</th>
                <th className="py-3 px-4">Status Tindak Lanjut</th>
                <th className="py-3 px-4 text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {recapRows.map((row) => (
                <tr key={row.student.id} className="hover:bg-slate-50/80">
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-900">{row.student.fullName}</p>
                    <p className="text-xs font-mono text-slate-500">{row.student.nis}</p>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-800">
                    {row.student.className}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                    {row.totalViolationPoints}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                    +{row.totalPositivePoints}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {row.verifiedCount} sah
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {row.coachings.length} sesi
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusText status={row.followUpStatus} />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedStudentId(row.student.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Riwayat</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Detail Modal */}
      {activeDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Portofolio Kedisiplinan: {activeDetail.student.fullName}
                </h3>
                <p className="text-xs text-slate-500">
                  Kelas {activeDetail.student.className} · NIS {activeDetail.student.nis} ·{' '}
                  {activeDetail.followUpStatus}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudentId(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Separated Score Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                  <p className="text-xs text-slate-500">Total Poin Pelanggaran</p>
                  <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
                    {activeDetail.totalViolationPoints}
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/60">
                  <p className="text-xs text-emerald-800">Poin Prestasi / Positif</p>
                  <p className="font-mono tabular-nums text-2xl font-bold text-emerald-700 mt-1">
                    +{activeDetail.totalPositivePoints}
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 bg-white">
                  <p className="text-xs text-slate-500">Tindak Lanjut</p>
                  <div className="mt-2">
                    <StatusText status={activeDetail.followUpStatus} />
                  </div>
                </div>
              </div>

              {/* Section 1: Riwayat Pelanggaran */}
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-3">
                  1. Riwayat Pelanggaran (Rekam Jejak Utuh)
                </h4>
                {activeDetail.allViolations.length === 0 ? (
                  <p className="text-xs text-slate-500 p-4 border border-slate-200 rounded-xl">
                    Tidak ada catatan pelanggaran untuk siswa ini.
                  </p>
                ) : (
                  <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                    {activeDetail.allViolations.map((v) => (
                      <div key={v.id} className="p-3.5 flex items-start justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{v.violationTitle}</p>
                          <p className="text-xs text-slate-600 mt-0.5">{v.chronology}</p>
                          <p className="text-[11px] font-mono text-slate-400 mt-1">
                            {v.incidentDate} · Pelapor: {v.reporterName} ·{' '}
                            {v.status === 'Terverifikasi' ? `+${v.points} poin` : '0 poin aktif'}
                          </p>
                        </div>
                        <StatusText status={v.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Section 2: Prestasi & Perilaku Positif */}
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <Award className="w-4 h-4 text-emerald-700" />
                  <span>2. Catatan Prestasi &amp; Perilaku Positif (Terpisah)</span>
                </h4>
                {activeDetail.positives.length === 0 ? (
                  <p className="text-xs text-slate-500 p-4 border border-slate-200 rounded-xl">
                    Belum ada catatan prestasi positif.
                  </p>
                ) : (
                  <div className="border border-emerald-200 rounded-xl divide-y divide-emerald-100 bg-emerald-50/30">
                    {activeDetail.positives.map((p) => (
                      <div key={p.id} className="p-3.5 flex items-start justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{p.title}</p>
                          <p className="text-xs text-slate-600 mt-0.5">{p.notes}</p>
                          <p className="text-[11px] font-mono text-slate-500 mt-1">
                            {p.date} · {p.category} · Dicatat: {p.recordedBy}
                          </p>
                        </div>
                        <span className="font-mono tabular-nums text-sm font-bold text-emerald-700 shrink-0">
                          +{p.positivePoints}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Section 3: Riwayat Pembinaan */}
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-3">
                  3. Riwayat Pembinaan Siswa
                </h4>
                {activeDetail.coachings.length === 0 ? (
                  <p className="text-xs text-slate-500 p-4 border border-slate-200 rounded-xl">
                    Belum ada riwayat pembinaan.
                  </p>
                ) : (
                  <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                    {activeDetail.coachings.map((c) => (
                      <div key={c.id} className="p-3.5 flex items-start justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{c.programType}</p>
                          <p className="text-xs text-slate-600 mt-0.5">{c.notes}</p>
                          <p className="text-[11px] font-mono text-slate-400 mt-1">
                            Mulai {c.startDate} · Target {c.targetDate} · Pembina: {c.mentorName}
                          </p>
                        </div>
                        <StatusText status={c.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Positive Record Modal */}
      {positiveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">
                Catat Prestasi / Perilaku Positif
              </h3>
              <button
                type="button"
                onClick={() => setPositiveModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSavePositive} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Siswa *
                </label>
                <select
                  value={posForm.studentId}
                  onChange={(e) => setPosForm({ ...posForm, studentId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.className})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal *
                  </label>
                  <input
                    type="date"
                    value={posForm.date}
                    onChange={(e) => setPosForm({ ...posForm, date: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    value={posForm.category}
                    onChange={(e) =>
                      setPosForm({
                        ...posForm,
                        category: e.target.value as PositiveRecord['category'],
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Perilaku Teladan">Perilaku Teladan</option>
                    <option value="Akademik">Akademik</option>
                    <option value="Non-Akademik">Non-Akademik</option>
                    <option value="Sosial & Kepedulian">Sosial &amp; Kepedulian</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Poin Positif
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={posForm.positivePoints}
                    onChange={(e) =>
                      setPosForm({ ...posForm, positivePoints: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Uraian Prestasi / Sikap Positif *
                </label>
                <input
                  type="text"
                  value={posForm.title}
                  onChange={(e) => setPosForm({ ...posForm, title: e.target.value })}
                  placeholder="Contoh: Menjadi petugas upacara terbaik minggu ini"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan Pendidik
                </label>
                <textarea
                  rows={2}
                  value={posForm.notes}
                  onChange={(e) => setPosForm({ ...posForm, notes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPositiveModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan Prestasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
