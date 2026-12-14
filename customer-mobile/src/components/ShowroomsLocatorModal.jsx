import React, { useState } from 'react';
import { 
  X, 
  MapPin, 
  Navigation, 
  Clock, 
  Phone, 
  ExternalLink, 
  Building2, 
  Sparkles, 
  Calendar, 
  ChevronDown, 
  ChevronUp,
  MessageCircle,
  CarFront
} from 'lucide-react';

export default function ShowroomsLocatorModal({ 
  isOpen, 
  onClose, 
  showrooms = [], 
  onSelectShowroomAndBrowse,
  cars = [],
  targetShowroomId
}) {
  const [expandedDayScheduleId, setExpandedDayScheduleId] = useState(targetShowroomId || null);

  React.useEffect(() => {
    if (targetShowroomId) {
      setExpandedDayScheduleId(targetShowroomId);
    } else {
      setExpandedDayScheduleId(null);
    }
  }, [targetShowroomId, isOpen]);

  if (!isOpen) return null;

  const filteredShowrooms = targetShowroomId
    ? showrooms.filter(s => s.id === targetShowroomId)
    : showrooms;

  const getTodayName = () => {
    return ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][new Date().getDay()];
  };

  const getShowroomStatus = (showroom) => {
    const today = getTodayName();
    const dayConfig = showroom.dayWiseHours?.[today];
    
    // Check if today is a holiday
    const todayStr = new Date().toISOString().split('T')[0];
    const isHoliday = showroom.holidays?.find(h => h.date === todayStr);

    if (isHoliday) {
      return { status: 'Closed Today', color: 'bg-red-50 text-red-700 border-red-200', note: `Holiday: ${isHoliday.name}` };
    }

    if (dayConfig && dayConfig.isOpen === false) {
      return { status: 'Closed Today', color: 'bg-red-50 text-red-700 border-red-200', note: 'Weekly Off' };
    }

    return { 
      status: 'Open Today', 
      color: 'bg-emerald-50 text-emerald-800 border-emerald-200', 
      note: dayConfig ? `${dayConfig.open} - ${dayConfig.close}` : (showroom.workingHours || '10:00 AM - 08:30 PM') 
    };
  };

  const openDirections = (showroom) => {
    const lat = showroom.latitude || 19.0657;
    const lng = showroom.longitude || 72.8687;
    const url = showroom.googleMapsUrl || `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#FAFAF9] flex flex-col overflow-hidden animate-fadeIn">
      <div className="w-full h-full bg-[#FAFAF9] flex flex-col overflow-hidden max-w-2xl mx-auto">
        {/* Fixed Header */}
        <div className="p-5 sm:p-6 pb-3.5 bg-white border-b border-slate-200 shrink-0 flex items-center justify-between z-10">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 font-cinzel">
                Luxury Showroom Hubs
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Physical pavilions, operating hours & GPS directions
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Showrooms Cards List */}
        <div className="p-5 sm:p-6 pt-4 overflow-y-auto flex-1 space-y-4 no-scrollbar">
          {filteredShowrooms.map((showroom) => {
            const countCars = cars.filter(c => c.showroomId === showroom.id).length;
            const statusInfo = getShowroomStatus(showroom);
            const isScheduleExpanded = expandedDayScheduleId === showroom.id;

            return (
              <div
                key={showroom.id}
                className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs space-y-3.5 hover:border-amber-300 transition-all"
              >
                {/* Photo & Top Badges */}
                <div className="relative aspect-[16/8] overflow-hidden bg-slate-100">
                  <img
                    src={showroom.image}
                    alt={showroom.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>

                  <div className="absolute top-3 left-3">
                    <span className="px-2.5 py-1 rounded-full bg-amber-500 text-white text-[10px] font-black uppercase tracking-wider shadow-sm">
                      {showroom.city}
                    </span>
                  </div>

                  <div className="absolute top-3 right-3">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border shadow-sm ${statusInfo.color}`}>
                      ● {statusInfo.status}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <h4 className="text-sm font-bold font-cinzel leading-tight drop-shadow-sm">
                      {showroom.name}
                    </h4>
                  </div>
                </div>

                {/* Details Body */}
                <div className="px-5 pb-4 space-y-3">
                  <div className="space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-start space-x-1.5 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-amber-600 mt-0.5 flex-shrink-0" />
                      <span>{showroom.address}</span>
                    </p>

                    <p className="flex items-center space-x-1.5 font-medium text-slate-700">
                      <Clock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>Today's Hours: <strong className="text-slate-900">{statusInfo.note}</strong></span>
                    </p>

                    <p className="flex items-center space-x-1.5 font-medium text-slate-700">
                      <Phone className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                      <span>
                        Call Desk:{' '}
                        <a
                          href={`tel:${(showroom.phone || '').replace(/[^\d+]/g, '')}`}
                          className="font-bold text-slate-900 hover:text-amber-700 underline decoration-amber-300"
                        >
                          {showroom.phone}
                        </a>
                      </span>
                    </p>

                    <p className="flex items-center space-x-1.5 font-medium text-slate-700">
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                      <span>
                        WhatsApp:{' '}
                        <a
                          href={`https://wa.me/${(showroom.whatsapp || showroom.phone || '').replace(/\D/g, '')}?text=${encodeURIComponent(`Hi ${showroom.name}, I would like to inquire about your showroom.`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-emerald-700 hover:text-emerald-800 underline decoration-emerald-300"
                        >
                          {showroom.whatsapp || showroom.phone}
                        </a>
                      </span>
                    </p>
                  </div>

                  {/* Holiday Banner if configured */}
                  {showroom.holidays && showroom.holidays.length > 0 && (
                    <div className="p-2 rounded-xl bg-orange-50 border border-orange-200 text-[11px] text-orange-900 flex items-center space-x-1.5">
                      <Calendar className="w-3.5 h-3.5 text-orange-600 flex-shrink-0" />
                      <span>
                        Notice: Closed on <strong>{showroom.holidays[0].date}</strong> ({showroom.holidays[0].name})
                      </span>
                    </div>
                  )}

                  {/* Expand Day-wise schedule */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setExpandedDayScheduleId(isScheduleExpanded ? null : showroom.id)}
                      className="text-[11px] font-bold text-amber-700 hover:text-amber-800 flex items-center space-x-1 cursor-pointer"
                    >
                      <span>{isScheduleExpanded ? 'Hide Weekly Schedule' : 'View Full Day-Wise Timings'}</span>
                      {isScheduleExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {isScheduleExpanded && (
                      <div className="mt-2 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] space-y-1">
                        {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(day => {
                          const conf = showroom.dayWiseHours?.[day] || { open: '10:00 AM', close: '08:30 PM', isOpen: true };
                          return (
                            <div key={day} className="flex items-center justify-between py-0.5">
                              <span className="capitalize font-semibold text-slate-700">{day}</span>
                              <span className={`font-mono ${conf.isOpen === false ? 'text-red-600 font-bold' : 'text-slate-900'}`}>
                                {conf.isOpen === false ? 'Closed' : `${conf.open} - ${conf.close}`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* ACTION BUTTONS: Direction & Browse */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => openDirections(showroom)}
                      className="bg-amber-600 hover:bg-amber-700 text-white py-2.5 px-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 shadow-sm cursor-pointer transition-colors"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Get Directions</span>
                    </button>

                    <button
                      onClick={() => {
                        if (onSelectShowroomAndBrowse) {
                          onSelectShowroomAndBrowse(showroom.id);
                        }
                        onClose();
                      }}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-800 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 cursor-pointer transition-colors"
                    >
                      <CarFront className="w-3.5 h-3.5 text-amber-600" />
                      <span>Fleet ({countCars})</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}