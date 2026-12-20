import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AppDatabaseState,
  CoachingRecord,
  CoachingStatus,
  CounselingRecord,
  NavMenuId,
  PositiveRecord,
  SchoolClass,
  SchoolSettings,
  Student,
  SummonsLetter,
  SummonsStatus,
  Teacher,
  UserAccount,
  UserRole,
  ViolationReport,
  ViolationRule,
} from './types';
import { DataRepository, STORAGE_KEY } from './services/dataRepository';
import {
  clearAccessToken,
  googleSignIn,
  googleSignOut,
  initGoogleAuth,
} from './services/googleAuth';
import {
  canAccessMenu,
  getDefaultMenu,
  getRoleCapabilities,
  isAdminRole,
} from './utils/rbac';
import { LoginPage } from './components/LoginPage';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ToastContainer, ToastMessage } from './components/Toast';
import { DashboardView } from './components/views/DashboardView';
import { StudentsView } from './components/views/StudentsView';
import { ClassesView, TeachersView } from './components/views/ClassesAndTeachersView';
import { RulesView } from './components/views/RulesView';
import { ViolationInputView } from './components/views/ViolationInputView';
import { PublicViolationFormView } from './components/views/PublicViolationFormView';
import { ViolationVerifyView } from './components/views/ViolationVerifyView';
import { PointsRecapView } from './components/views/PointsRecapView';
import { CoachingView } from './components/views/CoachingView';
import { CounselingView } from './components/views/CounselingView';
import { SummonsView } from './components/views/SummonsView';
import { ReportsView } from './components/views/ReportsView';
import { GoogleDriveView } from './components/views/GoogleDriveView';
import { UsersView } from './components/views/UsersView';
import { SettingsView } from './components/views/SettingsView';

function nowTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function isPublicReportLocation(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('mode') === 'lapor' || params.get('lapor') === '1') {
    return true;
  }
  const hash = window.location.hash.toLowerCase();
  return hash === '#/lapor' || hash === '#lapor';
}

