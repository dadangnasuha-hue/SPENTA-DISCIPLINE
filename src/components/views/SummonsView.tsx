import React, { useMemo, useState } from 'react';
import { Plus, Printer, Eye, X } from 'lucide-react';
import {
  SchoolSettings,
  Student,
  SummonsLetter,
  SummonsStatus,
  UserAccount,
  ViolationReport,
} from '../../types';
import { getRoleCapabilities } from '../../utils/rbac';
import { SchoolLogo } from '../SchoolLogo';
import { StatusText } from '../StatusText';

interface SummonsViewProps {
  summons: SummonsLetter[];
  students: Student[];
  violations: ViolationReport[];
  settings: SchoolSettings;
  currentUser: UserAccount;
  onAddSummons: (letter: Omit<SummonsLetter, 'id'>) => void;
  onUpdateSummonsStatus: (id: string, status: SummonsStatus) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

export const SummonsView: React.FC<SummonsViewProps> = ({
  summons,
  students,
  violations,
  settings,
  currentUser,
  onAddSummons,
  onUpdateSummonsStatus,
  onNotify,
}) => {
  const capabilities = getRoleCapabilities(currentUser.role);
  const [previewLetter, setPreviewLetter] = useState<SummonsLetter | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState<{
    studentId: string;
    meetingDate: string;
    meetingTime: string;
    location: string;
    reason: string;
  }>({
    studentId: students[0]?.id || '',
    meetingDate: '2026-12-21',
    meetingTime: '09:00 WIB',
    location: 'Ruang Bimbingan Konseling SMP Negeri 3 Kota Cirebon',
    reason: '',
  });

  const scopedSummons = useMemo(() => {
    if (capabilities.scopeToAssignedClassOnly && currentUser.assignedClass) {
      return summons.filter((s) => s.className === currentUser.assignedClass);
    }
    return summons;
  }, [summons, capabilities.scopeToAssignedClassOnly, currentUser.assignedClass]);

  const getStudentPoints = (studentId: string) =>
    violations
      .filter((v) => v.studentId === studentId && v.status === 'Terverifikasi')
      .reduce((sum, v) => sum + v.points, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetStudent = students.find((s) => s.id === form.studentId);
    if (!targetStudent || form.reason.trim().length < 5) {
      onNotify('error', 'Data surat belum lengkap', 'Pilih siswa dan tuliskan alasan pemanggilan.');
      return;
    }

    const seq = 122 + summons.length;
    const letterNumber = `421.3/${seq}/SPENTA-BK/XII/2026`;
    const points = getStudentPoints(targetStudent.id);

    onAddSummons({
      letterNumber,
      studentId: targetStudent.id,
      studentName: targetStudent.fullName,
      className: targetStudent.className,
      parentName: targetStudent.parentName,
      parentWhatsapp: targetStudent.parentWhatsapp,
      reason: form.reason.trim(),
      totalViolationPointsAtIssue: points,
      meetingDate: form.meetingDate,
      meetingTime: form.meetingTime,
      location: form.location,
      issuedBy: currentUser.fullName,
      issuedDate: '2026-12-16',
      status: 'Draft',
    });

    onNotify('success', 'Surat pemanggilan dibuat', `Nomor surat ${letterNumber} tersimpan.`);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Surat Pemanggilan Orang Tua</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Penerbitan surat resmi undangan koordinasi pembinaan siswa bersama orang tua/wali.
          </p>
        </div>

        {capabilities.canManageSummons && (
          <button
            type="button"
            onClick={() => {
              setForm({
                studentId: students[0]?.id || '',
                meetingDate: '2026-12-21',
                meetingTime: '09:00 WIB',
                location: 'Ruang Bimbingan Konseling SMP Negeri 3 Kota Cirebon',
                reason: '',
              });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Surat Pemanggilan</span>
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Nomor Surat</th>
                <th className="py-3 px-4">Siswa &amp; Kelas</th>
                <th className="py-3 px-4">Orang Tua/Wali</th>
                <th className="py-3 px-4">Jadwal Pertemuan</th>
                <th className="py-3 px-4 text-right">Poin Saat Terbit</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {scopedSummons.map((letter) => (
                <tr key={letter.id} className="hover:bg-slate-50/80">
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#0B2545]">
                    {letter.letterNumber}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-900">{letter.studentName}</p>
                    <p className="text-xs text-slate-500">Kelas {letter.className}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="text-slate-800">{letter.parentName}</p>
                    <p className="text-xs font-mono text-slate-500">{letter.parentWhatsapp}</p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700 font-mono tabular-nums">
                    {letter.meetingDate} · {letter.meetingTime}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                    {letter.totalViolationPointsAtIssue}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusText status={letter.status} />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewLetter(letter)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Pratinjau</span>
                      </button>

                      {capabilities.canManageSummons && (
                        <select
                          aria-label={`Ubah status surat ${letter.letterNumber}`}
                          value={letter.status}
                          onChange={(e) => {
                            const next = e.target.value as SummonsStatus;
                            onUpdateSummonsStatus(letter.id, next);
                            onNotify('success', 'Status surat diperbarui', `${letter.letterNumber}: ${next}`);
                          }}
                          className="px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white cursor-pointer"
                        >
                          <option value="Draft">Draft</option>
                          <option value="Terkirim">Terkirim</option>
                          <option value="Dihadiri">Dihadiri</option>
                          <option value="Dijadwalkan Ulang">Dijadwalkan Ulang</option>
                        </select>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Printable Letter Preview Modal */}
      {previewLetter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 no-print">
              <h3 className="text-base font-bold text-slate-900">Pratinjau Surat Resmi</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak Surat</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLetter(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-8 sm:p-10 space-y-6 text-sm text-slate-900">
              {/* Letterhead */}
              <div className="flex items-center gap-4 pb-4 border-b-2 border-slate-900">
                <SchoolLogo size={56} variant="navy" className="shrink-0" />
                <div className="text-center flex-1">
                  <p className="text-xs font-semibold tracking-wide text-slate-700">
                    PEMERINTAH DAERAH KOTA CIREBON · DINAS PENDIDIKAN
                  </p>
                  <h4 className="text-lg font-extrabold text-slate-900">
                    {settings.schoolName.toUpperCase()}
                  </h4>
                  <p className="text-xs text-slate-600">
                    {settings.address}
                    {settings.city &&
                    !settings.address.toLowerCase().includes(settings.city.toLowerCase())
                      ? `, ${settings.city}`
                      : ''}
                  </p>
                </div>
              </div>

              <div className="flex justify-between text-xs">
                <div>
                  <p>
                    Nomor : <span className="font-mono">{previewLetter.letterNumber}</span>
                  </p>
                  <p>Perihal : Undangan Pembinaan Orang Tua / Wali Siswa</p>
                </div>
                <p>Cirebon, {previewLetter.issuedDate}</p>
              </div>

              <div className="space-y-2">
                <p>Kepada Yth.</p>
                <p className="font-semibold">{previewLetter.parentName}</p>
                <p>
                  Orang Tua/Wali dari <strong>{previewLetter.studentName}</strong> (Kelas{' '}
                  {previewLetter.className})
                </p>
                <p>di Tempat</p>
              </div>

              <div className="space-y-3 leading-relaxed">
                <p>Dengan hormat,</p>
                <p>
                  Sehubungan dengan upaya pembinaan kedisiplinan dan perkembangan karakter putra/putri Bapak/Ibu di {settings.schoolName}, bersama ini kami mengundang Bapak/Ibu untuk hadir pada pertemuan koordinasi dengan rincian berikut:
                </p>
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                  <p>
                    <strong>Hari / Tanggal:</strong> {previewLetter.meetingDate}
                  </p>
                  <p>
                    <strong>Waktu:</strong> {previewLetter.meetingTime}
                  </p>
                  <p>
                    <strong>Tempat:</strong> {previewLetter.location}
                  </p>
                  <p>
                    <strong>Keperluan:</strong> {previewLetter.reason}
                  </p>
                </div>
                <p>
                  Mengingat pentingnya sinergi antara pihak sekolah dan orang tua dalam mendampingi peserta didik, kami mengharapkan kehadiran Bapak/Ibu tepat pada waktunya.
                </p>
              </div>

              <div className="pt-6 flex justify-end">
                <div className="text-center w-64 space-y-14">
                  <div>
                    <p className="text-xs">Mengetahui,</p>
                    <p className="text-xs font-semibold">Kepala {settings.schoolName}</p>
                  </div>
                  <div>
                    <p className="font-bold underline">{settings.principalName}</p>
                    <p className="text-xs font-mono text-slate-600">
                      NIP. {settings.principalNip}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Summons Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 no-print">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Buat Surat Pemanggilan</h3>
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
                  Pilih Siswa *
                </label>
                <select
                  value={form.studentId}
                  onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.className} · {getStudentPoints(s.id)} poin)
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Pertemuan *
                  </label>
                  <input
                    type="date"
                    value={form.meetingDate}
                    onChange={(e) => setForm({ ...form, meetingDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Waktu Pertemuan *
                  </label>
                  <input
                    type="text"
                    value={form.meetingTime}
                    onChange={(e) => setForm({ ...form, meetingTime: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Lokasi Pertemuan *
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alasan / Perihal Pemanggilan *
                </label>
                <textarea
                  rows={3}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  placeholder="Jelaskan keperluan koordinasi pembinaan..."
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
                  Terbitkan Draf Surat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
