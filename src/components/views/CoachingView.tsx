import React, { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { CoachingRecord, CoachingStatus, Student, Teacher, UserAccount } from '../../types';
import { getRoleCapabilities } from '../../utils/rbac';
import { StatusText } from '../StatusText';

interface CoachingViewProps {
  coachings: CoachingRecord[];
  students: Student[];
  teachers: Teacher[];
  currentUser: UserAccount;
  onAddCoaching: (record: Omit<CoachingRecord, 'id'>) => void;
  onUpdateCoachingStatus: (id: string, status: CoachingStatus) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

export const CoachingView: React.FC<CoachingViewProps> = ({
  coachings,
  students,
  teachers,
  currentUser,
  onAddCoaching,
  onUpdateCoachingStatus,
  onNotify,
}) => {
  const capabilities = getRoleCapabilities(currentUser.role);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('SEMUA');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState<{
    studentId: string;
    startDate: string;
    targetDate: string;
    programType: CoachingRecord['programType'];
    mentorName: string;
    notes: string;
  }>({
    studentId: students[0]?.id || '',
    startDate: '2026-12-16',
    targetDate: '2026-12-30',
    programType: 'Pembinaan Wali Kelas',
    mentorName: currentUser.fullName,
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return coachings.filter((c) => {
      if (
        capabilities.scopeToAssignedClassOnly &&
        currentUser.assignedClass &&
        c.className !== currentUser.assignedClass
      ) {
        return false;
      }
      if (statusFilter !== 'SEMUA' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.studentName.toLowerCase().includes(q) ||
        c.mentorName.toLowerCase().includes(q) ||
        c.notes.toLowerCase().includes(q)
      );
    });
  }, [
    coachings,
    search,
    statusFilter,
    capabilities.scopeToAssignedClassOnly,
    currentUser.assignedClass,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetStudent = students.find((s) => s.id === form.studentId);
    if (!targetStudent || form.notes.trim().length < 5) {
      onNotify('error', 'Data pembinaan belum lengkap', 'Pilih siswa dan isi rencana pembinaan.');
      return;
    }
    onAddCoaching({
      studentId: targetStudent.id,
      studentName: targetStudent.fullName,
      className: targetStudent.className,
      startDate: form.startDate,
      targetDate: form.targetDate,
      programType: form.programType,
      mentorName: form.mentorName,
      notes: form.notes.trim(),
      status: 'Berjalan',
    });
    onNotify('success', 'Program pembinaan ditambahkan', `Pembinaan untuk ${targetStudent.fullName} dimulai.`);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Pembinaan Siswa</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Pemantauan pendampingan kedisiplinan dan pembentukan karakter peserta didik.
          </p>
        </div>

        {capabilities.canManageCoaching && (
          <button
            type="button"
            onClick={() => {
              setForm({
                studentId: students[0]?.id || '',
                startDate: '2026-12-16',
                targetDate: '2026-12-30',
                programType: 'Pembinaan Wali Kelas',
                mentorName: currentUser.fullName,
                notes: '',
              });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Pembinaan</span>
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari siswa, pembina, atau catatan pembinaan..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
          />
        </div>
        <select
          aria-label="Filter status pembinaan"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700"
        >
          <option value="SEMUA">Semua Status</option>
          <option value="Berjalan">Berjalan</option>
          <option value="Perlu Eskalasi">Perlu Eskalasi</option>
          <option value="Selesai">Selesai</option>
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[880px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Siswa &amp; Kelas</th>
                <th className="py-3 px-4">Program Pembinaan</th>
                <th className="py-3 px-4">Pembina</th>
                <th className="py-3 px-4">Periode</th>
                <th className="py-3 px-4">Catatan &amp; Target</th>
                <th className="py-3 px-4">Status</th>
                {capabilities.canManageCoaching && (
                  <th className="py-3 px-4 text-right">Ubah Status</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80">
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-900">{item.studentName}</p>
                    <p className="text-xs text-slate-500">Kelas {item.className}</p>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-800">
                    {item.programType}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">{item.mentorName}</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                    {item.startDate} s.d. {item.targetDate}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs leading-relaxed">
                    {item.notes}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusText status={item.status} />
                  </td>
                  {capabilities.canManageCoaching && (
                    <td className="py-3.5 px-4 text-right">
                      <select
                        aria-label={`Ubah status pembinaan ${item.studentName}`}
                        value={item.status}
                        onChange={(e) => {
                          const next = e.target.value as CoachingStatus;
                          onUpdateCoachingStatus(item.id, next);
                          onNotify('success', 'Status pembinaan diperbarui', `${item.studentName}: ${next}`);
                        }}
                        className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white text-slate-700 cursor-pointer"
                      >
                        <option value="Berjalan">Berjalan</option>
                        <option value="Perlu Eskalasi">Perlu Eskalasi</option>
                        <option value="Selesai">Selesai</option>
                      </select>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Tambah Program Pembinaan</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Siswa *
                </label>
                <select
                  value={form.studentId}
                  onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.className})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jenis Pembinaan
                  </label>
                  <select
                    value={form.programType}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        programType: e.target.value as CoachingRecord['programType'],
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Pembinaan Wali Kelas">Pembinaan Wali Kelas</option>
                    <option value="Pembinaan Kesiswaan">Pembinaan Kesiswaan</option>
                    <option value="Pembinaan Kedisiplinan Terpadu">
                      Pembinaan Kedisiplinan Terpadu
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pembina
                  </label>
                  <select
                    value={form.mentorName}
                    onChange={(e) => setForm({ ...form, mentorName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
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
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Evaluasi
                  </label>
                  <input
                    type="date"
                    value={form.targetDate}
                    onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Rencana &amp; Catatan Pembinaan *
                </label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan Pembinaan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