export default function App() {
  const [db, setDb] = useState<AppDatabaseState>(() => DataRepository.loadState());
  const [publicMode, setPublicMode] = useState<boolean>(() => isPublicReportLocation());
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [activeMenu, setActiveMenu] = useState<NavMenuId>(NavMenuId.DASHBOARD);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    DataRepository.saveState(db);
  }, [db]);

  // Real-time sync across tabs on the same browser (e.g. public QR tab -> Admin tab)
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        setDb(DataRepository.loadState());
      }
    };
    const handleLocationChange = () => {
      setPublicMode(isPublicReportLocation());
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (signedInUser, token) => {
        setGoogleUser(signedInUser);
        setGoogleAccessToken(token);
      },
      () => {
        setGoogleUser(null);
        setGoogleAccessToken(null);
      }
    );
    return unsubscribe;
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const mutateWithAudit = useCallback(
    (
      updater: (prev: AppDatabaseState) => AppDatabaseState,
      auditAction: string,
      auditModule: string,
      auditDetails: string,
      actorOverride?: UserAccount
    ) => {
      setDb((prev) => {
        const next = updater(prev);
        const actor = actorOverride ?? currentUser;
        if (!actor) return next;
        const entry = DataRepository.createAuditEntry(
          actor.fullName,
          actor.role,
          auditAction,
          auditModule,
          auditDetails
        );
        return {
          ...next,
          auditLogs: [entry, ...next.auditLogs],
        };
      });
    },
    [currentUser]
  );

  const handleLogin = (user: UserAccount) => {
    const loginTime = nowTimestamp();
    const updatedUser = { ...user, lastLogin: loginTime };
    setCurrentUser(updatedUser);
    setActiveMenu(getDefaultMenu(updatedUser.role));

    mutateWithAudit(
      (prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === user.id ? { ...u, lastLogin: loginTime } : u
        ),
      }),
      'Login Sistem (Demo)',
      'Autentikasi',
      `Pengguna ${user.username} masuk sebagai ${user.role}.`,
      updatedUser
    );

    notify(
      'success',
      `Selamat datang, ${user.fullName}`,
      `Masuk sebagai ${user.role}.`
    );
  };

  const handleConnectGoogleDrive = async (signInToAppIfLoggedOut = false) => {
    setIsGoogleSigningIn(true);
    try {
      const { user, accessToken } = await googleSignIn();
      setGoogleUser(user);
      setGoogleAccessToken(accessToken);

      if (signInToAppIfLoggedOut && !currentUser) {
        const matched = db.users.find(
          (u) => u.email.toLowerCase() === (user.email || '').toLowerCase()
        );
        if (matched && !matched.active) {
          await googleSignOut();
          setGoogleUser(null);
          setGoogleAccessToken(null);
          notify(
            'error',
            'Akun dinonaktifkan',
            'Akun pengguna ini sedang dinonaktifkan oleh Administrator.'
          );
          return;
        }
        const loginTime = nowTimestamp();
        const sessionUser: UserAccount = matched
          ? { ...matched, lastLogin: loginTime }
          : {
              id: `google-${user.uid}`,
              username: user.email || 'google.user',
              fullName: user.displayName || user.email || 'Pengguna Google',
              nip: '-',
              role: UserRole.GURU_PELAPOR,
              email: user.email || '',
              active: true,
              lastLogin: loginTime,
            };
        setCurrentUser(sessionUser);
        setActiveMenu(
          canAccessMenu(sessionUser.role, NavMenuId.GOOGLE_DRIVE)
            ? NavMenuId.GOOGLE_DRIVE
            : getDefaultMenu(sessionUser.role)
        );
        mutateWithAudit(
          (prev) => prev,
          'Login Google & Google Drive',
          'Autentikasi',
          `Pengguna ${sessionUser.email} masuk sebagai ${sessionUser.role}.`,
          sessionUser
        );
      } else {
        mutateWithAudit(
          (prev) => prev,
          'Hubungkan Google Drive',
          'Arsip Google Drive',
          `Menghubungkan akun Google Drive (${user.email || user.displayName || 'Google'}).`
        );
      }

      notify(
        'success',
        'Google Drive terhubung',
        `Terhubung sebagai ${user.email || user.displayName || 'Akun Google'}.`
      );
    } catch (err) {
      notify(
        'error',
        'Gagal menghubungkan Google',
        err instanceof Error
          ? err.message
          : 'Login Google dibatalkan atau pop-up diblokir peramban.'
      );
    } finally {
      setIsGoogleSigningIn(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    await googleSignOut();
    setGoogleUser(null);
    setGoogleAccessToken(null);
    notify('info', 'Koneksi Google Drive diputuskan', 'Token akses dibersihkan dari memori.');
  };

  const handleTokenExpired = useCallback(() => {
    clearAccessToken();
    setGoogleAccessToken(null);
  }, []);

  const handleLogout = () => {
    if (currentUser) {
      mutateWithAudit(
        (prev) => prev,
        'Logout Sistem',
        'Autentikasi',
        `Pengguna ${currentUser.username} keluar dari sistem.`
      );
    }
    if (googleAccessToken || googleUser) {
      void googleSignOut();
      setGoogleUser(null);
      setGoogleAccessToken(null);
    }
    setCurrentUser(null);
    setMobileMenuOpen(false);
  };

  const openPublicForm = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('mode', 'lapor');
    window.history.pushState({}, '', url.toString());
    setPublicMode(true);
  };

  const closePublicForm = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('mode');
    url.searchParams.delete('lapor');
    if (url.hash === '#/lapor' || url.hash === '#lapor') {
      url.hash = '';
    }
    window.history.pushState({}, '', url.toString());
    setPublicMode(false);
  };

  const handleSubmitPublicViolation = (
    payload: Omit<ViolationReport, 'id' | 'status' | 'createdAt'>
  ): ViolationReport => {
    const newReport: ViolationReport = {
      id: `vio-${Date.now()}`,
      ...payload,
      status: 'Menunggu Verifikasi',
      createdAt: nowTimestamp(),
    };
    const auditEntry = DataRepository.createAuditEntry(
      newReport.reporterName,
      UserRole.GURU_PELAPOR,
      'Input Laporan Publik (QR/Link)',
      'Input Pelanggaran',
      `Laporan publik ${newReport.violationTitle} untuk ${newReport.studentName} (status Menunggu Verifikasi, poin belum aktif).`
    );
    setDb((prev) => ({
      ...prev,
      violations: [newReport, ...prev.violations],
      auditLogs: [auditEntry, ...prev.auditLogs],
    }));
    return newReport;
  };

  if (publicMode) {
    return (
      <>
        <PublicViolationFormView
          students={db.students}
          classes={db.classes}
          rules={db.rules}
          settings={db.settings}
          onSubmitPublicViolation={handleSubmitPublicViolation}
          onBackToApp={closePublicForm}
          onNotify={notify}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (!currentUser) {
    return (
      <>
        <LoginPage
          users={db.users}
          settings={db.settings}
          onLogin={handleLogin}
          onGoogleLogin={() => handleConnectGoogleDrive(true)}
          onOpenPublicForm={openPublicForm}
          onNotify={notify}
          isGoogleSigningIn={isGoogleSigningIn}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const capabilities = getRoleCapabilities(currentUser.role);
  const effectiveMenu = canAccessMenu(currentUser.role, activeMenu)
    ? activeMenu
    : getDefaultMenu(currentUser.role);

  const pendingVerifyCount = db.violations.filter(
    (v) => v.status === 'Menunggu Verifikasi'
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        currentUser={currentUser}
        activeMenu={effectiveMenu}
        pendingVerifyCount={pendingVerifyCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectMenu={setActiveMenu}
      />

      <div className="flex-1 flex flex-col min-w-0 relative">
        {/* Subtle Ambient Campus Background */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none z-0 overflow-hidden"
        >
          <img
            src="/assets/aistudio/WhatsApp_Image_2026-12-15_at_12.00.48_dcba1590.jpeg"
            alt=""
            className="w-full h-full object-cover object-center opacity-[0.075] brightness-105 saturate-[0.8] scale-[1.02] select-none"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-slate-50/88 via-white/84 to-sky-50/88" />
        </div>

        <div className="relative z-10 flex-1 flex flex-col min-w-0">
          <TopBar
            currentUser={currentUser}
            activeMenu={effectiveMenu}
            settings={db.settings}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onLogout={handleLogout}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {effectiveMenu === NavMenuId.DASHBOARD && (
            <DashboardView
              db={db}
              currentUser={currentUser}
              onNavigate={setActiveMenu}
            />
          )}

          {effectiveMenu === NavMenuId.DATA_SISWA && (
            <StudentsView
              students={db.students}
              classes={db.classes}
              currentUser={currentUser}
              onAddStudent={(studentData) => {
                const newStudent: Student = {
                  id: `std-${Date.now()}`,
                  ...studentData,
                };
                mutateWithAudit(
                  (prev) => ({ ...prev, students: [newStudent, ...prev.students] }),
                  'Tambah Siswa',
                  'Data Siswa',
                  `Menambahkan siswa ${newStudent.fullName} (NIS ${newStudent.nis}, Kelas ${newStudent.className}).`
                );
              }}
              onUpdateStudent={(updated) => {
                mutateWithAudit(
                  (prev) => ({
                    ...prev,
                    students: prev.students.map((s) =>
                      s.id === updated.id ? updated : s
                    ),
                  }),
                  'Edit Siswa',
                  'Data Siswa',
                  `Memperbarui data siswa ${updated.fullName} (NIS ${updated.nis}).`
                );
              }}
              onDeleteStudent={(studentId) => {
                const target = db.students.find((s) => s.id === studentId);
                mutateWithAudit(
                  (prev) => ({
                    ...prev,
                    students: prev.students.filter((s) => s.id !== studentId),
                  }),
                  'Hapus Siswa',
                  'Data Siswa',
                  `Menghapus data siswa ${target?.fullName || studentId}.`
                );
              }}
              onImportStudents={(newStudents) => {
                mutateWithAudit(
                  (prev) => ({
                    ...prev,
                    students: [...newStudents, ...prev.students],
                  }),
                  'Impor Excel Siswa',
                  'Data Siswa',
                  `Mengimpor ${newStudents.length} data siswa baru dari berkas Excel.`
                );
              }}
              onNotify={notify}
            />
          )}

          {effectiveMenu === NavMenuId.DATA_KELAS && (
            <ClassesView
              classes={db.classes}
              students={db.students}
              violations={db.violations}
              teachers={db.teachers}
              currentUser={currentUser}
              onAddClass={(clsData) => {
                const newCls: SchoolClass = { id: `cls-${Date.now()}`, ...clsData };
                mutateWithAudit(
                  (prev) => ({ ...prev, classes: [...prev.classes, newCls] }),
                  'Tambah Kelas',
                  'Data Kelas',
                  `Menambahkan kelas ${newCls.name} dengan wali kelas ${newCls.homeroomTeacher}.`
                );
              }}
              onUpdateClass={(updated) => {
                mutateWithAudit(
                  (prev) => ({
                    ...prev,
                    classes: prev.classes.map((c) =>
                      c.id === updated.id ? updated : c
                    ),
                  }),
                  'Edit Kelas',
                  'Data Kelas',
                  `Memperbarui data kelas ${updated.name}.`
                );
              }}
              onNotify={notify}
            />
          )}

          {effectiveMenu === NavMenuId.DATA_GURU && (
            <TeachersView
              teachers={db.teachers}
              classes={db.classes}
              currentUser={currentUser}
              onAddTeacher={(teacherData) => {
                const newTeacher: Teacher = {
                  id: `tch-${Date.now()}`,
                  ...teacherData,
                };
                mutateWithAudit(
                  (prev) => ({ ...prev, teachers: [...prev.teachers, newTeacher] }),
                  'Tambah Guru',
                  'Data Guru',
                  `Menambahkan data pendidik ${newTeacher.fullName}.`
                );
              }}
              onUpdateTeacher={(updated) => {
                mutateWithAudit(
                  (prev) => ({
                    ...prev,
                    teachers: prev.teachers.map((t) =>
                      t.id === updated.id ? updated : t
                    ),
                  }),
                  'Edit Guru',
                  'Data Guru',
                  `Memperbarui data pendidik ${updated.fullName}.`
                );
              }}
              onNotify={notify}
            />
          )}

          {effectiveMenu === NavMenuId.MASTER_TATA_TERTIB && (
            <RulesView
              rules={db.rules}
              currentUser={currentUser}
              onAddRule={(ruleData) => {
                const newRule: ViolationRule = { id: `rul-${Date.now()}`, ...ruleData };
                mutateWithAudit(
                  (prev) => ({ ...prev, rules: [...prev.rules, newRule] }),
                  'Tambah Aturan Tata Tertib',
                  'Master Tata Tertib',
                  `Menambahkan aturan ${newRule.code}: ${newRule.title} (${newRule.points} poin).`
                );
              }}
              onUpdateRule={(updated) => {
                mutateWithAudit(
                  (prev) => ({
                    ...prev,
                    rules: prev.rules.map((r) => (r.id === updated.id ? updated : r)),
                  }),
                  'Ubah Master Tata Tertib',
                  'Master Tata Tertib',
                  `Memperbarui aturan ${updated.code} menjadi ${updated.points} poin.`
                );
              }}
              onNotify={notify}
            />
          )}

          {effectiveMenu === NavMenuId.INPUT_PELANGGARAN && (
            <ViolationInputView
              students={db.students}
              classes={db.classes}
              rules={db.rules}
              teachers={db.teachers}
              violations={db.violations}
              settings={db.settings}
              currentUser={currentUser}
              onOpenPublicForm={openPublicForm}
              onSubmitViolation={(payload) => {
                if (!capabilities.canInputViolation) return;
                const newReport: ViolationReport = {
                  id: `vio-${Date.now()}`,
                  ...payload,
                  reporterName: isAdminRole(currentUser.role)
                    ? payload.reporterName
                    : currentUser.fullName,
                  reporterId: currentUser.id,
                  status: 'Menunggu Verifikasi',
                  createdAt: nowTimestamp(),
                };
                mutateWithAudit(
                  (prev) => ({ ...prev, violations: [newReport, ...prev.violations] }),
                  'Input Laporan Pelanggaran',
                  'Input Pelanggaran',
                  `Melaporkan ${newReport.violationTitle} untuk ${newReport.studentName} (status Menunggu Verifikasi, poin belum aktif).`
                );
              }}
              onNotify={notify}
            />
          )}

          {effectiveMenu === NavMenuId.VERIFIKASI_PELANGGARAN && (
            <ViolationVerifyView
              violations={db.violations}
              currentUser={currentUser}
              onVerify={(violationId) => {
                if (!capabilities.canVerifyViolation) return;
                const target = db.violations.find((v) => v.id === violationId);
                const timestamp = nowTimestamp();
                mutateWithAudit(
                  (prev) => ({
                    ...prev,
                    violations: prev.violations.map((v) =>
                      v.id === violationId
                        ? {
                            ...v,
                            status: 'Terverifikasi',
                            verifiedBy: currentUser.fullName,
                            verifiedAt: timestamp,
                          }
                        : v
                    ),
                  }),
                  'Verifikasi Pelanggaran',
                  'Verifikasi Pelanggaran',
                  `Memverifikasi laporan untuk ${target?.studentName || violationId} (+${target?.points || 0} poin resmi aktif).`
                );
              }}
              onReject={(violationId, reason) => {
                if (!capabilities.canVerifyViolation) return;
                const target = db.violations.find((v) => v.id === violationId);
                const timestamp = nowTimestamp();
                mutateWithAudit(
                  (prev) => ({
                    ...prev,
                    violations: prev.violations.map((v) =>
                      v.id === violationId
                        ? {
                            ...v,
                            status: 'Ditolak',
                            verifiedBy: currentUser.fullName,
                            verifiedAt: timestamp,
                            rejectionReason: reason,
                          }
                        : v
                    ),
                  }),
                  'Tolak Laporan Pelanggaran',
                  'Verifikasi Pelanggaran',
                  `Menolak laporan untuk ${target?.studentName || violationId} (0 poin). Alasan: ${reason}`
                );
              }}
              onNotify={notify}
            />
          )}

          {effectiveMenu === NavMenuId.REKAPITULASI_POIN && (
            <PointsRecapView
              students={db.students}
              classes={db.classes}
              violations={db.violations}
              positiveRecords={db.positiveRecords}
              coachings={db.coachings}
              settings={db.settings}
              currentUser={currentUser}
              onAddPositive={(record) => {
                const newPos: PositiveRecord = {
                  id: `pos-${Date.now()}`,
                  ...record,
                };
                mutateWithAudit(
                  (prev) => ({
                    ...prev,
                    positiveRecords: [newPos, ...prev.positiveRecords],
                  }),
                  'Catat Prestasi Positif',
                  'Rekapitulasi Poin',
                  `Mencatat +${newPos.positivePoints} poin positif untuk ${newPos.studentName} (terpisah dari riwayat pelanggaran).`
                );
              }}
              onNotify={notify}
            />
          )}

          {effectiveMenu === NavMenuId.PEMBINAAN_SISWA && (
            <CoachingView
              coachings={db.coachings}
              students={db.students}
              teachers={db.teachers}
              currentUser={currentUser}
              onAddCoaching={(record) => {
                const newCoach: CoachingRecord = {
                  id: `coa-${Date.now()}`,
                  ...record,
                };
                mutateWithAudit(
                  (prev) => ({ ...prev, coachings: [newCoach, ...prev.coachings] }),
                  'Tambah Pembinaan Siswa',
                  'Pembinaan Siswa',
                  `Memulai ${newCoach.programType} untuk ${newCoach.studentName}.`
                );
              }}
              onUpdateCoachingStatus={(id, status: CoachingStatus) => {
                const target = db.coachings.find((c) => c.id === id);
                mutateWithAudit(
                  (prev) => ({
                    ...prev,
                    coachings: prev.coachings.map((c) =>
                      c.id === id ? { ...c, status } : c
                    ),
                  }),
                  'Ubah Status Pembinaan',
                  'Pembinaan Siswa',
                  `Mengubah status pembinaan ${target?.studentName || id} menjadi ${status}.`
                );
              }}
              onNotify={notify}
            />
          )}

          {effectiveMenu === NavMenuId.KONSELING_BK && (
            <CounselingView
              counselings={db.counselings}
              students={db.students}
              currentUser={currentUser}
              onAddCounseling={(record) => {
                const newRecord: CounselingRecord = {
                  id: `cns-${Date.now()}`,
                  ...record,
                };
                mutateWithAudit(
                  (prev) => ({
                    ...prev,
                    counselings: [newRecord, ...prev.counselings],
                  }),
                  'Catat Konseling BK',
                  'Konseling BK',
                  `Mencatat sesi konseling rahasia untuk ${newRecord.studentName}.`
                );
              }}
              onUpdateCounselingStatus={(id, status) => {
                const target = db.counselings.find((c) => c.id === id);
                mutateWithAudit(
                  (prev) => ({
                    ...prev,
                    counselings: prev.counselings.map((c) =>
                      c.id === id ? { ...c, status } : c
                    ),
                  }),
                  'Ubah Status Konseling BK',
                  'Konseling BK',
                  `Memperbarui status konseling ${target?.studentName || id} menjadi ${status}.`
                );
              }}
              onNotify={notify}
            />
          )}

          {effectiveMenu === NavMenuId.SURAT_PEMANGGILAN && (
            <SummonsView
              summons={db.summons}
              students={db.students}
              violations={db.violations}
              settings={db.settings}
              currentUser={currentUser}
              onAddSummons={(letter) => {
                const newLetter: SummonsLetter = {
                  id: `sum-${Date.now()}`,
                  ...letter,
                };
                mutateWithAudit(
                  (prev) => ({ ...prev, summons: [newLetter, ...prev.summons] }),
                  'Buat Surat Pemanggilan',
                  'Surat Pemanggilan',
                  `Menerbitkan surat ${newLetter.letterNumber} untuk orang tua ${newLetter.studentName}.`
                );
              }}
              onUpdateSummonsStatus={(id, status: SummonsStatus) => {
                const target = db.summons.find((s) => s.id === id);
                mutateWithAudit(
                  (prev) => ({
                    ...prev,
                    summons: prev.summons.map((s) =>
                      s.id === id ? { ...s, status } : s
                    ),
                  }),
                  'Ubah Status Surat Pemanggilan',
                  'Surat Pemanggilan',
                  `Memperbarui status surat ${target?.letterNumber || id} menjadi ${status}.`
                );
              }}
              onNotify={notify}
            />
          )}

          {effectiveMenu === NavMenuId.LAPORAN && (
            <ReportsView
              db={db}
              currentUser={currentUser}
              googleAccessToken={googleAccessToken}
              onConnectGoogle={() => handleConnectGoogleDrive(false)}
              onTokenExpired={handleTokenExpired}
              onNotify={notify}
            />
          )}

          {effectiveMenu === NavMenuId.GOOGLE_DRIVE && (
            <GoogleDriveView
              googleUser={googleUser}
              googleAccessToken={googleAccessToken}
              isSigningIn={isGoogleSigningIn}
              onGoogleSignIn={() => handleConnectGoogleDrive(false)}
              onGoogleDisconnect={handleDisconnectGoogle}
              onTokenExpired={handleTokenExpired}
              onNotify={notify}
            />
          )}

          {effectiveMenu === NavMenuId.MANAJEMEN_PENGGUNA && (
            <UsersView
              users={db.users}
              classes={db.classes}
              currentUser={currentUser}
              onAddUser={(userData) => {
                const newUser: UserAccount = {
                  id: `usr-${Date.now()}`,
                  ...userData,
                };
                mutateWithAudit(
                  (prev) => ({ ...prev, users: [...prev.users, newUser] }),
                  'Tambah Pengguna',
                  'Manajemen Pengguna',
                  `Menambahkan akun ${newUser.username} (${newUser.role}).`
                );
              }}
              onUpdateUser={(updated) => {
                mutateWithAudit(
                  (prev) => ({
                    ...prev,
                    users: prev.users.map((u) =>
                      u.id === updated.id ? updated : u
                    ),
                  }),
                  'Edit Pengguna',
                  'Manajemen Pengguna',
                  `Memperbarui akun ${updated.username} (${updated.role}).`
                );
              }}
              onNotify={notify}
            />
          )}

          {effectiveMenu === NavMenuId.PENGATURAN && (
            <SettingsView
              settings={db.settings}
              auditLogs={db.auditLogs}
              currentUser={currentUser}
              onUpdateSettings={(nextSettings: SchoolSettings) => {
                mutateWithAudit(
                  (prev) => ({ ...prev, settings: nextSettings }),
                  'Ubah Pengaturan Sekolah',
                  'Pengaturan',
                  `Memperbarui profil sekolah atau ambang batas poin tindak lanjut.`
                );
              }}
              onResetDemo={() => {
                const fresh = DataRepository.resetToDemo();
                setDb(fresh);
              }}
              onNotify={notify}
            />
          )}
          </main>

          <footer className="py-4 px-6 border-t border-slate-200/80 bg-white/70 backdrop-blur-xs text-center text-xs text-slate-600">
            <span className="font-semibold text-[#0B2545]">Copyright © {new Date().getFullYear()} SMPN 3 Kota Cirebon</span>
            <span className="mx-2 text-slate-300">·</span>
            <span>SPENTA DISCIPLINE</span>
          </footer>
        </div>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
