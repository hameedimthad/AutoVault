import React, { useState, useMemo } from 'react';
import { Bell, MapPin, Search, ChevronDown, Check, Building2, Sparkles, X, Phone, MessageCircle, Filter, Clock, User, Compass, CarFront, Globe, Bookmark, LogOut } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function Header({ 
  unreadCount, 
  onOpenNotifications, 
  onSearchClick, 
  showrooms = [], 
  selectedShowroomId, 
  onSelectShowroom,
  onOpenLocator,
  settings,
  currentUser,
  onOpenProfile,
  onSignOut,
  activeTab,
  setActiveTab,
  savedCount = 0,
  enableOnlineSales = true,
  enableServices = true
}) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedStateFilter, setSelectedStateFilter] = useState('ALL');

  const singleShowroom = showrooms.length === 1 ? showrooms[0] : null;
  const activeShowroom = showrooms.find(s => s.id === selectedShowroomId) || singleShowroom;
  const activeLabel = showrooms.length === 1 
    ? `${singleShowroom.city ? `${singleShowroom.city} Vault` : singleShowroom.name}`
    : (activeShowroom ? `${activeShowroom.city} Vault` : 'All Showrooms');

  const headerPhone = activeShowroom?.phone || settings?.conciergePhone || '+91 98201 44820';
  const headerWhatsApp = activeShowroom?.whatsapp || activeShowroom?.phone || settings?.conciergeWhatsApp || settings?.conciergePhone || '+91 98201 44820';
  const whatsappGreeting = activeShowroom
    ? `Hi ${activeShowroom.name}, I am interested in inquiring about your luxury cars.`
    : `Hi ${settings?.brandName || 'AutoVault'}, I am interested in inquiring about your luxury cars.`;

  const uniqueStates = useMemo(() => {
    const list = [];
    showrooms.forEach(s => {
      const stateName = s.state || s.city;
      if (stateName && !list.includes(stateName)) {
        list.push(stateName);
      }
    });
    return list;
  }, [showrooms]);

  const filteredShowrooms = useMemo(() => {
    if (selectedStateFilter === 'ALL') return showrooms;
    return showrooms.filter(s => (s.state || s.city) === selectedStateFilter);
  }, [showrooms, selectedStateFilter]);

  return (
    <>
      <header
        className="sticky top-0 z-30 bg-white/95 backdrop-blur-md px-2.5 sm:px-6 pb-2.5 border-b border-slate-100 shadow-2xs shrink-0"
        style={{ paddingTop: 'max(0.875rem, env(safe-area-inset-top, 0px))' }}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          {/* Logo & Brand Name */}
          <div className="flex items-center space-x-2.5 min-w-0">
            {settings?.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt="Brand Logo"
                className="h-9 w-auto max-w-[70px] object-contain rounded-xl p-0.5 border border-slate-200 shadow-xs mr-0.5"
              />
            ) : null}

            <div className="flex flex-col justify-center min-w-0">
              {/* Brand Logo replacing plain text */}
              <div className="flex items-center space-x-1.5 py-0.5">
                <BrandLogo settings={settings} className="h-5 sm:h-6 w-auto" />
              </div>

              {/* Tagline appearing below the logo */}
              {settings?.tagline && (
                <p className="text-[9px] sm:text-[9.5px] font-bold text-amber-900/80 tracking-wider uppercase font-cinzel leading-tight truncate max-w-[190px] sm:max-w-xs">
                  {settings.tagline}
                </p>
              )}

              {/* Showroom Selector Dropdown Pill */}
              <div className="flex items-center space-x-1.5 mt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    if (showrooms.length > 1) setIsDropdownOpen(true);
                    else if (onOpenLocator) onOpenLocator(singleShowroom?.id || null);
                  }}
                  className={`flex items-center space-x-1 text-[10px] text-amber-800 font-bold bg-amber-50 hover:bg-amber-100/80 px-2.5 py-0.5 rounded-full border border-amber-200/80 transition-colors ${
                    showrooms.length > 1 ? 'cursor-pointer' : 'cursor-default'
                  }`}
                  title={showrooms.length > 1 ? 'Switch Showroom' : activeLabel}
                >
                  <MapPin className="w-2.5 h-2.5 text-amber-600 flex-shrink-0" />
                  <span className="truncate max-w-[120px]">{activeLabel}</span>
                  {showrooms.length > 1 && (
                    <ChevronDown className="w-3 h-3 text-amber-700" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Desktop Web Navigation Bar (Hidden on Mobile where BottomNav is shown) */}
          {setActiveTab && (
            <nav className="hidden md:flex items-center space-x-1 lg:space-x-2 bg-slate-100/80 p-1 rounded-2xl border border-slate-200/80">
              {[
                { id: 'discover', label: 'Discover', icon: Compass },
                { id: 'fleet', label: 'Fleet', icon: CarFront },
                ...(enableOnlineSales !== false ? [{ id: 'online-market', label: 'Online', icon: Globe }] : []),
                ...(enableServices !== false ? [{ id: 'services', label: 'Service', icon: Sparkles }] : []),
                { id: 'saved', label: 'Saved', icon: Bookmark, badge: savedCount > 0 ? savedCount : null },
                { id: 'profile', label: 'Profile', icon: User },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-white text-amber-700 shadow-xs border border-amber-200/70'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-amber-600' : 'text-slate-400'}`} />
                    <span>{tab.label}</span>
                    {tab.badge && (
                      <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[9px] font-black">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Quick Actions (Call, WhatsApp, Location, Notifications & Account) */}
          <div className="flex items-center space-x-1 sm:space-x-1.5 md:space-x-2 shrink-0">
            <a
              href={`tel:${headerPhone.replace(/[^\d+]/g, '')}`}
              className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 cursor-pointer flex items-center justify-center transition-colors shadow-sm"
              title={activeShowroom ? `Call ${activeShowroom.city || activeShowroom.name} (${headerPhone})` : `Call Concierge (${headerPhone})`}
            >
              <Phone className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600 shrink-0" />
            </a>
            <a
              href={`https://wa.me/${headerWhatsApp.replace(/\D/g, '')}?text=${encodeURIComponent(whatsappGreeting)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-600 cursor-pointer flex items-center justify-center transition-colors shadow-sm"
              title={activeShowroom ? `WhatsApp ${activeShowroom.city || activeShowroom.name} (${headerWhatsApp})` : `WhatsApp Concierge (${headerWhatsApp})`}
            >
              <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 shrink-0" />
            </a>
            <button
              type="button"
              onClick={() => onOpenLocator && onOpenLocator(activeShowroom?.id || null)}
              className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-600 cursor-pointer flex items-center justify-center transition-colors shadow-sm"
              title={activeShowroom ? `Location & Directions (${activeShowroom.city || activeShowroom.name})` : 'Showroom Locations'}
            >
              <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-sky-600 shrink-0" />
            </button>
            <button
              onClick={onOpenNotifications}
              className="relative w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer flex items-center justify-center transition-colors shadow-sm"
              title="Notifications"
            >
              <Bell className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-500 animate-pulse border border-white"></span>
              )}
            </button>

            {/* VIP Logout / Sign-In Icon Button */}
            <button
              type="button"
              onClick={() => {
                if (currentUser && onSignOut) {
                  onSignOut();
                } else if (onOpenProfile) {
                  onOpenProfile();
                }
              }}
              className={`relative w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full cursor-pointer flex items-center justify-center transition-all shadow-sm active:scale-95 border ${
                currentUser
                  ? 'bg-red-50 hover:bg-red-100 border-red-200 text-red-600'
                  : 'bg-gradient-to-br from-amber-50 to-amber-100/80 border-amber-300 text-amber-800 hover:bg-amber-100'
              }`}
              title={currentUser ? `Sign Out (${currentUser.name || 'VIP Member'})` : 'Sign In / VIP Account'}
            >
              {currentUser ? (
                <LogOut className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 shrink-0" />
              ) : (
                <User className="w-4 h-4 sm:w-5 sm:h-5 text-amber-700 shrink-0" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* SHOWROOM PICKER POPUP MODAL */}
      {isDropdownOpen && (
        <div 
          onClick={() => setIsDropdownOpen(false)}
          className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden animate-fadeIn"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full h-full bg-white flex flex-col overflow-hidden max-w-2xl mx-auto"
          >
            {/* Fixed Sticky Header & State Filters */}
            <div className="p-5 pb-3.5 border-b border-slate-100 bg-white shrink-0 space-y-3 z-10">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 font-cinzel">
                      Choose Luxury Showroom
                    </h3>
                    <p className="text-[10px] text-slate-500 font-medium">
                      Filter showcase fleet by showroom location
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsDropdownOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 cursor-pointer transition-colors"
                  title="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* State Filter Pills Bar */}
              {uniqueStates.length > 1 && (
                <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar pt-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedStateFilter('ALL')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                      selectedStateFilter === 'ALL'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    All States ({showrooms.length})
                  </button>
                  {uniqueStates.map((st) => {
                    const stateCount = showrooms.filter(s => (s.state || s.city) === st).length;
                    const isActive = selectedStateFilter === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setSelectedStateFilter(st)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center space-x-1.5 ${
                          isActive
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        <span>{st}</span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                          isActive ? 'bg-amber-800 text-white' : 'bg-slate-200 text-slate-700'
                        }`}>
                          {stateCount}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Scrollable Showrooms List */}
            <div className="p-5 pt-3 overflow-y-auto flex-1 space-y-2">
              {/* Option: All Showrooms (Only shown if ALL states filter is active & multiple showrooms exist) */}
              {selectedStateFilter === 'ALL' && showrooms.length > 1 && (
                <div
                  onClick={() => {
                    onSelectShowroom('all');
                    setIsDropdownOpen(false);
                  }}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                    selectedShowroomId === 'all' || !selectedShowroomId
                      ? 'bg-amber-50/80 border-amber-400 ring-2 ring-amber-400/20'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 text-white flex items-center justify-center font-bold text-xs">
                      ALL
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 font-cinzel">
                        All Recarz Showrooms
                      </h4>
                      <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                        Pan-India Verified Luxury Fleet
                      </p>
                    </div>
                  </div>
                  {(selectedShowroomId === 'all' || !selectedShowroomId) && (
                    <div className="w-5 h-5 rounded-full bg-amber-600 text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </div>
                  )}
                </div>
              )}

              {/* Filtered Showrooms by State */}
              {filteredShowrooms.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs">
                  No luxury showrooms registered in this state.
                </div>
              ) : (
                filteredShowrooms.map((sh) => {
                  const isSelected = selectedShowroomId === sh.id;
                  return (
                    <div
                      key={sh.id}
                      onClick={() => {
                        onSelectShowroom(sh.id);
                        setIsDropdownOpen(false);
                      }}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                        isSelected
                          ? 'bg-amber-50/80 border-amber-400 ring-2 ring-amber-400/20'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start space-x-3 min-w-0 flex-1">
                        <img
                          src={sh.image}
                          alt={sh.city}
                          className="w-11 h-11 object-cover rounded-xl border border-slate-200 flex-shrink-0 mt-0.5"
                        />
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-bold text-slate-900 font-cinzel leading-snug">
                            {sh.name}
                          </h4>
                          <p className="text-[10px] text-slate-600 font-medium mt-1 leading-normal break-words">
                            {sh.address}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[9px] text-amber-800 font-bold mt-1">
                            <span>📞 {sh.phone}</span>
                            {sh.whatsapp && sh.whatsapp !== sh.phone && (
                              <>
                                <span className="text-slate-300 font-normal">•</span>
                                <span className="text-emerald-700">💬 {sh.whatsapp}</span>
                              </>
                            )}
                            <span className="text-slate-300 font-normal">•</span>
                            <span className="whitespace-nowrap">{sh.carCount || 0} Vehicles Available</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end justify-between space-y-2 flex-shrink-0">
                        <div className="flex items-center space-x-1.5">
                          {isSelected && (
                            <div className="w-4 h-4 rounded-full bg-amber-600 text-white flex items-center justify-center shadow-xs">
                              <Check className="w-2.5 h-2.5" />
                            </div>
                          )}
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 whitespace-nowrap flex-shrink-0">
                            {sh.state || sh.city}
                          </span>
                        </div>

                        {/* Timing Button below the State (Wrapped text & compact width) */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsDropdownOpen(false);
                            if (onOpenLocator) onOpenLocator(sh.id);
                          }}
                          className="flex items-center justify-center space-x-1 px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 active:scale-95 text-amber-900 border border-amber-300/80 text-[9px] font-bold leading-tight transition-all shadow-2xs cursor-pointer text-center max-w-[85px]"
                        >
                          <Clock className="w-2.5 h-2.5 text-amber-700 shrink-0" />
                          <span>Timings & Directions</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Fixed Footer Close Button */}
            <div className="p-4 pt-2.5 pb-4 border-t border-slate-100 bg-white shrink-0">
              <button
                type="button"
                onClick={() => setIsDropdownOpen(false)}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 py-2.5 rounded-2xl text-xs font-bold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
