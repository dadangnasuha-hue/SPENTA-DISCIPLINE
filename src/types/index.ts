export enum UserRole {
  ADMINISTRATOR = 'Administrator',
  KEPALA_SEKOLAH = 'Kepala Sekolah',
  WAKASEK_KESISWAAN = 'Wakasek Kesiswaan',
  GURU_BK = 'Guru BK',
  WALI_KELAS = 'Wali Kelas',
  GURU_PELAPOR = 'Guru Pelapor',
}

export enum NavMenuId {
  DASHBOARD = 'dashboard',
  DATA_SISWA = 'data-siswa',
  DATA_KELAS = 'data-kelas',
  DATA_GURU = 'data-guru',
  MASTER_TATA_TERTIB = 'master-tata-tertib',
  INPUT_PELANGGARAN = 'input-pelanggaran',
  VERIFIKASI_PELANGGARAN = 'verifikasi-pelanggaran',
  REKAPITULASI_POIN = 'rekapitulasi-poin',
  PEMBINAAN_SISWA = 'pembinaan-siswa',
  KONSELING_BK = 'konseling-bk',
  SURAT_PEMANGGILAN = 'surat-pemanggilan',
  LAPORAN = 'laporan',
  GOOGLE_DRIVE = 'google-drive',
  MANAJEMEN_PENGGUNA = 'manajemen-pengguna',
  PENGATURAN = 'pengaturan',
}

export type StudentStatus = 'Aktif' | 'Dalam Pembinaan' | 'Cuti/Pindah' | 'Lulus';

export type ViolationCategory =
  | 'Kehadiran & Ketepatan Waktu'
  | 'Kerapian & Atribut'
  | 'Sikap & Etika'
  | 'Ketertiban & Lingkungan'
  | 'Pelanggaran Berat';

export type ViolationStatus = 'Menunggu Verifikasi' | 'Terverifikasi' | 'Ditolak';

export type CoachingStatus = 'Berjalan' | 'Selesai' | 'Perlu Eskalasi';

export type CounselingCategory = 'Pribadi' | 'Sosial' | 'Belajar' | 'Kedisiplinan';

export type SummonsStatus = 'Draft' | 'Terkirim' | 'Dihadiri' | 'Dijadwalkan Ulang';

export interface UserAccount {
  id: string;
  username: string;
  password?: string; // Only for Phase 1 local demo authentication
  fullName: string;
  nip: string;
  role: UserRole;
  assignedClass?: string; // e.g., for Wali Kelas
  email: string;
  active: boolean;
  lastLogin?: string;
}

export interface Student {
  id: string;
  nis: string;
  nisn: string;
  fullName: string;
  gender: 'L' | 'P';
  className: string;
  parentName: string;
  parentWhatsapp: string;
  status: StudentStatus;
}

export interface SchoolClass {
  id: string;
  name: string;
  grade: 'VII' | 'VIII' | 'IX';
  homeroomTeacher: string;
  room: string;
  capacity: number;
}

export interface Teacher {
  id: string;
  nip: string;
  fullName: string;
  subjectOrPosition: string;
  homeroomClass?: string;
  systemRole: UserRole;
  phone: string;
  active: boolean;
}

export interface ViolationRule {
  id: string;
  code: string;
  title: string;
  category: ViolationCategory;
  points: number;
  recommendedAction: string;
  active: boolean;
}

export interface ViolationReport {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  incidentDate: string; // YYYY-MM-DD
  ruleId: string;
  violationTitle: string;
  category: ViolationCategory;
  points: number;
  chronology: string;
  reporterName: string;
  reporterId: string;
  attachmentName?: string;
  attachmentDataUrl?: string;
  status: ViolationStatus;
  verifiedBy?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  createdAt: string;
}

export interface PositiveRecord {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  date: string;
  title: string;
  category: 'Akademik' | 'Non-Akademik' | 'Perilaku Teladan' | 'Sosial & Kepedulian';
  positivePoints: number;
  recordedBy: string;
  notes: string;
}

export interface CoachingRecord {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  startDate: string;
  programType: 'Pembinaan Wali Kelas' | 'Pembinaan Kesiswaan' | 'Pembinaan Kedisiplinan Terpadu';
  mentorName: string;
  targetDate: string;
  notes: string;
  status: CoachingStatus;
}

export interface CounselingRecord {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  sessionDate: string;
  category: CounselingCategory;
  counselorName: string;
  summary: string;
  confidentialNotes: string;
  followUpPlan: string;
  status: 'Terjadwal' | 'Berlangsung' | 'Selesai';
}

export interface SummonsLetter {
  id: string;
  letterNumber: string;
  studentId: string;
  studentName: string;
  className: string;
  parentName: string;
  parentWhatsapp: string;
  reason: string;
  totalViolationPointsAtIssue: number;
  meetingDate: string;
  meetingTime: string;
  location: string;
  issuedBy: string;
  issuedDate: string;
  status: SummonsStatus;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  module: string;
  details: string;
}

export interface SchoolSettings {
  schoolName: string;
  shortName: string;
  address: string;
  city: string;
  academicYear: string;
  semester: 'Ganjil' | 'Genap';
  principalName: string;
  principalNip: string;
  vicePrincipalStudentAffairs: string;
  thresholdWaliKelas: number;
  thresholdPemanggilan: number;
  thresholdKonferensiKasus: number;
}

export interface AppDatabaseState {
  users: UserAccount[];
  students: Student[];
  classes: SchoolClass[];
  teachers: Teacher[];
  rules: ViolationRule[];
  violations: ViolationReport[];
  positiveRecords: PositiveRecord[];
  coachings: CoachingRecord[];
  counselings: CounselingRecord[];
  summons: SummonsLetter[];
  auditLogs: AuditLogEntry[];
  settings: SchoolSettings;
}
