import { NavMenuId, UserRole } from '../types';

export interface RoleCapabilities {
  label: string;
  description: string;
  allowedMenus: NavMenuId[];
  canManageStudents: boolean;
  canManageClassesAndTeachers: boolean;
  canEditRules: boolean;
  canInputViolation: boolean;
  canVerifyViolation: boolean;
  canRecordPositive: boolean;
  canManageCoaching: boolean;
  canAccessConfidentialCounseling: boolean;
  canManageSummons: boolean;
  canExportReports: boolean;
  canManageUsers: boolean;
  canEditSettings: boolean;
  canViewAuditLogs: boolean;
  scopeToAssignedClassOnly?: boolean;
}

export const ROLE_MATRIX: Record<UserRole, RoleCapabilities> = {
  [UserRole.ADMINISTRATOR]: {
    label: 'Administrator',
    description: 'Hak akses utama penuh untuk seluruh modul, verifikasi pelanggaran, data induk, pembinaan, konseling BK, surat pemanggilan, laporan, arsip Drive, manajemen pengguna, pengaturan, dan log audit.',
    allowedMenus: Object.values(NavMenuId),
    canManageStudents: true,
    canManageClassesAndTeachers: true,
    canEditRules: true,
    canInputViolation: true,
    canVerifyViolation: true,
    canRecordPositive: true,
    canManageCoaching: true,
    canAccessConfidentialCounseling: true,
    canManageSummons: true,
    canExportReports: true,
    canManageUsers: true,
    canEditSettings: true,
    canViewAuditLogs: true,
  },
  [UserRole.KEPALA_SEKOLAH]: {
    label: 'Kepala Sekolah',
    description: 'Hak akses utama penuh untuk seluruh modul, verifikasi pelanggaran, data induk, pembinaan, konseling BK, surat pemanggilan, laporan, arsip Drive, manajemen pengguna, pengaturan, dan log audit.',
    allowedMenus: Object.values(NavMenuId),
    canManageStudents: true,
    canManageClassesAndTeachers: true,
    canEditRules: true,
    canInputViolation: true,
    canVerifyViolation: true,
    canRecordPositive: true,
    canManageCoaching: true,
    canAccessConfidentialCounseling: true,
    canManageSummons: true,
    canExportReports: true,
    canManageUsers: true,
    canEditSettings: true,
    canViewAuditLogs: true,
  },
  [UserRole.WAKASEK_KESISWAAN]: {
    label: 'Wakasek Kesiswaan',
    description: 'Hak akses utama penuh untuk seluruh modul, verifikasi pelanggaran, data induk, pembinaan, konseling BK, surat pemanggilan, laporan, arsip Drive, manajemen pengguna, pengaturan, dan log audit.',
    allowedMenus: Object.values(NavMenuId),
    canManageStudents: true,
    canManageClassesAndTeachers: true,
    canEditRules: true,
    canInputViolation: true,
    canVerifyViolation: true,
    canRecordPositive: true,
    canManageCoaching: true,
    canAccessConfidentialCounseling: true,
    canManageSummons: true,
    canExportReports: true,
    canManageUsers: true,
    canEditSettings: true,
    canViewAuditLogs: true,
  },
  [UserRole.GURU_BK]: {
    label: 'Guru BK',
    description: 'Akses dashboard, input pelanggaran, verifikasi pelanggaran, rekapitulasi poin, pembinaan siswa, konseling BK, dan surat pemanggilan orang tua.',
    allowedMenus: [
      NavMenuId.DASHBOARD,
      NavMenuId.INPUT_PELANGGARAN,
      NavMenuId.VERIFIKASI_PELANGGARAN,
      NavMenuId.REKAPITULASI_POIN,
      NavMenuId.PEMBINAAN_SISWA,
      NavMenuId.KONSELING_BK,
      NavMenuId.SURAT_PEMANGGILAN,
    ],
    canManageStudents: false,
    canManageClassesAndTeachers: false,
    canEditRules: false,
    canInputViolation: true,
    canVerifyViolation: true,
    canRecordPositive: true,
    canManageCoaching: true,
    canAccessConfidentialCounseling: true,
    canManageSummons: true,
    canExportReports: false,
    canManageUsers: false,
    canEditSettings: false,
    canViewAuditLogs: false,
  },
  [UserRole.WALI_KELAS]: {
    label: 'Wali Kelas',
    description: 'Akses dashboard (sesuai hak akses), Input Pelanggaran, dan Rekapitulasi Poin siswa.',
    allowedMenus: [
      NavMenuId.DASHBOARD,
      NavMenuId.INPUT_PELANGGARAN,
      NavMenuId.REKAPITULASI_POIN,
    ],
    canManageStudents: false,
    canManageClassesAndTeachers: false,
    canEditRules: false,
    canInputViolation: true,
    canVerifyViolation: false,
    canRecordPositive: false,
    canManageCoaching: false,
    canAccessConfidentialCounseling: false,
    canManageSummons: false,
    canExportReports: false,
    canManageUsers: false,
    canEditSettings: false,
    canViewAuditLogs: false,
  },
  [UserRole.GURU_PELAPOR]: {
    label: 'Guru Pelapor',
    description: 'Akses dashboard (sesuai hak akses), Input Pelanggaran, dan Rekapitulasi Poin siswa.',
    allowedMenus: [
      NavMenuId.DASHBOARD,
      NavMenuId.INPUT_PELANGGARAN,
      NavMenuId.REKAPITULASI_POIN,
    ],
    canManageStudents: false,
    canManageClassesAndTeachers: false,
    canEditRules: false,
    canInputViolation: true,
    canVerifyViolation: false,
    canRecordPositive: false,
    canManageCoaching: false,
    canAccessConfidentialCounseling: false,
    canManageSummons: false,
    canExportReports: false,
    canManageUsers: false,
    canEditSettings: false,
    canViewAuditLogs: false,
  },
};

export function getRoleCapabilities(role: UserRole): RoleCapabilities {
  return ROLE_MATRIX[role];
}

export function canAccessMenu(role: UserRole, menuId: NavMenuId): boolean {
  return ROLE_MATRIX[role].allowedMenus.includes(menuId);
}

export function getDefaultMenu(role: UserRole): NavMenuId {
  const allowed = ROLE_MATRIX[role].allowedMenus;
  if (allowed.includes(NavMenuId.DASHBOARD)) {
    return NavMenuId.DASHBOARD;
  }
  return allowed[0] ?? NavMenuId.INPUT_PELANGGARAN;
}

export function hasPrimaryAccess(role: UserRole): boolean {
  return (
    role === UserRole.ADMINISTRATOR ||
    role === UserRole.KEPALA_SEKOLAH ||
    role === UserRole.WAKASEK_KESISWAAN
  );
}

export function isAdminRole(role: UserRole): boolean {
  return hasPrimaryAccess(role);
}
