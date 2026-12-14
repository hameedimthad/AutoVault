import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
  Sparkles, 
  Droplets, 
  Clock, 
  CheckCircle2, 
  Video, 
  Calendar, 
  MapPin, 
  CarFront, 
  Phone, 
  User, 
  ShieldCheck, 
  X, 
  ArrowRight,
  Play,
  Check
} from 'lucide-react';
import { formatINR, API_BASE_URL } from '../utils/format';
import { getISTUpcomingDates } from '../utils/istDate';
import MiniCalendarPicker from './MiniCalendarPicker';

export default function ServicesScreen({ currentUser, showrooms = [], selectedShowroomId, activeShowroom, socket, settings, onOpenAuth }) {
  const istUpcomingDates = getISTUpcomingDates(5);
  const isDoorstepEnabled = settings?.enableDoorstepService !== false;
  const [activeCategory, setActiveCategory] = useState('car-wash'); // 'car-wash' or 'detailing'
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeVideoModal, setActiveVideoModal] = useState(null);
  const [detailService, setDetailService] = useState(null); // Dedicated Service Detail Modal
  const [categoryConfig, setCategoryConfig] = useState({
    'car-wash': {
      title: 'Touchless Foam & Pressure Washes',
      subtitle: 'pH-neutral chemicals, deionized pure water & scratch-free drying'
    },
    'detailing': {
      title: '9H Ceramic, PPF & Leather Spas',
      subtitle: 'Paint correction, infrared curing & certified laboratory clean bays'
    }
  });
  
  // Real-Time Facility Bay Capacity & Slot Availability
  const [slotAvailability, setSlotAvailability] = useState(null);
  const [activeBayHub, setActiveBayHub] = useState(selectedShowroomId || 'all');
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    if (selectedShowroomId && selectedShowroomId !== 'all') {
      setActiveBayHub(selectedShowroomId);
    } else {
      setActiveBayHub('all');
    }
  }, [selectedShowroomId]);

  // Showroom hub options for bays
  const bayHubOptions = useMemo(() => {
    const list = [{ id: 'all', label: 'All Hubs', name: 'All Showroom Hubs' }];
    (showrooms || []).forEach(sh => {
      let label = sh.name.replace(/^AutoVault\s*/i, '').split('-')[0]?.trim() || sh.city || sh.name;
      list.push({ id: sh.id, label, name: sh.name });
    });
    return list;
  }, [showrooms]);

  // Bays filtered by active category (car-wash or detailing) and active hub filter
  const displayedBays = useMemo(() => {
    const all = slotAvailability?.bays || [];
    return all.filter(bay => {
      if (bay.category !== activeCategory) return false;
      if (activeBayHub !== 'all') {
        const targetHub = bayHubOptions.find(h => h.id === activeBayHub);
        const hubLabel = targetHub?.label?.toLowerCase();
        // Strictly match physical showroom - do not bleed mobile vans into showroom hubs
        return bay.showroomId === activeBayHub || (hubLabel && bay.showroomName && bay.showroomName.toLowerCase().includes(hubLabel));
      }
      return true;
    });
  }, [slotAvailability, activeCategory, activeBayHub, bayHubOptions]);

  const activeBaysCount = useMemo(() => {
    return displayedBays.filter(b => b.enabled !== false).length;
  }, [displayedBays]);

  // Booking Modal State
  const [bookingService, setBookingService] = useState(null);
  const [selectedDate, setSelectedDate] = useState(istUpcomingDates[1]?.value || 'Tomorrow, Nov 17');
  const [selectedTime, setSelectedTime] = useState('11:00 AM');
  const [selectedLocation, setSelectedLocation] = useState(activeShowroom?.name || showrooms[0]?.name || '');
  const [vehicleName, setVehicleName] = useState('');
  const [clientName, setClientName] = useState(currentUser?.name || '');
  const [clientPhone, setClientPhone] = useState(currentUser?.phone || '');
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');

  useEffect(() => {
    if (currentUser?.name) setClientName(currentUser.name);
    if (currentUser?.phone) setClientPhone(currentUser.phone);
  }, [currentUser]);

  useEffect(() => {
    if (activeShowroom?.name) {
      setSelectedLocation(activeShowroom.name);
    } else if (showrooms && showrooms.length > 0 && !showrooms.some(s => s.name === selectedLocation) && !selectedLocation.includes('Doorstep')) {
      setSelectedLocation(showrooms[0].name);
    }
  }, [activeShowroom, showrooms]);

