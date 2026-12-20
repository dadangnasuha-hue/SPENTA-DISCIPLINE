import React from 'react';
import { Menu, LogOut } from 'lucide-react';
import { NavMenuId, SchoolSettings, UserAccount } from '../types';
import { NAV_ITEMS } from './Sidebar';

interface TopBarProps {
  currentUser: UserAccount;
  activeMenu: NavMenuId;
  settings: SchoolSettings;
  onOpenMobileMenu: () => void;
  onLogout: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentUser,
  activeMenu,
  settings,
  onOpenMobileMenu,
  onLogout,
}) => {
  const activeNav = NAV_ITEMS.find((item) => item.id === activeMenu);

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8 no-print">
      {/* Zone 1: Mobile Trigger + Context Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu navigasi"
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-slate-400 font-medium whitespace-nowrap">
            {settings.shortName}
          </span>
          <span className="hidden sm:inline text-slate-300" aria-hidden="true">
            /
          </span>
          <h1 className="font-display font-bold text-slate-900 text-base sm:text-lg truncate">
            {activeNav?.label || 'Input Pelanggaran'}
          </h1>
        </div>
      </div>

      {/* Zone 2: Academic Context Metadata (unboxed text) */}
      <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap shrink-0">
        <span>TA {settings.academicYear}</span>
        <span aria-hidden="true">·</span>
        <span>Semester {settings.semester}</span>
        <span aria-hidden="true">·</span>
        <span className="text-slate-700 font-medium">{currentUser.role}</span>
      </div>

      {/* Zone 3: Primary Action */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          <LogOut className="w-4 h-4 text-slate-500" />
          <span>Keluar</span>
        </button>
      </div>
    </header>
  );
};
