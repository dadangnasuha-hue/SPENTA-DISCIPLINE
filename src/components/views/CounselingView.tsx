import React, { useMemo, useState } from 'react';
import { Lock, Plus, Search, Eye, X, ShieldCheck } from 'lucide-react';
import {
  CounselingCategory,
  CounselingRecord,
  Student,
  UserAccount,
} from '../../types';
import { getRoleCapabilities } from '../../utils/rbac';
import { StatusText } from '../StatusText';

interface CounselingViewProps {
  counselings: CounselingRecord[];
  students: Student[];
  currentUser: UserAccount;
  onAddCounseling: (record: Omit<CounselingRecord, 'id'>) => void;
  onUpdateCounselingStatus: (
    id: string,
    status: CounselingRecord['status']
  ) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

export const CounselingView: React.FC<CounselingViewProps> = ({
  counselings,
  students,
  currentUser,
  onAddCounseling,
  onUpdateCounselingStatus,
  onNotify,
}) => {
  const capabilities = getRoleCapabilities(currentUser.role);
  const [search, setSearch] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<CounselingRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState<{
    studentId: string;
    sessionDate: string;
    category: CounselingCategory;
    summary: string;
    confidentialNotes: string;
    followUpPlan: string;
  }>({
    studentId: students[0]?.id || '',
    sessionDate: '2026-12-16',
    category: 'Kedisiplinan',
    summary: '',
    confidentialNotes: '',
    followUpPlan: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return counselings;
    return counselings.filter(
      (c) =>
        c.studentName.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }, [counselings, search]);

  if (!capabilities.canAccessConfidentialCounseling) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-2xl mx-auto text-center space-y-3">
        <div className="w-12 h-12 rounded-xl bg-slate-100 text-[#0B2545] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          Akses Catatan Konseling BK Dibatasi
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Sesuai kebijakan hak akses aplikasi, catatan konseling pribadi siswa hanya dapat diakses oleh <strong>Administrator, Kepala Sekolah, Wakasek Kesiswaan, dan Guru BK</strong> yang berwenang.
        </p>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetStudent = students.find((s) => s.id === form.studentId);
    if (!targetStudent || !form.summary.trim() || !form.confidentialNotes.trim()) {
      onNotify(
        'error',
        'Data konseling belum lengkap',
        'Pilih siswa serta isi ringkasan dan catatan rahasia konseling.'
      );
      return;
    }
    onAddCounseling({
      studentId: targetStudent.id,
      studentName: targetStudent.fullName,
      className: targetStudent.className,
      sessionDate: form.sessionDate,
      category: form.category,
      counselorName: currentUser.fullName,
      summary: form.summary.trim(),
      confidentialNotes: form.confidentialNotes.trim(),
      followUpPlan: form.followUpPlan.trim() || 'Pemantauan berkala.',
      status: 'Berlangsung',
    });
    onNotify(
      'success',
      'Catatan konseling tersimpan',
      `Sesi konseling ${targetStudent.fullName} disimpan dalam akses terbatas BK.`
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Konseling BK</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Catatan layanan konseling individual dan pendampingan psikososial siswa (akses terbatas).
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setForm({
              studentId: students[0]?.id || '',
              sessionDate: '2026-12-16',
              category: 'Kedisiplinan',
              summary: '',
              confidentialNotes: '',
              followUpPlan: '',
            });
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          <Plus className="w-4 h-4" />
          <span>Catat Sesi Konseling</span>
        </button>
      </div>

      <div className="flex items-start gap-3 p-4 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950">
        <ShieldCheck className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
        <span>
          <strong>Kerahasiaan Terjaga:</strong> Catatan pada halaman ini tidak ditampilkan kepada Guru Pelapor, Wali Kelas, maupun publik.
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari siswa, kategori, atau ringkasan..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[840px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Siswa &amp; Kelas</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4">Konselor</th>
                <th className="py-3 px-4">Ringkasan Sesi</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80">
                  <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-600">
                    {item.sessionDate}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-900">{item.studentName}</p>
                    <p className="text-xs text-slate-500">Kelas {item.className}</p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">{item.category}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">{item.counselorName}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                    {item.summary}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusText status={item.status} />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedRecord(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Catatan</span>
                      </button>
                      <select
                        aria-label={`Ubah status konseling ${item.studentName}`}
                        value={item.status}
                        onChange={(e) => {
                          const next = e.target.value as CounselingRecord['status'];
                          onUpdateCounselingStatus(item.id, next);
                          onNotify('success', 'Status konseling diperbarui', `${item.studentName}: ${next}`);
                        }}
                        className="px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white cursor-pointer"
                      >
                        <option value="Terjadwal">Terjadwal</option>
                        <option value="Berlangsung">Berlangsung</option>
                        <option value="Selesai">Selesai</option>
                      </select>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Confidential Notes Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Catatan Konseling Rahasia
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedRecord.studentName} · Kelas {selectedRecord.className}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Ringkasan</p>
                <p className="font-medium text-slate-900 mt-0.5">{selectedRecord.summary}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Catatan Rahasia Konselor</p>
                <p className="mt-1 p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 leading-relaxed">
                  {selectedRecord.confidentialNotes}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Rencana Tindak Lanjut</p>
                <p className="text-slate-800 mt-0.5">{selectedRecord.followUpPlan}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Counseling Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Catat Sesi Konseling BK</h3>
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
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Sesi *
                  </label>
                  <input
                    type="date"
                    value={form.sessionDate}
                    onChange={(e) => setForm({ ...form, sessionDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bidang Layanan
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        category: e.target.value as CounselingCategory,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Kedisiplinan">Kedisiplinan</option>
                    <option value="Pribadi">Pribadi</option>
                    <option value="Sosial">Sosial</option>
                    <option value="Belajar">Belajar</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ringkasan Sesi *
                </label>
                <input
                  type="text"
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan Rahasia Konselor *
                </label>
                <textarea
                  rows={3}
                  value={form.confidentialNotes}
                  onChange={(e) => setForm({ ...form, confidentialNotes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Rencana Tindak Lanjut
                </label>
                <input
                  type="text"
                  value={form.followUpPlan}
                  onChange={(e) => setForm({ ...form, followUpPlan: e.target.value })}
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
                  Simpan Catatan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