const fetchSlotAvailability = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/services/slot-availability`);
      const data = await res.json();
      if (data.success) {
        setSlotAvailability(data);
      }
    } catch (err) {
      console.warn('Could not fetch service slot availability:', err);
    }
  };

  useEffect(() => {
    fetchServices();
    fetchSlotAvailability();

    if (socket) {
      socket.on('service-bays-updated', (updatedBays) => {
        if (Array.isArray(updatedBays)) {
          setSlotAvailability(prev => ({
            ...prev,
            bays: updatedBays,
            activeWashBays: updatedBays.filter(b => b.category === 'car-wash' && b.enabled !== false),
            activeDetailBays: updatedBays.filter(b => b.category === 'detailing' && b.enabled !== false),
            washBayCapacity: updatedBays.filter(b => b.category === 'car-wash' && b.enabled !== false).length,
            detailBayCapacity: updatedBays.filter(b => b.category === 'detailing' && b.enabled !== false).length
          }));
        } else {
          fetchSlotAvailability();
        }
      });
      socket.on('new-service-booking', () => fetchSlotAvailability());
      socket.on('service-booking-updated', () => fetchSlotAvailability());
      socket.on('service-booking-deleted', () => fetchSlotAvailability());
    }
  }, [selectedShowroomId, socket]);

  useEffect(() => {
    if (bookingService) {
      fetchSlotAvailability();
    }
  }, [bookingService, selectedDate]);

  const fetchServices = async () => {
    try {
      const [resServices, resCategories] = await Promise.all([
        fetch(`${API_BASE_URL}/api/services`),
        fetch(`${API_BASE_URL}/api/services/categories`)
      ]);
      const data = await resServices.json();
      if (data.success && data.data) {
        setServices(data.data);
      }
      const catData = await resCategories.json();
      if (catData.success && catData.data) {
        setCategoryConfig(catData.data);
      }
    } catch (err) {
      console.error('Failed to load services:', err);
    } finally {
      setLoading(false);
    }
  };

  // Filter services by active showroom selection from top header
  const showroomServices = services.filter(s => {
    if (!selectedShowroomId || selectedShowroomId === 'all') return true;
    if (!s.showroomId || s.showroomId === 'all') return true;
    if (Array.isArray(s.showroomIds) && (s.showroomIds.includes('all') || s.showroomIds.includes(selectedShowroomId))) return true;
    return s.showroomId === selectedShowroomId;
  });

  const currentServices = showroomServices.filter(s => s.category === activeCategory);

  const handleOpenBooking = (service) => {
    if (!currentUser && settings?.enableCustomerLogin !== false) {
      if (onOpenAuth) onOpenAuth();
      return;
    }
    setBookingService(service);
    setBookingSuccess(null);
    setBookingError('');
    fetchSlotAvailability();
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!clientName || !clientPhone) {
      setBookingError('Please enter your name and phone number');
      return;
    }
    if (isSubmittingRef.current || isSubmitting) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setBookingError('');

    try {
      const payload = {
        serviceId: bookingService.id,
        serviceTitle: bookingService.title,
        serviceCategory: bookingService.category,
        price: bookingService.price,
        clientName,
        clientPhone,
        clientVehicle: vehicleName,
        date: selectedDate,
        time: selectedTime,
        location: selectedLocation,
        notes: bookingNotes
      };

      const res = await fetch(`${API_BASE_URL}/api/service-bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setBookingSuccess(data.data);
        fetchSlotAvailability();
      } else {
        setBookingError(data.message || 'Slot is no longer available. Please choose another time.');
        fetchSlotAvailability();
      }
    } catch (err) {
      console.error('Failed to book service:', err);
      setBookingError('Network error confirming service booking.');
    } finally {
      setIsSubmitting(false);
      setTimeout(() => { isSubmittingRef.current = false; }, 800);
    }
  };

  const dates = istUpcomingDates.map(d => d.value);

  const parseTimeToMinutes = (t) => {
    if (!t) return -1;
    const match = t.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!match) return -1;
    let [_, h, m, meridiem] = match;
    h = parseInt(h, 10);
    m = parseInt(m, 10);
    if (meridiem) {
      const upper = meridiem.toUpperCase();
      if (upper === 'PM' && h < 12) h += 12;
      if (upper === 'AM' && h === 12) h = 0;
    }
    return h * 60 + m;
  };

  const formatMinutesToTime = (totalMins) => {
    let h = Math.floor(totalMins / 60) % 24;
    let m = totalMins % 60;
    const meridiem = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    if (h === 0) h = 12;
    const hStr = h < 10 ? '0' + h : '' + h;
    const mStr = m < 10 ? '0' + m : '' + m;
    return `${hStr}:${mStr} ${meridiem}`;
  };

  const parseDurationMinutes = (durStr) => {
    if (!durStr) return 45;
    const lower = durStr.toLowerCase();
    let total = 0;
    const hourMatch = lower.match(/(\d+)\s*h(?:our)?/);
    const minMatch = lower.match(/(\d+)\s*m(?:in)?/);
    const dayMatch = lower.match(/(\d+)\s*day/);
    if (dayMatch) return parseInt(dayMatch[1], 10) * 480; // work day
    if (hourMatch) total += parseInt(hourMatch[1], 10) * 60;
    if (minMatch) total += parseInt(minMatch[1], 10);
    return total > 0 ? total : 45;
  };

  // Dynamic slot intervals calculated strictly per service duration & excluding lunch break
  const dynamicTimes = useMemo(() => {
    if (!bookingService) {
      return ['09:30 AM', '11:00 AM', '01:30 PM', '03:30 PM', '05:00 PM'];
    }
    const durMins = parseDurationMinutes(bookingService.duration);
    const cfg = slotAvailability?.slotConfig || {};
    const startMins = parseTimeToMinutes(cfg.operatingStartTime || cfg.washStartTime || '09:00 AM');
    const endMins = parseTimeToMinutes(cfg.operatingEndTime || cfg.washEndTime || '08:00 PM');
    const lunchEnabled = cfg.lunchBreakEnabled !== false;
    const lunchStart = parseTimeToMinutes(cfg.lunchStartTime || '01:00 PM');
    const lunchEnd = parseTimeToMinutes(cfg.lunchEndTime || '02:00 PM');

    if (durMins >= 480) {
      // Daily or Multi-Day service
      return ['09:30 AM', '11:00 AM', '02:30 PM'];
    }

    const slots = [];
    let curr = startMins;
    while (curr + durMins <= endMins) {
      const slotEnd = curr + durMins;
      // Exclude lunch break
      const overlapsWithLunch = lunchEnabled && (curr < lunchEnd && slotEnd > lunchStart);
      if (!overlapsWithLunch) {
        slots.push(formatMinutesToTime(curr));
      }
      curr += durMins;
    }
    return slots.length > 0 ? slots : ['09:30 AM', '11:00 AM', '01:30 PM', '03:30 PM', '05:00 PM'];
  }, [bookingService, slotAvailability]);

  // Active bookings for the logged-in VIP customer
  const currentUserBookings = useMemo(() => {
    if (!currentUser) return [];
    const list = slotAvailability?.bookings || [];
    const phone = currentUser?.phone || '';
    const name = currentUser?.name || '';
    return list.filter(b => 
      b.status !== 'Cancelled' && 
      ((phone && b.clientPhone === phone) || (name && b.clientName === name))
    );
  }, [slotAvailability, currentUser]);

  const extractCity = (str) => {
    if (!str) return '';
    const s = str.toLowerCase();
    const cities = ['mumbai', 'hyderabad', 'bengaluru', 'bangalore', 'delhi', 'chennai', 'pune', 'kolkata'];
    for (const c of cities) {
      if (s.includes(c)) return c === 'bangalore' ? 'bengaluru' : c;
    }
    if (s.includes('bkc')) return 'mumbai';
    if (s.includes('aerocity')) return 'delhi';
    if (s.includes('ub city')) return 'bengaluru';
    if (s.includes('jubilee')) return 'hyderabad';
    return '';
  };

  // Helper to calculate active bay availability strictly isolated by location, date & service duration
  const getSlotAvailability = (t) => {
    const cat = bookingService?.category || activeCategory;
    const targetCity = extractCity(selectedLocation);
    const isDoorstepLocation = selectedLocation && selectedLocation.toLowerCase().includes('doorstep');

    // Filter bays assigned to this service (or 'all'), enabled, AND matching selected location
    const allBays = slotAvailability?.bays || [];
    const eligibleBays = allBays.filter(bay => {
      if (bay.category !== cat) return false;
      if (bay.enabled === false) return false;
      if (bay.assignedServiceId && bay.assignedServiceId !== 'all' && bookingService?.id && bay.assignedServiceId !== bookingService.id) {
        return false;
      }
      if (isDoorstepLocation) {
        return bay.showroomId === 'all' || bay.id.includes('van');
      }
      // For physical showroom hubs: do not bleed doorstep vans into physical showroom capacity
      if (bay.showroomId === 'all' || bay.id.includes('van')) {
        return false;
      }
      if (bay.showroomId) {
        const bayCity = extractCity(bay.showroomName || bay.name);
        if (targetCity && bayCity && targetCity !== bayCity) {
          return false;
        }
      }
      return true;
    });

    const totalCapacity = eligibleBays.length;

    // IF ALL BAYS ARE DISABLED/OFFLINE FOR THIS LOCATION: slot should not be available
    if (totalCapacity === 0) {
      return {
        totalCapacity: 0,
        bookedCount: 0,
        availableCount: 0,
        isFull: true,
        isAllOffline: true,
        label: '0 Bays (Offline)'
      };
    }

    if (!slotAvailability || !slotAvailability.bookings) {
      return {
        totalCapacity,
        bookedCount: 0,
        availableCount: totalCapacity,
        isFull: false,
        isAllOffline: false,
        label: `${totalCapacity} ${totalCapacity === 1 ? 'Bay' : 'Bays'} Left`
      };
    }

    // Filter active bookings matching this category, date, time slot AND selected location
    const activeBookings = (slotAvailability.bookings || []).filter(b => {
      if (b.status === 'Cancelled' || b.status === 'Did Not Happen') return false;
      if (b.serviceCategory !== cat) return false;

      // 1. LOCATION CHECK: A booking in Mumbai must NOT block Hyderabad or Bengaluru!
      const bCity = extractCity(b.location);
      if (bCity && targetCity && bCity !== targetCity) {
        return false; // Different showroom location, no collision!
      }

      // 2. TIME CHECK: Normalized minute comparison
      const bTimeMins = parseTimeToMinutes(b.time);
      const targetTimeMins = parseTimeToMinutes(t);
      if (bTimeMins !== targetTimeMins) return false;

      // 3. DATE CHECK: Strict numeric day check so Nov 16 NEVER matches Nov 17!
      const extractDay = (str) => {
        const m = (str || '').match(/\b(\d{1,2})\b/);
        return m ? parseInt(m[1], 10) : null;
      };
      const selDay = extractDay(selectedDate);
      const bDay = extractDay(b.date);
      if (selDay !== null && bDay !== null) {
        return selDay === bDay;
      }
      return (selectedDate || '').trim().toLowerCase() === (b.date || '').trim().toLowerCase();
    });

    const bookedCount = activeBookings.length;
    const availableCount = Math.max(0, totalCapacity - bookedCount);
    const isFull = availableCount === 0;

    let label = `${availableCount} ${availableCount === 1 ? 'Bay' : 'Bays'} Left`;
    if (isFull) {
      label = 'Full (0 bays)';
    } else if (availableCount === 1) {
      label = '1 Bay Left';
    }

    return {
      totalCapacity,
      bookedCount,
      availableCount,
      isFull,
      isAllOffline: false,
      label
    };
  };

  // Auto-switch away from full slot
  useEffect(() => {
    if (!bookingService || !slotAvailability) return;
    const currentStatus = getSlotAvailability(selectedTime);
    if (currentStatus.isFull) {
      const firstAvail = dynamicTimes.find(t => !getSlotAvailability(t).isFull);
      if (firstAvail) {
        setSelectedTime(firstAvail);
      }
    }
  }, [selectedDate, selectedLocation, bookingService, slotAvailability, dynamicTimes]);

  return (
    <div className="max-w-7xl mx-auto w-full pb-24 md:pb-12 px-2.5 sm:px-5 pt-2.5 sm:pt-3 space-y-3.5 sm:space-y-5 bg-white">
      {/* ACTIVE CONFIRMED SERVICE BOOKING CARD (Visible right in the Service tab!) */}
      {currentUserBookings.length > 0 && (
        <div className="p-4 rounded-3xl bg-gradient-to-br from-amber-500/10 via-white to-amber-500/5 border border-amber-300 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 bg-amber-100/90 border border-amber-300 px-2.5 py-0.5 rounded-full flex items-center space-x-1">
              <Sparkles className="w-3 h-3 text-amber-700" />
              <span>Confirmed VIP Service Pass</span>
            </span>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>{currentUserBookings[0].status || 'Confirmed'}</span>
            </span>
          </div>

          <div>
            <h4 className="text-sm font-extrabold text-slate-900 font-cinzel leading-snug">
              {currentUserBookings[0].serviceTitle}
            </h4>
            <p className="text-xs text-slate-600 font-medium mt-0.5">
              🚗 Vehicle: <strong className="text-slate-800">{currentUserBookings[0].clientVehicle}</strong>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs bg-white/90 p-2.5 rounded-2xl border border-amber-200/70 font-medium">
            <div className="flex items-center space-x-1.5 text-slate-700">
              <Calendar className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
              <span className="font-bold truncate">{currentUserBookings[0].date}</span>
            </div>
            <div className="flex items-center space-x-1.5 text-slate-700">
              <Clock className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
              <span className="font-bold truncate">{currentUserBookings[0].time}</span>
            </div>
            <div className="col-span-2 flex items-center space-x-1.5 text-slate-600 text-[11px] pt-1.5 border-t border-slate-100">
              <MapPin className="w-3 h-3 text-amber-600 flex-shrink-0" />
              <span className="truncate">{currentUserBookings[0].location}</span>
            </div>
          </div>
        </div>
      )}

      {/* 2 MAIN BUTTONS: Car Wash & Detailing */}
      <div className="grid grid-cols-2 gap-3 p-1.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveCategory('car-wash')}
          className={`py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center space-x-2 transition-all cursor-pointer ${
            activeCategory === 'car-wash'
              ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Droplets className="w-4 h-4" />
          <span>Car Wash</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveCategory('detailing')}
          className={`py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center space-x-2 transition-all cursor-pointer ${
            activeCategory === 'detailing'
              ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Detailing</span>
        </button>
      </div>

      {/* Category Overview Banner */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-400/5 to-transparent border border-amber-200 flex items-center justify-between">
        <div className="flex items-center space-x-3 min-w-0 flex-1 mr-3">
          <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center shadow-xs flex-shrink-0">
            {activeCategory === 'car-wash' ? <Droplets className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-extrabold text-slate-900 font-cinzel leading-snug">
              {categoryConfig[activeCategory]?.title || (activeCategory === 'car-wash' ? 'Touchless Foam & Pressure Washes' : '9H Ceramic, PPF & Leather Spas')}
            </h3>
            <p className="text-xs text-slate-500 font-medium truncate">
              {categoryConfig[activeCategory]?.subtitle || (activeCategory === 'car-wash' 
                ? 'pH-neutral chemicals, deionized pure water & scratch-free drying'
                : 'Paint correction, infrared curing & certified laboratory clean bays')}
            </p>
          </div>
        </div>
        <span className="text-xs font-bold text-amber-700 font-mono whitespace-nowrap flex-shrink-0">
          {currentServices.length} Packages
        </span>
      </div>

      {/* Services Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {currentServices.map((service) => (
          <div
            key={service.id}
            onClick={() => setDetailService(service)}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs hover:border-amber-400 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group"
          >
            {/* 1. Image */}
            <div className="relative aspect-[4/3] bg-slate-900 overflow-hidden">
              <img
                src={service.photo}
                alt={service.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"></div>
              
              {/* Duration badge */}
              <div className="absolute top-2 left-2">
                <span className="px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-md text-[10px] font-bold text-white uppercase flex items-center space-x-1 border border-white/20">
                  <Clock className="w-3 h-3 text-amber-400" />
                  <span>{service.duration}</span>
                </span>
              </div>
            </div>

            {/* 2. Service Name & 3. Book Appointment Button */}
            <div className="p-3 flex-1 flex flex-col justify-between space-y-2.5">
              <div>
                <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 font-cinzel leading-snug">
                  {service.title}
                </h4>
                <p className="text-sm font-black text-amber-700 mt-1">
                  {formatINR(service.price)}
                </p>
              </div>

              {/* Book Appointment Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenBooking(service);
                }}
                className="w-full bg-amber-600 hover:bg-amber-700 active:scale-95 text-white py-2 px-2.5 rounded-xl text-[11px] sm:text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1 shadow-xs transition-all cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Book Appointment</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Facility Clean-Bay Assurance Strip */}
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-4 h-4 text-amber-600" />
          <h4 className="text-sm font-bold text-slate-900 font-cinzel">AutoVault Studio Guarantee</h4>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 text-xs text-slate-600 font-medium">
          <div className="flex items-center space-x-1.5">
            <Check className="w-3 h-3 text-emerald-600 flex-shrink-0" />
            <span>0-TDS Spotless Pure Water</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <Check className="w-3 h-3 text-emerald-600 flex-shrink-0" />
            <span>Touchless pH-Neutral Foam</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <Check className="w-3 h-3 text-emerald-600 flex-shrink-0" />
            <span>Scratch-Free Contact Wash</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <Check className="w-3 h-3 text-emerald-600 flex-shrink-0" />
            <span>Acid-Free Rim Decon</span>
          </div>
        </div>
      </div>

      {/* SERVICE DETAIL MODAL (Photo, Video & Text Only) */}
      {detailService && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[70] bg-white flex flex-col overflow-hidden animate-fadeIn">
          <div className="w-full h-full bg-white overflow-y-auto no-scrollbar max-w-2xl mx-auto">
            {/* Header */}
            <div className="sticky top-0 z-10 bg-white px-5 pt-5 pb-3 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">
                    {detailService.category === 'car-wash' ? 'Car Wash Package' : 'Detailing Studio Service'}
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900 leading-tight mt-0.5">
                    {detailService.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailService(null)}
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="px-5 pb-10 pt-4 space-y-4">

            {/* Photo & Video Button */}
            <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-slate-900 shadow-sm">
              <img
                src={detailService.photo}
                alt={detailService.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
              {detailService.video && (
                <button
                  type="button"
                  onClick={() => setActiveVideoModal(detailService)}
                  className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-white/95 hover:bg-white text-slate-900 text-[10px] font-black uppercase tracking-wider flex items-center space-x-1.5 shadow-md backdrop-blur-xs transition-transform active:scale-95 cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-amber-600 text-amber-600" />
                  <span>Watch Process Video</span>
                </button>
              )}
              <div className="absolute top-2.5 left-2.5">
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[9.5px] font-bold flex items-center space-x-1 shadow-xs">
                  <Clock className="w-3 h-3" />
                  <span>{detailService.duration}</span>
                </span>
              </div>
            </div>

            {/* Description / Text Content */}
            <div className="space-y-3">
              <p className="text-xs text-slate-700 font-medium leading-relaxed bg-amber-50/60 p-3 rounded-2xl border border-amber-200/60">
                {detailService.tagline}
              </p>

              {detailService.keyHighlights && detailService.keyHighlights.length > 0 && (
                <div className="space-y-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center space-x-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                    <span>Key Highlights • What Will Be Done</span>
                  </p>
                  <div className="space-y-2 text-xs text-slate-700">
                    {detailService.keyHighlights.map((item, idx) => (
                      <div key={idx} className="flex items-start space-x-2.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 flex-shrink-0" />
                        <span className="text-[11px] font-medium leading-snug">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Booking Action Bar */}
            <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Investment</span>
                <span className="text-base font-black text-amber-700 font-cinzel">{formatINR(detailService.price)}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const s = detailService;
                  setDetailService(null);
                  handleOpenBooking(s);
                }}
                className="bg-amber-600 hover:bg-amber-700 active:scale-95 text-white py-2.5 px-6 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center space-x-2 shadow-md transition-all cursor-pointer"
              >
                <Calendar className="w-4 h-4" />
                <span>Book Appointment</span>
              </button>
            </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* VIDEO MODAL */}
      {activeVideoModal && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900 animate-fadeIn">
          <div className="w-full max-w-2xl bg-slate-900 overflow-hidden space-y-3 p-4">
            <div className="flex items-center justify-between text-white pb-2 border-b border-slate-800">
              <h4 className="text-xs font-bold font-cinzel">{activeVideoModal.title}</h4>
              <button
                type="button"
                onClick={() => setActiveVideoModal(null)}
                className="p-1 rounded-full text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-video bg-black rounded-2xl overflow-hidden">
              <video
                src={activeVideoModal.video}
                controls
                autoPlay
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-[11px] text-slate-400 text-center">
              Official AutoVault Detailing & Car Care Process Demonstration
            </p>
          </div>
        </div>,
        document.body
      )}

      {/* BOOKING APPOINTMENT MODAL (Dedicated Booking Window with Calendar) */}
      {bookingService && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[70] bg-white flex flex-col overflow-hidden animate-fadeIn">
          <div className="w-full h-full bg-white overflow-y-auto no-scrollbar max-w-2xl mx-auto">
            {/* Header */}
            <div className="sticky top-0 z-10 bg-white px-5 pt-5 pb-3 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-slate-900 leading-tight">
                  {bookingService.category === 'car-wash' ? 'Car Wash Appointment' : 'Detailing Studio Appointment'}
                </h3>
                <button
                  type="button"
                  onClick={() => setBookingService(null)}
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="px-5 pb-10 pt-4 space-y-4">

            {/* Compact Service Summary Header */}
            <div className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-2">
              <h4 className="text-xs font-extrabold text-amber-900">{bookingService.title}</h4>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <img
                    src={bookingService.photo}
                    alt={bookingService.title}
                    className="w-12 h-10 object-cover rounded-xl border border-amber-200 flex-shrink-0"
                  />
                  <div>
                    <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-900">
                      <Clock className="w-3.5 h-3.5 text-amber-700" />
                      <span>{bookingService.duration}</span>
                    </div>
                    <p className="text-[10px] text-slate-500">AutoVault Certified Bay</p>
                  </div>
                </div>
                <span className="text-sm font-black text-amber-700">
                  {formatINR(bookingService.price)}
                </span>
              </div>
            </div>

            {bookingSuccess ? (
              <div className="text-center py-6 space-y-3 bg-emerald-50 rounded-2xl border border-emerald-200 p-4">
                <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-sm">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-emerald-950 font-cinzel">Service Appointment Confirmed!</h4>
                  <p className="text-xs text-emerald-800 font-medium mt-1">
                    Booking ID: <strong className="font-mono">{bookingSuccess.id}</strong>
                  </p>
                  <p className="text-xs text-slate-600 mt-2">
                    Our Master Service Concierge has scheduled your slot on <strong>{bookingSuccess.date}</strong> at <strong>{bookingSuccess.time}</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBookingService(null)}
                  className="bg-emerald-700 hover:bg-emerald-800 text-white py-2 px-5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleConfirmBooking} className="space-y-4">
                {/* 1. Service Location / Hub (Selected FIRST) */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center space-x-1">
                    <MapPin className="w-3 h-3 text-amber-600" />
                    <span>1. Select Service Location / Hub</span>
                  </label>
                  <select
                    value={selectedLocation}
                    onChange={(e) => {
                      setSelectedLocation(e.target.value);
                      fetchSlotAvailability();
                    }}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-amber-500 shadow-2xs"
                  >
                    {showrooms && showrooms.length > 0 ? (
                      showrooms.map(s => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))
                    ) : !isDoorstepEnabled ? (
                      <option value="">No Showroom Hubs Available</option>
                    ) : null}
                    {isDoorstepEnabled && (
                      <option value="VIP Doorstep Concierge Van (At Residence / Office)">VIP Doorstep Concierge Van (At Residence / Office)</option>
                    )}
                  </select>
                </div>

                {/* 2. Date Selection with Mini Calendar */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center space-x-1">
                    <Calendar className="w-3 h-3 text-amber-600" />
                    <span>2. Select Appointment Date</span>
                  </label>
                  <MiniCalendarPicker
                    selectedDate={selectedDate}
                    onSelectDate={setSelectedDate}
                  />
                </div>

                {/* 3. Time Slot Selection (Available on that day at selected hub) */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center space-x-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    <span>3. Select Time Slot</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                    {dynamicTimes.map((t) => {
                      const slotInfo = getSlotAvailability(t);
                      const isSelected = selectedTime === t && !slotInfo.isFull;
                      const cleanTime = t.replace(/\s*\([^)]*\)/g, '').trim();

                      return (
                        <button
                          key={t}
                          type="button"
                          disabled={slotInfo.isFull}
                          onClick={() => setSelectedTime(t)}
                          className={`p-2.5 rounded-xl border text-center transition-all ${
                            slotInfo.isFull
                              ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                              : isSelected
                              ? 'bg-amber-500 text-white border-amber-500 shadow-xs cursor-pointer'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50 cursor-pointer'
                          }`}
                        >
                          <p className={`text-xs font-black truncate ${slotInfo.isFull ? 'line-through text-slate-400' : ''}`}>
                            {cleanTime}
                          </p>
                          <p className={`text-[10px] font-bold mt-0.5 truncate ${
                            slotInfo.isFull
                              ? 'text-red-500'
                              : isSelected
                              ? 'text-amber-100'
                              : slotInfo.availableCount === 1
                              ? 'text-amber-600'
                              : 'text-emerald-700'
                          }`}>
                            {slotInfo.label}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Vehicle Details */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center space-x-1">
                    <CarFront className="w-3 h-3 text-amber-600" />
                    <span>4. Your Vehicle (Make & Model)</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={vehicleName}
                    onChange={(e) => setVehicleName(e.target.value)}
                    placeholder="e.g. 2023 Porsche 911 GT3 / Ferrari F8"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* 5. Contact Details */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Your Name
                    </label>
                    <input
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="+91..."
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                {/* Optional Notes */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Special Instructions (Optional)
                  </label>
                  <input
                    type="text"
                    value={bookingNotes}
                    onChange={(e) => setBookingNotes(e.target.value)}
                    placeholder="e.g. Extra care on ceramic coat, matte wrap, interior pet hair..."
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {bookingError && (
                  <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-xl border border-red-200">
                    {bookingError}
                  </p>
                )}

                {/* Confirm Button */}
                <button
                  type="submit"
                  disabled={isSubmitting || getSlotAvailability(selectedTime).isFull}
                  className={`w-full py-3.5 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center space-x-2 transition-all shadow-md ${
                    isSubmitting || getSlotAvailability(selectedTime).isFull
                      ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                      : 'bg-amber-600 hover:bg-amber-700 active:scale-98 text-white cursor-pointer shadow-amber-600/30'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {isSubmitting ? 'Reserving Dedicated Bay...' : `Confirm Service Pass • ${formatINR(bookingService.price)}`}
                  </span>
                </button>
              </form>
            )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
