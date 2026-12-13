import React from 'react';
import { Search, Video, Car, Image as ImageIcon, LogOut, Menu } from 'lucide-react';

export default function Header({ 
  activeIncomingCall, 
  onOpenCallDesk, 
  notificationCount, 
  onOpenUploadModal,
  onOpenBrandSettings,
  onOpenChatModal,
  onNavigateTab,
  settings,
  adminUser,
  onLogout,
  onOpenMobileMenu
}) {
  return (
    <header className="h-16 sm:h-20 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sticky top-0 z-20 shadow-xs">
      {/* Mobile Menu Trigger + Brand / Portal Indicator */}
      <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 -ml-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer shrink-0"
            title="Open Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
        <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-slate-500 truncate">
          Executive Operations Console
        </span>
      </div>

      <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
        {/* Incoming Live Video Alert Banner if active */}
        {activeIncomingCall && (
          <button
            onClick={onOpenCallDesk}
            className="flex items-center space-x-1.5 sm:space-x-2 bg-red-50 border border-red-200 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-red-600 animate-pulse hover:bg-red-100 transition-colors shadow-sm cursor-pointer"
          >
            <Video className="w-4 h-4 text-red-600 shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider hidden sm:inline">
              Incoming Call: {activeIncomingCall.userName || 'VIP Client'}
            </span>
          </button>
        )}

        {/* Brand & Dropdown Attributes Master */}
        <button
          onClick={onOpenBrandSettings}
          className="flex items-center space-x-1.5 bg-white hover:bg-amber-50 text-slate-700 border border-slate-200 hover:border-amber-300 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer"
          title="Define and customize all Brands, Logos, Title, Favicon & Dropdown options"
        >
          <ImageIcon className="w-4 h-4 text-amber-600 shrink-0" />
          <span className="hidden sm:inline">Dropdowns & Brand Master</span>
        </button>

        {/* Quick Add Vehicle Button */}
        <button
          onClick={onOpenUploadModal}
          className="flex items-center space-x-1.5 sm:space-x-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-bold tracking-wider uppercase transition-all shadow-md shadow-amber-500/20 cursor-pointer"
        >
          <Car className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">Upload Vehicle</span>
          <span className="sm:hidden">Upload</span>
        </button>

        {/* Profile Avatar & Logout */}
        <div className="flex items-center space-x-2 sm:space-x-3 pl-2 border-l border-slate-200">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-tr from-amber-500 to-amber-300 p-0.5 shadow-sm shrink-0">
            <div className="w-full h-full rounded-full bg-white flex items-center justify-center font-bold text-xs text-amber-700">
              {adminUser?.name ? adminUser.name.split(' ').map(n => n[0]).join('') : 'AD'}
            </div>
          </div>
          <div className="text-left hidden md:block">
            <p className="text-xs font-bold text-slate-900">{adminUser?.name || 'Alexander Drake'}</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
              {adminUser?.role || 'Managing Director'}
            </p>
          </div>
          {onLogout && (
            <button
              onClick={onLogout}
              className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 border border-slate-200 hover:border-red-200 transition-colors cursor-pointer"
              title="Lock Admin Portal / Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
