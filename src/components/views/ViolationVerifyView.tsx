import React, { useMemo, useState } from 'react';
import { Search, CheckCircle2, XCircle, Eye, X, Paperclip } from 'lucide-react';
import { UserAccount, ViolationReport, ViolationStatus } from '../../types';
import { getRoleCapabilities } from '../../utils/rbac';
import { StatusText } from '../StatusText';

interface ViolationVerifyViewProps {
  violations: ViolationReport[];
  currentUser: UserAccount;
  onVerify: (violationId: string) => void;
  onReject: (violationId: string, reason: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

export const ViolationVerifyView: React.FC<ViolationVerifyViewProps> = ({
  violations,
  currentUser,
  onVerify,
  onReject,
  onNotify,
}) => {
  const capabilities = getRoleCapabilities(currentUser.role);
  const [statusFilter, setStatusFilter] = useState<'SEMUA' | ViolationStatus>(
    capabilities.canVerifyViolation ? 'Menunggu Verifikasi' : 'SEMUA'
  );
  const [search, setSearch] = useState('');
  const [inspectItem, setInspectItem] = useState<ViolationReport | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ViolationReport | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...violations]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((v) => {
        if (
          capabilities.scopeToAssignedClassOnly &&
          currentUser.assignedClass &&
          v.className !== currentUser.assignedClass
        ) {
          return false;
        }
        if (statusFilter !== 'SEMUA' && v.status !== statusFilter) return false;
        if (!q) return true;
        return (
          v.studentName.toLowerCase().includes(q) ||
          v.violationTitle.toLowerCase().includes(q) ||
          v.reporterName.toLowerCase().includes(q)
        );
      });
  }, [
    violations,
    statusFilter,
    search,
    capabilities.scopeToAssignedClassOnly,
    currentUser.assignedClass,
  ]);

  const counts = useMemo(() => {
    const scoped =
      capabilities.scopeToAssignedClassOnly && currentUser.assignedClass
        ? violations.filter((v) => v.className === currentUser.assignedClass)
        : violations;
    return {
      all: scoped.length,
      pending: scoped.filter((v) => v.status === 'Menunggu Verifikasi').length,
      verified: scoped.filter((v) => v.status === 'Terverifikasi').length,
      rejected: scoped.filter((v) => v.status === 'Ditolak').length,
    };
  }, [violations, capabilities.scopeToAssignedClassOnly, currentUser.assignedClass]);

  const handleConfirmVerify = (item: ViolationReport) => {
    onVerify(item.id);
    onNotify(
      'success',
      'Laporan diverifikasi',
      `+${item.points} poin pelanggaran resmi dicatat untuk ${item.studentName}.`
    );
    setInspectItem(null);
  };

  const handleConfirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 5) {
      onNotify('error', 'Alasan penolakan wajib diisi', 'Minimal 5 karakter.');
      return;
    }
    onReject(rejectTarget.id, rejectReason.trim());
    onNotify(
      'info',
      'Laporan ditolak',
      `Laporan untuk ${rejectTarget.studentName} ditolak; poin tetap 0.`
    );
    setRejectTarget(null);
    setRejectReason('');
    setInspectItem(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Verifikasi Pelanggaran</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Pemeriksaan fakta laporan sebelum poin kedisiplinan resmi dibukukan ke catatan siswa.
        </p>
      </div>

      {/* Filter Tabs & Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {[
            { key: 'Menunggu Verifikasi', label: `Menunggu (${counts.pending})` },
            { key: 'Terverifikasi', label: `Terverifikasi (${counts.verified})` },
            { key: 'Ditolak', label: `Ditolak (${counts.rejected})` },
            { key: 'SEMUA', label: `Semua (${counts.all})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key as 'SEMUA' | ViolationStatus)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama siswa, pelanggaran, pelapor..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[920px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Siswa &amp; Kelas</th>
                <th className="py-3 px-4">Pelanggaran</th>
                <th className="py-3 px-4">Pelapor</th>
                <th className="py-3 px-4 text-right">Bobot</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    Tidak ada laporan pada filter status ini.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                      {item.incidentDate}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{item.studentName}</p>
                      <p className="text-xs text-slate-500">Kelas {item.className}</p>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="text-slate-800 font-medium line-clamp-2">
                        {item.violationTitle}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{item.category}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700">{item.reporterName}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                      {item.status === 'Ditolak' ? '0' : item.points}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusText status={item.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInspectItem(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Detail</span>
                        </button>

                        {capabilities.canVerifyViolation &&
                          item.status === 'Menunggu Verifikasi' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleConfirmVerify(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Verifikasi</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectTarget(item);
                                  setRejectReason('');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Tolak</span>
                              </button>
                            </>
                          )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspect Detail Modal */}
      {inspectItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Detail Laporan Pelanggaran</h3>
              <button
                type="button"
                onClick={() => setInspectItem(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <p className="font-bold text-slate-900 text-base">{inspectItem.studentName}</p>
                  <p className="text-xs text-slate-500">
                    Kelas {inspectItem.className} · Kejadian {inspectItem.incidentDate}
                  </p>
                </div>
                <StatusText status={inspectItem.status} />
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="text-slate-500">Kategori</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{inspectItem.category}</p>
                </div>
                <div>
                  <p className="text-slate-500">Bobot Poin</p>
                  <p className="font-mono font-bold text-slate-900 mt-0.5">
                    {inspectItem.points} poin{' '}
                    {inspectItem.status !== 'Terverifikasi' && '(belum aktif)'}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-500">Jenis Pelanggaran</p>
                <p className="font-medium text-slate-900 mt-0.5">{inspectItem.violationTitle}</p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Kronologi Kejadian</p>
                <p className="mt-1 p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 leading-relaxed">
                  {inspectItem.chronology}
                </p>
              </div>

              <div className="text-xs text-slate-600">
                Pelapor: <strong className="text-slate-900">{inspectItem.reporterName}</strong> ·
                Dicatat <span className="font-mono">{inspectItem.createdAt}</span>
              </div>

              {inspectItem.attachmentName && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <Paperclip className="w-4 h-4 text-sky-700" />
                    <span>Lampiran: {inspectItem.attachmentName}</span>
                  </div>
                  {inspectItem.attachmentDataUrl?.startsWith('data:image/') && (
                    <img
                      src={inspectItem.attachmentDataUrl}
                      alt="Lampiran bukti kejadian"
                      className="max-h-48 rounded-md border border-slate-200 object-contain"
                    />
                  )}
                </div>
              )}

              {inspectItem.verifiedBy && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  Diproses oleh <strong>{inspectItem.verifiedBy}</strong> pada{' '}
                  <span className="font-mono">{inspectItem.verifiedAt}</span>
                  {inspectItem.rejectionReason && (
                    <p className="mt-1 text-red-700 font-medium">
                      Alasan penolakan: {inspectItem.rejectionReason}
                    </p>
                  )}
                </div>
              )}

              {capabilities.canVerifyViolation &&
                inspectItem.status === 'Menunggu Verifikasi' && (
                  <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setRejectTarget(inspectItem);
                        setRejectReason('');
                      }}
                      className="px-4 py-2 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 text-sm font-semibold cursor-pointer"
                    >
                      Tolak Laporan
                    </button>
                    <button
                      type="button"
                      onClick={() => handleConfirmVerify(inspectItem)}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
                    >
                      Verifikasi &amp; Aktifkan Poin
                    </button>
                  </div>
                )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Tolak Laporan Pelanggaran</h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleConfirmReject} className="p-6 space-y-4">
              <p className="text-xs text-slate-600">
                Laporan atas nama <strong>{rejectTarget.studentName}</strong> akan ditolak dan tidak menambah poin pelanggaran.
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Alasan Penolakan *
                </label>
                <textarea
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Jelaskan alasan penolakan verifikasi..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Konfirmasi Tolak
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
