import React from 'react';
import { Compass, CarFront, Bookmark, User, Sparkles, Globe } from 'lucide-react';

export default function BottomNav({ activeTab, setActiveTab, savedCount, enableOnlineSales = true, enableServices = true }) {
  const tabs = [
    { id: 'discover', label: 'Discover', icon: Compass },
    { id: 'fleet', label: 'Fleet', icon: CarFront },
    ...(enableOnlineSales !== false ? [{ id: 'online-market', label: 'Online', icon: Globe }] : []),
    ...(enableServices !== false ? [{ id: 'services', label: 'Service', icon: Sparkles }] : []),
    { id: 'saved', label: 'Saved', icon: Bookmark, badge: savedCount > 0 ? savedCount : null },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200/90 px-2 sm:px-4 pt-2.5 pb-1.5 flex items-center justify-between w-full shadow-lg"
      style={{ paddingBottom: 'max(0.6rem, env(safe-area-inset-bottom, 0px))' }}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-col items-center py-1 transition-all relative flex-1 cursor-pointer ${
              isActive ? 'text-amber-600 font-extrabold' : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            <div className="relative">
              <Icon className={`w-[22px] h-[22px] ${isActive ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
              {tab.badge && (
                <span className="absolute -top-1.5 -right-2 w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {tab.badge}
                </span>
              )}
            </div>
            <span className={`text-[11px] mt-1 leading-tight tracking-tight ${isActive ? 'font-bold text-amber-700' : 'font-medium'}`}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
