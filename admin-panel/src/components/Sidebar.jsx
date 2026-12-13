import React from 'react';
import { 
  LayoutDashboard, 
  CarFront, 
  Video, 
  BellRing, 
  Users, 
  Sparkles, 
  Building2, 
  Image as ImageIcon, 
  CalendarCheck, 
  Clock, 
  Repeat,
  MessageSquare,
  Smartphone,
  CreditCard,
  X
} from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function Sidebar({ 
  currentTab, 
  setCurrentTab, 
  openVideoCount = 0,
  openTestDrivesCount = 0,
  openServiceBookingsCount = 0,
  openTradeRequestsCount = 0,
  hasLiveChatMessages = false,
  onOpenBrandSettings,
  settings,
  isOpen = false,
  onClose
}) {
  const isServiceEnabled = settings?.enableServiceSuite !== false;
  const isExchangeEnabled = settings?.enableExchange !== false;
  const isOnlineSalesEnabled = settings?.enableOnlineSales !== false;

  const menuItems = [
    { id: 'dashboard', label: 'Executive Overview', icon: LayoutDashboard },
    { id: 'inventory', label: 'Car Inventory & Upload', icon: CarFront },
    { id: 'showrooms', label: 'Showroom Hubs & Tagging', icon: Building2 },
    ...(isServiceEnabled ? [{ id: 'services', label: 'Service & Detailing Suite', icon: Sparkles }] : []),
    ...((isExchangeEnabled || isOnlineSalesEnabled) ? [{
      id: 'trade-requests',
      label: isExchangeEnabled ? 'Sell & Exchange Desk' : 'Online & Sell Desk',
      icon: Repeat,
      badge: openTradeRequestsCount > 0 ? `${openTradeRequestsCount}` : null,
      badgeColor: 'bg-purple-600 text-white'
    }] : []),
    { 
      id: 'concierge-chat', 
      label: 'VIP Concierge Chat Desk', 
      icon: MessageSquare, 
      isLiveDot: hasLiveChatMessages 
    },
    { 
      id: 'customers', 
      label: 'VIP Client Directory', 
      icon: Users 
    },
    { 
      id: 'video-desk', 
      label: '1-on-1 Video Studio', 
      icon: Video, 
      badge: openVideoCount > 0 ? `${openVideoCount}` : null,
      badgeColor: 'bg-amber-600 text-white'
    },
    { 
      id: 'test-drives', 
      label: 'Test Drive & Inspection', 
      icon: CalendarCheck,
      badge: openTestDrivesCount > 0 ? `${openTestDrivesCount}` : null,
      badgeColor: 'bg-blue-600 text-white'
    },
    ...(isServiceEnabled ? [{
      id: 'service-schedule',
      label: 'Service Booking Schedule',
      icon: Clock,
      badge: openServiceBookingsCount > 0 ? `${openServiceBookingsCount}` : null,
      badgeColor: 'bg-emerald-600 text-white'
    }] : []),
    { id: 'notifications', label: 'Push Broadcast Center', icon: BellRing },
    { 
      id: 'gateways', 
      label: 'Payment & API Gateways', 
      icon: CreditCard 
    }
  ];

  const sidebarContent = (isDrawer = false) => (
    <>
      {/* Brand Header with dynamic Logo support */}
      <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center space-x-3 min-w-0">
          {settings?.logoUrl ? (
            <img
              src={settings.logoUrl}
              alt="Brand Logo"
              className="h-10 w-auto max-w-[80px] object-contain rounded-xl p-0.5 border border-slate-200"
            />
          ) : null}
          <div className="min-w-0">
            <div className="flex items-center">
              <BrandLogo settings={settings} className="h-6 w-auto" />
            </div>
            {settings?.tagline && (
              <p className="text-[9.5px] font-bold text-amber-900/80 tracking-wider uppercase font-cinzel mt-0.5 truncate max-w-[170px]">
                {settings.tagline}
              </p>
            )}
            <p className="text-[9px] tracking-widest text-slate-400 uppercase font-semibold mt-0.5">Master Admin Suite</p>
          </div>
        </div>
        {isDrawer && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
            title="Close Navigation"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        <div className="px-3 py-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
          Management & Ops
        </div>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                isActive
                  ? 'bg-amber-50 text-amber-800 border border-amber-200/80 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
              }`}
            >
              <div className="flex items-center space-x-3 min-w-0">
                <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-amber-600' : 'text-slate-400'}`} />
                <span className="whitespace-nowrap truncate">{item.label}</span>
              </div>
              {item.isLiveDot ? (
                <span className="relative flex h-2.5 w-2.5 shrink-0 ml-2" title="Live Active">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
              ) : item.badge ? (
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 whitespace-nowrap ml-2 ${item.badgeColor}`}>
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Bottom Concierge Badge */}
      <div className="p-4 border-t border-slate-100">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></div>
            <div>
              <p className="text-xs font-bold text-slate-800">Desk Routing Hub</p>
              <p className="text-[11px] text-slate-500">Calls Handled in Desk Portal</p>
            </div>
          </div>
          <Sparkles className="w-4 h-4 text-amber-600" />
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:flex w-72 bg-white border-r border-slate-200 flex-col h-screen sticky top-0 select-none shadow-sm shrink-0">
        {sidebarContent(false)}
      </aside>

      {/* Mobile & Tablet Slide-Over Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col select-none shadow-2xl z-10 overflow-hidden">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
