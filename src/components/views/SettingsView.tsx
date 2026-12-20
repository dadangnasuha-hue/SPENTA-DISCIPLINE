import React, { useMemo, useState } from 'react';
import { RotateCcw, Search, Database, ShieldCheck } from 'lucide-react';
import { AuditLogEntry, SchoolSettings, UserAccount } from '../../types';
import { getRoleCapabilities } from '../../utils/rbac';

interface SettingsViewProps {
  settings: SchoolSettings;
  auditLogs: AuditLogEntry[];
  currentUser: UserAccount;
  onUpdateSettings: (settings: SchoolSettings) => void;
  onResetDemo: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  auditLogs,
  currentUser,
  onUpdateSettings,
  onResetDemo,
  onNotify,
}) => {
  const capabilities = getRoleCapabilities(currentUser.role);
  const [activeTab, setActiveTab] = useState<'profil' | 'audit' | 'sistem'>(
    capabilities.canEditSettings ? 'profil' : 'audit'
  );
  const [form, setForm] = useState<SchoolSettings>(settings);
  const [logSearch, setLogSearch] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (l) =>
        l.actorName.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.module.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q)
    );
  }, [auditLogs, logSearch]);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(form);
    onNotify('success', 'Pengaturan disimpan', 'Profil sekolah dan ambang batas poin diperbarui.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Pengaturan &amp; Audit Log</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Konfigurasi identitas sekolah, ambang poin tindak lanjut, dan jejak aktivitas pengguna.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {capabilities.canEditSettings && (
          <button
            type="button"
            onClick={() => setActiveTab('profil')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              activeTab === 'profil'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Profil Sekolah &amp; Ambang Poin
          </button>
        )}
        {capabilities.canViewAuditLogs && (
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              activeTab === 'audit'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Audit Log Aktivitas ({auditLogs.length})
          </button>
        )}
        {capabilities.canEditSettings && (
          <button
            type="button"
            onClick={() => setActiveTab('sistem')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              activeTab === 'sistem'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Arsitektur Database &amp; Reset Demo
          </button>
        )}
      </div>

      {/* Tab 1: School Settings */}
      {activeTab === 'profil' && capabilities.canEditSettings && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 max-w-3xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Sekolah
              </label>
              <input
                type="text"
                value={form.schoolName}
                onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Singkatan
              </label>
              <input
                type="text"
                value={form.shortName}
                onChange={(e) => setForm({ ...form, shortName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tahun Ajaran Aktif
              </label>
              <input
                type="text"
                value={form.academicYear}
                onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Semester
              </label>
              <select
                value={form.semester}
                onChange={(e) =>
                  setForm({ ...form, semester: e.target.value as 'Ganjil' | 'Genap' })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kepala Sekolah
              </label>
              <input
                type="text"
                value={form.principalName}
                onChange={(e) => setForm({ ...form, principalName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NIP Kepala Sekolah
              </label>
              <input
                type="text"
                value={form.principalNip}
                onChange={(e) => setForm({ ...form, principalNip: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Ambang Batas Poin Tindak Lanjut
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pembinaan Wali Kelas
                </label>
                <input
                  type="number"
                  value={form.thresholdWaliKelas}
                  onChange={(e) =>
                    setForm({ ...form, thresholdWaliKelas: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pemanggilan Orang Tua &amp; BK
                </label>
                <input
                  type="number"
                  value={form.thresholdPemanggilan}
                  onChange={(e) =>
                    setForm({ ...form, thresholdPemanggilan: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Konferensi Kasus / SP Khusus
                </label>
                <input
                  type="number"
                  value={form.thresholdKonferensiKasus}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      thresholdKonferensiKasus: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white text-sm font-semibold cursor-pointer"
            >
              Simpan Pengaturan
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Audit Log */}
      {activeTab === 'audit' && capabilities.canViewAuditLogs && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Cari pelaku, modul, atau rincian tindakan..."
                className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Waktu</th>
                    <th className="py-3 px-4">Pengguna</th>
                    <th className="py-3 px-4">Peran</th>
                    <th className="py-3 px-4">Modul</th>
                    <th className="py-3 px-4">Tindakan</th>
                    <th className="py-3 px-4">Rincian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                        {log.timestamp}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {log.actorName}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">{log.actorRole}</td>
                      <td className="py-3 px-4 text-xs text-sky-800 font-medium">
                        {log.module}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-slate-900">
                        {log.action}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-md">
                        {log.details}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Database Readiness & Demo Reset */}
      {activeTab === 'sistem' && capabilities.canEditSettings && (
        <div className="space-y-4 max-w-3xl">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-[#0B2545]">
              <Database className="w-5 h-5" />
              <h3 className="text-base font-bold">Kesiapan Integrasi Database &amp; Keamanan Tahap 1</h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Seluruh entitas data saat ini dikelola melalui lapisan abstraksi <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">DataRepository</span> dan struktur tipe terpisah pada <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">src/types/index.ts</span>. Pada tahap pengembangan berikutnya, penyimpanan lokal dapat langsung dihubungkan ke backend API (PostgreSQL / MySQL / Cloud Firestore) serta autentikasi server (SSO Belajar.id atau JWT).
            </p>
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-900">
              <ShieldCheck className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
              <span>
                Aplikasi Tahap 1 tidak menampilkan data pelanggaran siswa ke publik dan hanya menggunakan data contoh sintetis. Autentikasi produksi belum diaktifkan pada tahap demonstrasi ini.
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Pulihkan Data Contoh Awal</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Mengembalikan seluruh data siswa, pelanggaran, pembinaan, dan surat ke kondisi awal demonstrasi.
              </p>
            </div>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Data Contoh</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetDemo();
                    setConfirmReset(false);
                    onNotify('info', 'Data contoh dipulihkan', 'Seluruh data kembali ke kondisi awal demonstrasi.');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Ya, Pulihkan
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
