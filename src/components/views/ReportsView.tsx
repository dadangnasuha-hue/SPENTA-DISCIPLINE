import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, Download, HardDrive } from 'lucide-react';
import { AppDatabaseState, UserAccount } from '../../types';
import { getRoleCapabilities } from '../../utils/rbac';
import { buildExcelBlob, exportRowsToCsv, exportRowsToExcel } from '../../utils/excel';
import { DriveAuthError, uploadFileToDrive } from '../../services/googleDriveService';

interface ReportsViewProps {
  db: AppDatabaseState;
  currentUser: UserAccount;
  googleAccessToken: string | null;
  onConnectGoogle: () => Promise<void>;
  onTokenExpired: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  db,
  currentUser,
  googleAccessToken,
  onConnectGoogle,
  onTokenExpired,
  onNotify,
}) => {
  const capabilities = getRoleCapabilities(currentUser.role);
  const [classFilter, setClassFilter] = useState(
    capabilities.scopeToAssignedClassOnly && currentUser.assignedClass
      ? currentUser.assignedClass
      : 'SEMUA'
  );
  const [monthFilter, setMonthFilter] = useState('SEMUA');
  const [isUploadingDrive, setIsUploadingDrive] = useState(false);

  const filteredVerified = useMemo(() => {
    return db.violations.filter((v) => {
      if (v.status !== 'Terverifikasi') return false;
      if (
        capabilities.scopeToAssignedClassOnly &&
        currentUser.assignedClass &&
        v.className !== currentUser.assignedClass
      ) {
        return false;
      }
      if (classFilter !== 'SEMUA' && v.className !== classFilter) return false;
      if (monthFilter !== 'SEMUA' && !v.incidentDate.startsWith(monthFilter)) return false;
      return true;
    });
  }, [
    db.violations,
    classFilter,
    monthFilter,
    capabilities.scopeToAssignedClassOnly,
    currentUser.assignedClass,
  ]);

  const classSummary = useMemo(() => {
    const classes =
      capabilities.scopeToAssignedClassOnly && currentUser.assignedClass
        ? db.classes.filter((c) => c.name === currentUser.assignedClass)
        : db.classes;

    return classes.map((cls) => {
      const studentCount = db.students.filter((s) => s.className === cls.name).length;
      const clsViolations = filteredVerified.filter((v) => v.className === cls.name);
      const totalPoints = clsViolations.reduce((sum, v) => sum + v.points, 0);
      const positives = db.positiveRecords.filter((p) => p.className === cls.name);
      const totalPositive = positives.reduce((sum, p) => sum + p.positivePoints, 0);
      return {
        className: cls.name,
        homeroomTeacher: cls.homeroomTeacher,
        studentCount,
        violationCount: clsViolations.length,
        totalPoints,
        totalPositive,
      };
    });
  }, [
    db.classes,
    db.students,
    db.positiveRecords,
    filteredVerified,
    capabilities.scopeToAssignedClassOnly,
    currentUser.assignedClass,
  ]);

  const buildReportRows = () =>
    filteredVerified.map((v) => ({
      Tanggal: v.incidentDate,
      Siswa: v.studentName,
      Kelas: v.className,
      Kategori: v.category,
      Pelanggaran: v.violationTitle,
      Poin: v.points,
      Pelapor: v.reporterName,
      Verifikator: v.verifiedBy || '-',
    }));

  const handleExportExcel = () => {
    exportRowsToExcel(buildReportRows(), 'Laporan Kedisiplinan', 'Laporan_Kedisiplinan_SPENTA.xlsx');
    onNotify('success', 'Ekspor Excel selesai', 'Berkas Laporan_Kedisiplinan_SPENTA.xlsx diunduh.');
  };

  const handleExportCsv = () => {
    exportRowsToCsv(buildReportRows(), 'Laporan_Kedisiplinan_SPENTA.csv');
    onNotify('success', 'Ekspor CSV selesai', 'Berkas Laporan_Kedisiplinan_SPENTA.csv diunduh.');
  };

  const handleUploadToDrive = async () => {
    if (!googleAccessToken) {
      await onConnectGoogle();
      return;
    }
    setIsUploadingDrive(true);
    try {
      const blob = buildExcelBlob(buildReportRows(), 'Laporan Kedisiplinan');
      const stamp = new Date().toISOString().slice(0, 10);
      const fileName = `Laporan_Kedisiplinan_SPENTA_${stamp}.xlsx`;
      const uploaded = await uploadFileToDrive(
        googleAccessToken,
        blob,
        fileName,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      onNotify(
        'success',
        'Laporan tersimpan di Google Drive',
        `Berkas "${uploaded.name}" berhasil diunggah ke Google Drive.`
      );
    } catch (err) {
      if (err instanceof DriveAuthError) {
        onTokenExpired();
      }
      onNotify(
        'error',
        'Gagal menyimpan ke Google Drive',
        err instanceof Error ? err.message : 'Terjadi kesalahan saat mengunggah laporan.'
      );
    } finally {
      setIsUploadingDrive(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Laporan Kedisiplinan</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Rekapitulasi periodik pelanggaran terverifikasi dan ringkasan per kelas.
          </p>
        </div>

        {capabilities.canExportReports && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium cursor-pointer min-h-[40px]"
            >
              <Download className="w-4 h-4" />
              <span>Ekspor CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold cursor-pointer min-h-[40px]"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              <span>Ekspor Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              disabled={isUploadingDrive}
              onClick={handleUploadToDrive}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133563] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer min-h-[40px]"
            >
              <HardDrive className="w-4 h-4" />
              <span>
                {isUploadingDrive
                  ? 'Mengunggah...'
                  : googleAccessToken
                    ? 'Simpan ke Google Drive'
                    : 'Hubungkan Drive & Simpan'}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <select
          aria-label="Filter kelas laporan"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          disabled={Boolean(capabilities.scopeToAssignedClassOnly && currentUser.assignedClass)}
          className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 disabled:bg-slate-100"
        >
          <option value="SEMUA">Semua Kelas</option>
          {db.classes.map((c) => (
            <option key={c.id} value={c.name}>
              Kelas {c.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter bulan laporan"
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700"
        >
          <option value="SEMUA">Semua Bulan (Semester Ganjil 2026)</option>
          <option value="2026-12">Desember 2026</option>
          <option value="2026-11">November 2026</option>
          <option value="2026-10">Oktober 2026</option>
          <option value="2026-09">September 2026</option>
          <option value="2026-08">Agustus 2026</option>
          <option value="2026-07">Juli 2026</option>
        </select>
      </div>

      {/* Class Summary Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Rekapitulasi Per Kelas</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Kelas</th>
                <th className="py-3 px-4">Wali Kelas</th>
                <th className="py-3 px-4 text-right">Jumlah Siswa</th>
                <th className="py-3 px-4 text-right">Pelanggaran Terverifikasi</th>
                <th className="py-3 px-4 text-right">Akumulasi Poin Pelanggaran</th>
                <th className="py-3 px-4 text-right">Poin Prestasi Positif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {classSummary.map((row) => (
                <tr key={row.className} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4 font-bold text-slate-900">{row.className}</td>
                  <td className="py-3 px-4 text-slate-700">{row.homeroomTeacher}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{row.studentCount}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{row.violationCount}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                    {row.totalPoints}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                    +{row.totalPositive}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Verified Incident Detail Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Rincian Pelanggaran Terverifikasi ({filteredVerified.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Siswa</th>
                <th className="py-3 px-4">Kelas</th>
                <th className="py-3 px-4">Jenis Pelanggaran</th>
                <th className="py-3 px-4 text-right">Poin</th>
                <th className="py-3 px-4">Verifikator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredVerified.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Belum ada data pelanggaran terverifikasi pada filter ini.
                  </td>
                </tr>
              ) : (
                filteredVerified.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600">
                      {v.incidentDate}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{v.studentName}</td>
                    <td className="py-3 px-4">{v.className}</td>
                    <td className="py-3 px-4 text-xs text-slate-700 max-w-sm">
                      {v.violationTitle}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">
                      {v.points}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{v.verifiedBy || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
