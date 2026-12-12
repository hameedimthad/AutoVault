import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Video, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  ShieldCheck, 
  Sparkles, 
  Phone, 
  Mail, 
  User, 
  CarFront,
  Headphones,
  Check,
  AlertCircle,
  MapPin
} from 'lucide-react';
import { formatINR, API_BASE_URL } from '../utils/format';
import { getISTUpcomingDates, normalizeDateKey, normalizeTimeKey } from '../utils/istDate';
import MiniCalendarPicker from './MiniCalendarPicker';

export default function VideoTourSchedulerModal({ 
  isOpen, 
  car, 
  showrooms = [],
  onClose, 
  onBookAppointment, 
  currentUser,
  socket
}) {
  const istDates = getISTUpcomingDates(5);
  const [selectedDate, setSelectedDate] = useState(istDates[1]?.value || 'Tomorrow, Nov 17');
  const [selectedTime, setSelectedTime] = useState('10:30 AM');
  const [focusAreas, setFocusAreas] = useState([
    'Engine Cold Start & Sound',
    'Chassis & Paint Inspection'
  ]);
  const [clientName, setClientName] = useState(currentUser?.name || '');
  const [clientPhone, setClientPhone] = useState(currentUser?.phone || '');
  const [clientEmail, setClientEmail] = useState(currentUser?.email || '');
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const [bookingError, setBookingError] = useState('');
  const [availability, setAvailability] = useState(null);

  const targetShowroomId = car?.showroomId;
  const showroomObj = (showrooms && showrooms.length > 0 
    ? (showrooms.find(s => s.id === targetShowroomId) || showrooms.find(s => s.name === car?.location) || showrooms[0])
    : null) || {
    name: car?.location || car?.showroomName || 'Recarz Hyderabad - Jubilee Hills Bespoke Gallery (HQ)',
    city: 'Hyderabad'
  };

  // Dynamic Slot Schedule from Admin
  const [slotSchedule, setSlotSchedule] = useState({
    defaultSlots: ['10:30 AM', '01:00 PM', '02:30 PM', '04:30 PM', '06:00 PM'],
    dayWiseSlots: {}
  });

const fetchVideoSlots = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/video-tour/slots`);
      const data = await res.json();
      if (data.success && data.data) {
        setSlotSchedule(data.data);
      }
    } catch (e) {
      console.warn('Video slots fallback:', e);
    }
  };

  useEffect(() => {
    fetchVideoSlots();
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchVideoSlots();
    }
  }, [isOpen]);

  useEffect(() => {
    if (socket) {
      const handleSlotsUpdated = (updated) => {
        if (updated) setSlotSchedule(updated);
      };
      socket.on('video-tour-slots-updated', handleSlotsUpdated);
      return () => socket.off('video-tour-slots-updated', handleSlotsUpdated);
    }
  }, [socket]);

  useEffect(() => {
    if (currentUser) {
      if (currentUser.name) setClientName(currentUser.name);
      if (currentUser.phone) setClientPhone(currentUser.phone);
      if (currentUser.email) setClientEmail(currentUser.email);
    }
  }, [currentUser]);

  useEffect(() => {
    if (car && isOpen) {
      fetchAvailability();
    }
  }, [car, selectedDate, isOpen]);

  const fetchAvailability = async () => {
    if (!car) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/appointments/availability?carId=${car.id}&showroomId=${car.showroomId || ''}&location=${encodeURIComponent(car.location || '')}`);
      const data = await res.json();
      if (data.success) {
        setAvailability(data);
      }
    } catch (e) {
      console.warn('Availability check fallback');
    }
  };

  const dates = istDates;

  // Derive active day name from selectedDate
  const selectedObj = dates.find(d => d.value === selectedDate);
  const activeDayName = (() => {
    if (selectedObj?.day) return selectedObj.day;
    const v = (selectedDate || '').toLowerCase();
    for (const d of ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']) {
      if (v.includes(d.toLowerCase())) return d;
    }
    if (v.includes('16')) return 'Monday';
    if (v.includes('17')) return 'Tuesday';
    if (v.includes('18')) return 'Wednesday';
    if (v.includes('19')) return 'Thursday';
    if (v.includes('20')) return 'Friday';
    return 'Tuesday';
  })();

  const rawDaySlots = slotSchedule.dayWiseSlots?.[activeDayName];
  const activeSlotsList = (Array.isArray(rawDaySlots) && rawDaySlots.length > 0)
    ? rawDaySlots
    : (slotSchedule.defaultSlots || [
        '10:30 AM',
        '01:00 PM',
        '02:30 PM',
        '04:30 PM',
        '06:00 PM'
      ]);

  const timeSlots = activeSlotsList.map(t => ({ time: t }));

  // Auto-switch away from missing or full slot
  useEffect(() => {
    if (activeSlotsList && activeSlotsList.length > 0) {
      if (!activeSlotsList.includes(selectedTime)) {
        setSelectedTime(activeSlotsList[0]);
      }
    }
  }, [selectedDate, slotSchedule]);

  // Helper to determine slot availability and whether this car is booked
  const getSlotAvailability = (slotTime) => {
    // Strictly preserve 0 if availableDesksCount is 0 (do not fall back to 6 or 1 with ||)
    let totalDesks = 6;
    if (availability?.availableDesksCount !== undefined) {
      totalDesks = Number(availability.availableDesksCount);
    } else if (availability?.maxCapacityPerSlot !== undefined) {
      totalDesks = Number(availability.maxCapacityPerSlot);
    }

    // If all desks are disabled by admin, 0 slots are available everywhere
    if (totalDesks === 0) {
      return {
        isCarBooked: false,
        bookedCount: 0,
        availableCount: 0,
        totalDesks: 0,
        isFull: true,
        label: 'Desks Offline'
      };
    }

    if (!availability || !availability.existingBookings) {
      return { isCarBooked: false, availableCount: totalDesks, isFull: false, label: `${totalDesks} Slots Available` };
    }

    const activeBookings = (availability.existingBookings || []).filter(b => 
      b.status !== 'Cancelled' && b.status !== 'Did Not Happen' && b.status !== 'Completed'
    );

    // Normalize comparison values
    const targetCarId = car?.id;
    const targetCarModel = (car?.model || '').toLowerCase();
    const selDateKey = normalizeDateKey(selectedDate);
    const selTimeKey = normalizeTimeKey(slotTime);

    // Single physical car mutual exclusion: check if this car is booked for ANY service (video or test drive) on this date & time
    const carConflict = activeBookings.find(b => {
      const isThisCar = b.carId === targetCarId || (b.carTitle && targetCarModel && b.carTitle.toLowerCase().includes(targetCarModel));
      if (!isThisCar) return false;

      const bDateKey = normalizeDateKey(b.preferredTime || b.preferredDate);
      const bTimeKey = normalizeTimeKey(b.preferredTime);

      return bDateKey === selDateKey && bTimeKey === selTimeKey;
    });

    const isCarBooked = Boolean(carConflict);

    // Count total bookings for this slot across all desks
    const slotBookings = activeBookings.filter(b => {
      const bDateKey = normalizeDateKey(b.preferredTime || b.preferredDate);
      const bTimeKey = normalizeTimeKey(b.preferredTime);
      return bDateKey === selDateKey && bTimeKey === selTimeKey;
    });

    const bookedCount = slotBookings.length;
    const availableCount = Math.max(0, totalDesks - bookedCount);
    const isFull = availableCount === 0 || isCarBooked;

    let label = `${availableCount} Available`;
    if (isCarBooked) {
      label = 'Car Booked';
    } else if (availableCount === 0) {
      label = 'Fully Booked';
    } else if (availableCount === 1) {
      label = '1 Slot Left';
    }

    return {
      isCarBooked,
      bookedCount,
      availableCount,
      totalDesks,
      isFull,
      label
    };
  };

  // Auto-switch away from booked slot
  useEffect(() => {
    if (!availability) return;
    const currentStatus = getSlotAvailability(selectedTime);
    if (currentStatus.isCarBooked || currentStatus.availableCount === 0) {
      const firstAvail = timeSlots.find(s => {
        const st = getSlotAvailability(s.time);
        return !st.isCarBooked && st.availableCount > 0;
      });
      if (firstAvail) {
        setSelectedTime(firstAvail.time);
      }
    }
  }, [selectedDate, car, availability]);

  const focusOptions = [
    'Engine Cold Start & Sound',
    'Chassis & Paint Inspection',
    'Interior Leather & Cockpit',
    'Exhaust Note & Revs',
    'Infotainment & Diagnostics',
    'Underbody & Carbon Package'
  ];

  const toggleFocus = (item) => {
    if (focusAreas.includes(item)) {
      setFocusAreas(focusAreas.filter(f => f !== item));
    } else {
      setFocusAreas([...focusAreas, item]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!clientName || !clientPhone) {
      setBookingError('Please provide your name and phone number');
      return;
    }
    if (isSubmittingRef.current || submitting) return;
    isSubmittingRef.current = true;
    setSubmitting(true);
    setBookingError('');

    const appointmentData = {
      carId: car.id,
      carTitle: `${car.year} ${car.make} ${car.model}`,
      customerName: clientName,
      customerEmail: clientEmail,
      customerPhone: clientPhone,
      type: '1-on-1 Video Walkaround Appointment',
      preferredTime: `${selectedDate} at ${selectedTime}`,
      message: `Requested video walkaround. Focus areas: ${focusAreas.join(', ')}`,
      focusAreas: focusAreas,
      location: car.location || 'AutoVault Mumbai - BKC Flagship Pavilion',
      showroomId: car.showroomId || 'showroom-001',
      showroomName: car.showroomName || car.location || 'AutoVault Flagship Pavilion'
    };

    try {
      if (onBookAppointment) {
        onBookAppointment(appointmentData);
      } else {
        await fetch(`${API_BASE_URL}/api/inquiries`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(appointmentData)
        });
      }

      setConfirmedBooking(appointmentData);
      setBookingSuccess(true);
    } catch (err) {
      console.error('Booking failed:', err);
      setBookingError('Unable to reserve appointment. Please try again.');
    } finally {
      setSubmitting(false);
      setTimeout(() => { isSubmittingRef.current = false; }, 800);
    }
  };

  if (!isOpen || !car) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 shadow-2xl max-h-[90vh] overflow-y-auto no-scrollbar">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white rounded-t-3xl sm:rounded-t-3xl px-6 pt-6 pb-3 border-b border-slate-100">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900">
              Schedule 1-on-1 Video Tour
            </h3>
            <button
              type="button"
              onClick={() => {
                setBookingSuccess(false);
                onClose();
              }}
              className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="px-6 pb-6 pt-4 space-y-5">

        {bookingSuccess ? (
          <div className="text-center py-8 space-y-4 animate-fadeIn">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border-2 border-emerald-500 shadow-lg">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h4 className="text-lg font-bold text-slate-900 font-cinzel">
                Video Appointment Reserved!
              </h4>
              <p className="text-xs text-slate-600 font-medium max-w-sm mx-auto mt-1">
                Your private 1-on-1 session for the <strong className="text-slate-900">{car.year} {car.make} {car.model}</strong> has been routed to our Lead Appraiser Desk.
              </p>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-left space-y-2 max-w-sm mx-auto text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-bold">Scheduled Time:</span>
                <span className="text-slate-900 font-extrabold">{confirmedBooking?.preferredTime}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-bold">Client:</span>
                <span className="text-slate-900 font-bold">{confirmedBooking?.customerName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-bold">Desk Channel:</span>
                <span className="text-emerald-700 font-bold">Encrypted WebRTC Studio</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setBookingSuccess(false);
                onClose();
              }}
              className="w-full py-3 rounded-xl bg-slate-900 text-white text-xs font-bold uppercase tracking-wider hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Done & Return to Vehicle
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* LOCKED / FIXED: SHOWROOM HUB LOCATION & VEHICLE */}
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/90 space-y-2.5">
              {/* Showroom Hub (Fixed) */}
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  SHOWROOM HUB LOCATION
                </span>
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200">
                  <MapPin className="w-4 h-4 text-red-600 flex-shrink-0" />
                  <span className="truncate">{showroomObj?.name || car?.location || 'Recarz Flagship Showroom Hub'}</span>
                </div>
              </div>

              {/* Selected Vehicle Card */}
              <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-slate-200">
                <div className="flex items-center space-x-2.5 min-w-0">
                  <img
                    src={car.images?.[0] || 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=80'}
                    alt={car.model}
                    className="w-14 h-10 object-cover rounded-lg border border-slate-200 flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-slate-900 truncate">
                      {car.year} {car.make} {car.model}
                    </h4>
                    <p className="text-xs font-extrabold text-amber-700">
                      {formatINR(car.price)}
                    </p>
                  </div>
                </div>
                <div className="flex-shrink-0 ml-2">
                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>Available</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Step 1: Select Date */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center space-x-1.5">
                <Calendar className="w-3.5 h-3.5 text-amber-600" />
                <span>1. Select Date</span>
              </label>
              <MiniCalendarPicker
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
              />
            </div>

            {/* Step 2: Time Slots */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center space-x-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>2. Select Time Window</span>
              </label>
              <div className="grid grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                {timeSlots.map((slot) => {
                  const slotInfo = getSlotAvailability(slot.time);
                  const isSelected = selectedTime === slot.time && !slotInfo.isCarBooked && !slotInfo.isFull;

                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={slotInfo.isCarBooked || slotInfo.isFull}
                      onClick={() => setSelectedTime(slot.time)}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        slotInfo.isCarBooked || slotInfo.isFull
                          ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                          : isSelected
                          ? 'bg-amber-500 text-white border-amber-500 shadow-xs cursor-pointer'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50 cursor-pointer'
                      }`}
                    >
                      <p className={`text-xs font-black truncate ${slotInfo.isCarBooked ? 'line-through decoration-slate-400 text-slate-400' : ''}`}>
                        {slot.time}
                      </p>
                      <p className={`text-[10px] font-bold mt-0.5 truncate ${
                        slotInfo.isCarBooked
                          ? 'text-red-500'
                          : slotInfo.isFull
                          ? 'text-red-400'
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

            {/* Step 3: Focus Areas */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>3. Specific Focus Areas for Caller</span>
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {focusOptions.map((opt) => {
                  const isChecked = focusAreas.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleFocus(opt)}
                      className={`p-2 rounded-xl border text-left text-[11px] font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                        isChecked
                          ? 'bg-amber-50 text-amber-900 border-amber-300'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className={`w-3.5 h-3.5 rounded flex items-center justify-center flex-shrink-0 ${
                        isChecked ? 'bg-amber-600 text-white' : 'border border-slate-300'
                      }`}>
                        {isChecked && <Check className="w-2.5 h-2.5" />}
                      </div>
                      <span className="truncate">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 4: VIP Client Details */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400">Client Name</label>
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full mt-0.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500"
                    placeholder="Full Name"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400">Phone (for Call Dispatch)</label>
                  <input
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    className="w-full mt-0.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500"
                    placeholder="+91..."
                    required
                  />
                </div>
              </div>
            </div>

            {bookingError && (
              <p className="text-xs text-red-600 font-bold bg-red-50 p-2.5 rounded-xl border border-red-200">
                {bookingError}
              </p>
            )}

            {/* Confirm Submit Button */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-500 text-white text-xs font-black uppercase tracking-widest flex items-center justify-center space-x-2 shadow-lg shadow-red-600/30 active:scale-98 transition-all cursor-pointer"
            >
              <Video className="w-4 h-4" />
              <span>{submitting ? 'Reserving Desk Slot...' : 'Confirm Video Appointment'}</span>
            </button>
          </form>
        )}
        </div>
      </div>
    </div>
  );
}
