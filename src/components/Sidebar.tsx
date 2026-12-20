import React from 'react';
import {
  LayoutDashboard,
  Users,
  School,
  UserCheck,
  BookOpen,
  FilePlus2,
  ClipboardCheck,
  Award,
  HeartHandshake,
  Shield,
  Mail,
  BarChart3,
  UserCog,
  Settings,
  HardDrive,
  X,
} from 'lucide-react';
import { NavMenuId, UserAccount } from '../types';
import { canAccessMenu } from '../utils/rbac';
import { SchoolLogo } from './SchoolLogo';

export interface NavItemConfig {
  id: NavMenuId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: NavMenuId.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard },
  { id: NavMenuId.DATA_SISWA, label: 'Data Siswa', icon: Users },
  { id: NavMenuId.DATA_KELAS, label: 'Data Kelas', icon: School },
  { id: NavMenuId.DATA_GURU, label: 'Data Guru', icon: UserCheck },
  { id: NavMenuId.MASTER_TATA_TERTIB, label: 'Master Tata Tertib', icon: BookOpen },
  { id: NavMenuId.INPUT_PELANGGARAN, label: 'Input Pelanggaran', icon: FilePlus2 },
  { id: NavMenuId.VERIFIKASI_PELANGGARAN, label: 'Verifikasi Pelanggaran', icon: ClipboardCheck },
  { id: NavMenuId.REKAPITULASI_POIN, label: 'Rekapitulasi Poin', icon: Award },
  { id: NavMenuId.PEMBINAAN_SISWA, label: 'Pembinaan Siswa', icon: HeartHandshake },
  { id: NavMenuId.KONSELING_BK, label: 'Konseling BK', icon: Shield },
  { id: NavMenuId.SURAT_PEMANGGILAN, label: 'Surat Pemanggilan', icon: Mail },
  { id: NavMenuId.LAPORAN, label: 'Laporan', icon: BarChart3 },
  { id: NavMenuId.GOOGLE_DRIVE, label: 'Arsip Google Drive', icon: HardDrive },
  { id: NavMenuId.MANAJEMEN_PENGGUNA, label: 'Manajemen Pengguna', icon: UserCog },
  { id: NavMenuId.PENGATURAN, label: 'Pengaturan', icon: Settings },
];

interface SidebarProps {
  currentUser: UserAccount;
  activeMenu: NavMenuId;
  pendingVerifyCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectMenu: (menu: NavMenuId) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentUser,
  activeMenu,
  pendingVerifyCount,
  mobileOpen,
  onCloseMobile,
  onSelectMenu,
}) => {
  const visibleItems = NAV_ITEMS.filter((item) =>
    canAccessMenu(currentUser.role, item.id)
  );

  const renderNavContent = () => (
    <div className="flex flex-col h-full bg-[#0B2545] text-slate-100">
      {/* Brand */}
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <SchoolLogo size={38} variant="light" className="shrink-0" />
          <div className="min-w-0">
            <p className="font-display text-sm font-bold tracking-tight text-white truncate">
              SPENTA DISCIPLINE
            </p>
            <p className="text-[11px] text-sky-300 truncate">
              SMP Negeri 3 Kota Cirebon
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu navigasi"
          className="lg:hidden p-1.5 text-slate-300 hover:text-white rounded-md"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Menu Utama" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeMenu === item.id;
          const showPendingCount =
            item.id === NavMenuId.VERIFIKASI_PELANGGARAN && pendingVerifyCount > 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectMenu(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer min-h-[40px] ${
                isActive
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-sky-300'
                  }`}
                />
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </span>
              {showPendingCount && (
                <span
                  className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-amber-400/20 text-amber-200'
                  }`}
                >
                  {pendingVerifyCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Role Summary Footer */}
      <div className="px-4 py-3.5 border-t border-white/10 bg-[#081C36]">
        <p className="text-xs font-semibold text-white truncate">{currentUser.fullName}</p>
        <p className="text-[11px] text-sky-300 truncate mt-0.5">
          {currentUser.role}
          {currentUser.assignedClass ? ` · Kelas ${currentUser.assignedClass}` : ''}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 border-r border-slate-200 no-print">
        <div className="sticky top-0 h-screen">{renderNavContent()}</div>
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-[272px] max-w-[85vw] h-full shadow-2xl">
            {renderNavContent()}
          </aside>
        </div>
      )}
    </>
  );
};
