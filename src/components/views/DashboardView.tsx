import React, { useMemo, useState } from 'react';
import {
  Users,
  School,
  AlertCircle,
  HeartHandshake,
  Mail,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import {
  AppDatabaseState,
  NavMenuId,
  UserAccount,
  ViolationCategory,
} from '../../types';
import { canAccessMenu, getRoleCapabilities } from '../../utils/rbac';
import { StatusText } from '../StatusText';

interface DashboardViewProps {
  db: AppDatabaseState;
  currentUser: UserAccount;
  onNavigate: (menu: NavMenuId) => void;
}

const ALL_CATEGORIES: ViolationCategory[] = [
  'Kehadiran & Ketepatan Waktu',
  'Kerapian & Atribut',
  'Sikap & Etika',
  'Ketertiban & Lingkungan',
  'Pelanggaran Berat',
];

const CATEGORY_COLORS: Record<ViolationCategory, string> = {
  'Kehadiran & Ketepatan Waktu': '#0B2545',
  'Kerapian & Atribut': '#0284C7',
  'Sikap & Etika': '#38BDF8',
  'Ketertiban & Lingkungan': '#64748B',
  'Pelanggaran Berat': '#DC2626',
};

const MONTHS = [
  { key: '2026-07', label: 'Jul' },
  { key: '2026-08', label: 'Agu' },
  { key: '2026-09', label: 'Sep' },
  { key: '2026-10', label: 'Okt' },
  { key: '2026-11', label: 'Nov' },
  { key: '2026-12', label: 'Des' },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  db,
  currentUser,
  onNavigate,
}) => {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const capabilities = getRoleCapabilities(currentUser.role);

  const scopedStudents = useMemo(() => {
    if (capabilities.scopeToAssignedClassOnly && currentUser.assignedClass) {
      return db.students.filter((s) => s.className === currentUser.assignedClass);
    }
    return db.students;
  }, [db.students, capabilities.scopeToAssignedClassOnly, currentUser.assignedClass]);

  const scopedViolations = useMemo(() => {
    if (capabilities.scopeToAssignedClassOnly && currentUser.assignedClass) {
      return db.violations.filter((v) => v.className === currentUser.assignedClass);
    }
    return db.violations;
  }, [db.violations, capabilities.scopeToAssignedClassOnly, currentUser.assignedClass]);

  const verifiedViolations = useMemo(
    () => scopedViolations.filter((v) => v.status === 'Terverifikasi'),
    [scopedViolations]
  );

  const pendingViolationsCount = useMemo(
    () => scopedViolations.filter((v) => v.status === 'Menunggu Verifikasi').length,
    [scopedViolations]
  );

  const currentMonthVerified = useMemo(
    () => verifiedViolations.filter((v) => v.incidentDate.startsWith('2026-12')).length,
    [verifiedViolations]
  );

  const coachingStudentsCount = useMemo(() => {
    const activeCoachingStudentIds = new Set(
      db.coachings
        .filter((c) => c.status !== 'Selesai')
        .filter((c) =>
          capabilities.scopeToAssignedClassOnly && currentUser.assignedClass
            ? c.className === currentUser.assignedClass
            : true
        )
        .map((c) => c.studentId)
    );
    scopedStudents
      .filter((s) => s.status === 'Dalam Pembinaan')
      .forEach((s) => activeCoachingStudentIds.add(s.id));
    return activeCoachingStudentIds.size;
  }, [db.coachings, scopedStudents, capabilities.scopeToAssignedClassOnly, currentUser.assignedClass]);

  const summonsCount = useMemo(() => {
    if (capabilities.scopeToAssignedClassOnly && currentUser.assignedClass) {
      return db.summons.filter((s) => s.className === currentUser.assignedClass).length;
    }
    return db.summons.length;
  }, [db.summons, capabilities.scopeToAssignedClassOnly, currentUser.assignedClass]);

  // Category distribution
  const categoryStats = useMemo(() => {
    const total = verifiedViolations.length || 1;
    return ALL_CATEGORIES.map((category) => {
      const count = verifiedViolations.filter((v) => v.category === category).length;
      const pct = Math.round((count / total) * 100);
      return { category, count, pct, color: CATEGORY_COLORS[category] };
    });
  }, [verifiedViolations]);

  // Monthly distribution
  const monthlyStats = useMemo(() => {
    return MONTHS.map((m) => {
      const verified = verifiedViolations.filter((v) =>
        v.incidentDate.startsWith(m.key)
      ).length;
      const pending = scopedViolations.filter(
        (v) => v.incidentDate.startsWith(m.key) && v.status === 'Menunggu Verifikasi'
      ).length;
      return { ...m, verified, pending, total: verified + pending };
    });
  }, [verifiedViolations, scopedViolations]);

  const maxMonthlyValue = Math.max(4, ...monthlyStats.map((m) => m.total));

  // Recent activities
  const recentViolations = useMemo(() => {
    return [...scopedViolations]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6);
  }, [scopedViolations]);

  const summaryCards = [
    {
      label: capabilities.scopeToAssignedClassOnly && currentUser.assignedClass
        ? `Siswa Kelas ${currentUser.assignedClass}`
        : 'Total Siswa',
      value: scopedStudents.length,
      sub: 'Peserta didik terdaftar (data contoh)',
      icon: Users,
      targetMenu: NavMenuId.DATA_SISWA,
    },
    {
      label: 'Total Kelas',
      value: db.classes.length,
      sub: 'Rombongan belajar VII – IX',
      icon: School,
      targetMenu: NavMenuId.DATA_KELAS,
    },
    {
      label: 'Pelanggaran Bulan Ini',
      value: currentMonthVerified,
      sub: `${pendingViolationsCount} menunggu verifikasi`,
      icon: AlertCircle,
      targetMenu: NavMenuId.VERIFIKASI_PELANGGARAN,
    },
    {
      label: 'Siswa Dalam Pembinaan',
      value: coachingStudentsCount,
      sub: 'Pendampingan aktif wali kelas & BK',
      icon: HeartHandshake,
      targetMenu: NavMenuId.PEMBINAAN_SISWA,
    },
    {
      label: 'Surat Pemanggilan',
      value: summonsCount,
      sub: 'Diterbitkan ke orang tua/wali',
      icon: Mail,
      targetMenu: NavMenuId.SURAT_PEMANGGILAN,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting Hero Banner with SMPN 3 School Photo */}
      <div className="relative overflow-hidden rounded-2xl bg-[#0B2545] text-white p-6 sm:p-7 lg:p-8 shadow-md shadow-[#0B2545]/10">
        <img
          src="/assets/aistudio/WhatsApp_Image_2026-12-15_at_12.00.48_dcba1590.jpeg"
          alt="Halaman SMP Negeri 3 Kota Cirebon"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-[58%_42%] brightness-[0.88] contrast-[1.06] saturate-[1.02] pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-r from-[#0B2545]/94 via-[#0B2545]/76 to-[#0B2545]/35"
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-sky-300 tracking-wide">
              {db.settings.schoolName} · Tahun Ajaran {db.settings.academicYear}
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-1.5 drop-shadow-sm">
              Ringkasan Kedisiplinan &amp; Pembinaan
            </h2>
            <p className="text-sm text-slate-100/95 mt-1">
              Selamat datang, {currentUser.fullName} ({currentUser.role}
              {currentUser.assignedClass ? ` ${currentUser.assignedClass}` : ''}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {canAccessMenu(currentUser.role, NavMenuId.INPUT_PELANGGARAN) && (
              <button
                type="button"
                onClick={() => onNavigate(NavMenuId.INPUT_PELANGGARAN)}
                className="px-4 py-2 rounded-lg bg-white hover:bg-sky-50 text-[#0B2545] text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] shadow-sm"
              >
                Catat Pelanggaran
              </button>
            )}
            {pendingViolationsCount > 0 &&
              capabilities.canVerifyViolation &&
              canAccessMenu(currentUser.role, NavMenuId.VERIFIKASI_PELANGGARAN) && (
                <button
                  type="button"
                  onClick={() => onNavigate(NavMenuId.VERIFIKASI_PELANGGARAN)}
                  className="px-4 py-2 rounded-lg border border-white/30 bg-[#0B2545]/75 hover:bg-[#0B2545]/95 backdrop-blur-sm text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                >
                  Tinjau Verifikasi ({pendingViolationsCount})
                </button>
              )}
          </div>
        </div>
      </div>

      {/* 5 Information Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const accessible = canAccessMenu(currentUser.role, card.targetMenu);
          return (
            <div
              key={card.label}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500 leading-snug">
                  {card.label}
                </p>
                <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-[#0B2545] shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-4">
                <p className="font-mono tabular-nums text-3xl font-bold text-slate-900">
                  {card.value}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <p className="text-xs text-slate-500 truncate">{card.sub}</p>
                  {accessible && (
                    <button
                      type="button"
                      onClick={() => onNavigate(card.targetMenu)}
                      aria-label={`Buka ${card.label}`}
                      className="text-sky-700 hover:text-sky-900 p-1 rounded cursor-pointer shrink-0"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chart 1: Pelanggaran Berdasarkan Kategori */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Pelanggaran Berdasarkan Kategori
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Hanya menghitung laporan berstatus Terverifikasi ({verifiedViolations.length} kasus)
                </p>
              </div>
            </div>

            {/* Stacked proportion bar */}
            <div className="mt-6 h-3.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
              {categoryStats.map((item) =>
                item.count > 0 ? (
                  <div
                    key={item.category}
                    style={{
                      width: `${(item.count / (verifiedViolations.length || 1)) * 100}%`,
                      backgroundColor: item.color,
                    }}
                    title={`${item.category}: ${item.count} kasus (${item.pct}%)`}
                  />
                ) : null
              )}
            </div>

            {/* Category Breakdown List */}
            <div className="mt-6 space-y-3.5">
              {categoryStats.map((item) => (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 text-slate-700 font-medium min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.category}</span>
                    </span>
                    <span className="font-mono tabular-nums text-slate-900 font-semibold shrink-0">
                      {item.count} ({item.pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${item.pct}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
            Catatan: Laporan yang belum diverifikasi atau ditolak tidak memengaruhi grafik poin resmi.
          </p>
        </section>

        {/* Chart 2: Pelanggaran Per Bulan */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Tren Pelanggaran Per Bulan
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Periode Juli – Desember 2026 (Terverifikasi vs Menunggu Verifikasi)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0B2545]" aria-hidden="true" />
                Terverifikasi
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-400" aria-hidden="true" />
                Menunggu
              </span>
            </div>
          </div>

          {/* Interactive Column Chart */}
          <div className="mt-6 h-56 flex items-end justify-between gap-3 sm:gap-5 pt-6 border-b border-slate-200 px-2">
            {monthlyStats.map((m) => {
              const verifiedHeight = Math.round((m.verified / maxMonthlyValue) * 168);
              const pendingHeight = Math.round((m.pending / maxMonthlyValue) * 168);
              const isHovered = hoveredMonth === m.key;

              return (
                <div
                  key={m.key}
                  onMouseEnter={() => setHoveredMonth(m.key)}
                  onMouseLeave={() => setHoveredMonth(null)}
                  className="flex-1 flex flex-col items-center justify-end h-full group relative"
                >
                  {isHovered && (
                    <div className="absolute -top-2 bg-[#0B2545] text-white text-[11px] font-mono tabular-nums px-2.5 py-1 rounded shadow-md whitespace-nowrap z-10">
                      {m.label}: {m.verified} sah · {m.pending} pending
                    </div>
                  )}
                  <span className="text-xs font-mono tabular-nums font-semibold text-slate-700 mb-1.5">
                    {m.total}
                  </span>
                  <div className="w-full max-w-[44px] flex flex-col justify-end rounded-t-md overflow-hidden bg-slate-50">
                    {m.pending > 0 && (
                      <div
                        style={{ height: `${Math.max(pendingHeight, 6)}px` }}
                        className="w-full bg-sky-400 transition-all duration-200"
                      />
                    )}
                    {m.verified > 0 && (
                      <div
                        style={{ height: `${Math.max(verifiedHeight, 8)}px` }}
                        className="w-full bg-[#0B2545] group-hover:bg-sky-700 transition-colors duration-200"
                      />
                    )}
                    {m.total === 0 && <div className="h-[2px] w-full bg-slate-200" />}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-3 sm:gap-5 px-2 pt-2.5">
            {monthlyStats.map((m) => (
              <div key={m.key} className="flex-1 text-center text-xs font-medium text-slate-600">
                {m.label}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Bottom Row: Aktivitas Terbaru & Log Sistem Ringkas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Aktivitas Pelaporan Terbaru
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Pembaruan laporan tata tertib dan status verifikasi terkini
              </p>
            </div>
            {canAccessMenu(currentUser.role, NavMenuId.VERIFIKASI_PELANGGARAN) && (
              <button
                type="button"
                onClick={() => onNavigate(NavMenuId.VERIFIKASI_PELANGGARAN)}
                className="text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap cursor-pointer"
              >
                Lihat Semua
              </button>
            )}
          </div>

          {recentViolations.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Belum ada aktivitas pelanggaran pada cakupan ini.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentViolations.map((vio) => (
                <div
                  key={vio.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {vio.studentName}
                      </p>
                      <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                      <span className="text-xs font-medium text-slate-600">
                        Kelas {vio.className}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 truncate">
                      {vio.violationTitle}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
                      {vio.incidentDate} · Pelapor: {vio.reporterName} ·{' '}
                      {vio.status === 'Terverifikasi'
                        ? `+${vio.points} poin sah`
                        : vio.status === 'Ditolak'
                          ? '0 poin (ditolak)'
                          : `Estimasi ${vio.points} poin (belum aktif)`}
                    </p>
                  </div>
                  <div className="shrink-0">
                    <StatusText status={vio.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Jejak Aktivitas Pengguna
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Audit log pencatatan tindakan sistem
              </p>
            </div>
            {capabilities.canViewAuditLogs && (
              <button
                type="button"
                onClick={() => onNavigate(NavMenuId.PENGATURAN)}
                className="text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap cursor-pointer"
              >
                Buka Audit Log
              </button>
            )}
          </div>

          {capabilities.canViewAuditLogs ? (
            db.auditLogs.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
                Belum ada jejak aktivitas yang tercatat.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {db.auditLogs.slice(0, 6).map((log) => (
                  <div key={log.id} className="py-3 flex items-start gap-3">
                    <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {log.action}
                        </p>
                        <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                          {log.timestamp.slice(5)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                        {log.details}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {log.actorName} · {log.actorRole}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
              Audit log aktivitas sistem hanya dapat diakses oleh Administrator, Kepala Sekolah, dan Wakasek Kesiswaan.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
