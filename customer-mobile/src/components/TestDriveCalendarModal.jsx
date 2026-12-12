import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  X, 
  Calendar, 
  Clock, 
  MapPin, 
  CheckCircle2, 
  CarFront, 
  Sparkles, 
  ShieldCheck, 
  ArrowRight,
  Phone,
  Mail,
  User,
  Building2
} from 'lucide-react';
import { formatINR, API_BASE_URL } from '../utils/format';
import { getISTUpcomingDates, normalizeDateKey, normalizeTimeKey } from '../utils/istDate';
import MiniCalendarPicker from './MiniCalendarPicker';

export default function TestDriveCalendarModal({ 
  isOpen, 
  car, 
  cars = [], 
  showrooms = [], 
  onClose, 
  onConfirmBooking, 
  onBookTestDrive,
  currentUser,
  socket
}) {
  const istUpcomingDates = getISTUpcomingDates(6);
// 1. Showroom selection (Step 1)
  const defaultShowroomId = car?.showroomId || showrooms[0]?.id || 'showroom-001';
  const [selectedShowroomId, setSelectedShowroomId] = useState(defaultShowroomId);

  // Cars filtered strictly to the selected showroom (Step 2)
  const carsInShowroom = cars.filter(c => c.showroomId === selectedShowroomId);
  const eligibleCars = carsInShowroom.length > 0 ? carsInShowroom : cars;

  // 2. Vehicle selection (Step 2)
  const [selectedCarId, setSelectedCarId] = useState(car?.id || eligibleCars[0]?.id || 'car-001');

  // 3. Calendar Date (Step 3) - IST Generated
  const [selectedDate, setSelectedDate] = useState(istUpcomingDates[1]?.value || 'Tomorrow, Nov 17');
  const isSubmittingRef = useRef(false);

  // Dynamic Slot Schedule from Admin
  const [slotSchedule, setSlotSchedule] = useState({
    defaultSlots: ['10:00 AM', '11:30 AM', '02:00 PM', '03:30 PM', '05:00 PM', '06:30 PM'],
    dayWiseSlots: {}
  });
  const [availability, setAvailability] = useState(null);

  const fetchSlots = () => {
    fetch(`${API_BASE_URL}/api/appointments/slots`)
      .then(r => r.json())
      .then(d => {
        if (d.success && d.data) setSlotSchedule(d.data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchSlots();
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchSlots();
      fetch(`${API_BASE_URL}/api/appointments/availability`)
        .then(r => r.json())
        .then(d => {
          if (d.success) setAvailability(d);
        })
        .catch(() => {});
    }
  }, [isOpen, selectedDate]);

  useEffect(() => {
    if (socket) {
      const handleSlotsUpdated = (updated) => {
        setSlotSchedule(updated);
      };
      socket.on('test-drive-slots-updated', handleSlotsUpdated);
      return () => socket.off('test-drive-slots-updated', handleSlotsUpdated);
    }
  }, [socket]);

  // 4. Time Slot (Step 4)
  const [selectedTime, setSelectedTime] = useState('11:00 AM');

  // 5. Client Name & Phone (Step 5)
  const [clientName, setClientName] = useState(currentUser?.name || '');
  const [clientPhone, setClientPhone] = useState(currentUser?.phone || '');
  const [clientEmail, setClientEmail] = useState(currentUser?.email || '');

  useEffect(() => {
    if (currentUser?.name) setClientName(currentUser.name);
    if (currentUser?.phone) setClientPhone(currentUser.phone);
    if (currentUser?.email) setClientEmail(currentUser.email);
  }, [currentUser]);

  // Experience Type
  const [visitType, setVisitType] = useState('Showroom Physical Test Drive');
  const [bookingSuccess, setBookingSuccess] = useState(false);

  // Sync when modal opens or car changes
  useEffect(() => {
    if (car) {
      if (car.showroomId) {
        setSelectedShowroomId(car.showroomId);
      }
      setSelectedCarId(car.id);
    }
  }, [car, isOpen]);

  // When showroom changes, auto-select a car in that showroom if current car is not in it
  const handleShowroomChange = (newShowroomId) => {
    setSelectedShowroomId(newShowroomId);
    const inNewShowroom = cars.filter(c => c.showroomId === newShowroomId);
    if (inNewShowroom.length > 0) {
      const match = inNewShowroom.find(c => c.id === selectedCarId);
      if (!match) {
        setSelectedCarId(inNewShowroom[0].id);
      }
    }
  };

  const currentCar = cars.find(c => c.id === selectedCarId) || eligibleCars[0] || car || {
    id: 'car-001',
    make: 'AutoVault',
    model: 'Bespoke Fleet',
    year: 2024,
    price: 24800000,
    images: ['https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=80']
  };

  const selectedShowroomObj = (showrooms && showrooms.length > 0 ? showrooms.find(s => s.id === selectedShowroomId) || showrooms[0] : null) || {
    name: 'AutoVault Mumbai - BKC Flagship Pavilion',
    city: 'Mumbai'
  };

  const availableDates = istUpcomingDates;

  // Plain evaluations — all hooks executed unconditionally above
  const selectedObj = availableDates.find(d => d.value === selectedDate);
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
  const availableTimes = (Array.isArray(rawDaySlots) && rawDaySlots.length > 0)
    ? rawDaySlots
    : (Array.isArray(slotSchedule.dayWiseSlots?.['Tuesday']) && slotSchedule.dayWiseSlots['Tuesday'].length > 0
        ? slotSchedule.dayWiseSlots['Tuesday']
        : (slotSchedule.defaultSlots || [
            '10:00 AM',
            '10:30 AM',
            '11:00 AM',
            '11:30 AM',
            '12:00 PM',
            '12:30 PM',
            '02:00 PM',
            '02:30 PM',
            '03:00 PM',
            '03:30 PM',
            '04:00 PM',
            '04:30 PM',
            '05:00 PM',
            '05:30 PM',
            '06:00 PM',
            '06:30 PM'
          ]));

  if (!isOpen) return null;

  // Check if current car is booked for this slot
  const getSlotAvailability = (slotTime) => {
    const totalCapacity = availability?.availableDesksCount !== undefined 
      ? Number(availability.availableDesksCount) 
      : (availability?.maxCapacityPerSlot !== undefined ? Number(availability.maxCapacityPerSlot) : 6);

    if (totalCapacity === 0) {
      return { isCarBooked: false, availableCount: 0, isFull: true, label: 'Desks Offline' };
    }

    if (!availability || !availability.existingBookings) {
      return { isCarBooked: false, availableCount: totalCapacity, isFull: false, label: `${totalCapacity} Available` };
    }

    const activeBookings = (availability.existingBookings || []).filter(b => 
      b.status !== 'Cancelled' && b.status !== 'Did Not Happen' && b.status !== 'Completed'
    );

    const targetCarId = currentCar?.id;
    const targetCarModel = (currentCar?.model || '').toLowerCase();
    const selDateKey = normalizeDateKey(selectedDate);
    const selTimeKey = normalizeTimeKey(slotTime);

    // Single physical car mutual exclusion: check if car has ANY active booking (video tour or test drive) on this date & time
    const carConflict = activeBookings.find(b => {
      const isThisCar = b.carId === targetCarId || (b.carTitle && targetCarModel && b.carTitle.toLowerCase().includes(targetCarModel));
      if (!isThisCar) return false;

      const bDateKey = normalizeDateKey(b.preferredTime || b.preferredDate);
      const bTimeKey = normalizeTimeKey(b.preferredTime);

      return bDateKey === selDateKey && bTimeKey === selTimeKey;
    });

    const isCarBooked = Boolean(carConflict);

    // Slot desk capacity check
    const slotBookings = activeBookings.filter(b => {
      const bDateKey = normalizeDateKey(b.preferredTime || b.preferredDate);
      const bTimeKey = normalizeTimeKey(b.preferredTime);
      return bDateKey === selDateKey && bTimeKey === selTimeKey;
    });

    const bookedCount = slotBookings.length;
    const availableCount = Math.max(0, totalCapacity - bookedCount);
    const isFull = availableCount === 0 || isCarBooked;

    let label = `${availableCount} Available`;
    if (isCarBooked) {
      label = 'Car Booked';
    } else if (availableCount === 0) {
      label = 'Fully Booked';
    } else if (availableCount === 1) {
      label = '1 Slot Left';
    }

    return { isCarBooked, availableCount, isFull, label };
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    const showroomLabel = selectedShowroomObj ? `${selectedShowroomObj.name}, ${selectedShowroomObj.city}` : 'AutoVault Flagship';
    const booking = {
      carId: currentCar?.id || 'car-001',
      carTitle: `${currentCar?.year || 2024} ${currentCar?.make || 'AutoVault'} ${currentCar?.model || 'Fleet'}`,
      customerName: clientName,
      customerEmail: clientEmail,
      customerPhone: clientPhone,
      type: visitType,
      preferredTime: `${selectedDate} at ${selectedTime}`,
      location: showroomLabel,
      showroomId: selectedShowroomId,
      message: `Booked ${visitType} for ${currentCar?.make} ${currentCar?.model} at ${showroomLabel}.`
    };

    if (onConfirmBooking) {
      onConfirmBooking(booking);
    } else if (onBookTestDrive) {
      onBookTestDrive(booking);
    }
    setBookingSuccess(true);
    setTimeout(() => {
      setBookingSuccess(false);
      onClose();
      isSubmittingRef.current = false;
    }, 2200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90vh] overflow-y-auto no-scrollbar">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white rounded-t-3xl px-6 pt-6 pb-3 border-b border-slate-100">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900">Book Test Drive & Inspection</h3>
            <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 font-bold text-xl cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="px-6 pb-6 pt-4 space-y-5">

        {bookingSuccess ? (
          <div className="text-center py-10 space-y-3.5">
            <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center mx-auto border border-emerald-300">
              <CheckCircle2 className="w-8 h-8 text-emerald-600" />
            </div>
            <h4 className="text-base font-bold text-slate-900 font-cinzel">Booking Confirmed & Synchronized</h4>
            <p className="text-xs text-slate-600 font-medium max-w-xs mx-auto">
              Your test drive for <span className="font-bold text-slate-900">{currentCar.year} {currentCar.make} {currentCar.model}</span> at <strong className="text-amber-800">{selectedShowroomObj?.name}</strong> has been confirmed for {selectedDate} at {selectedTime}.
            </p>
            <p className="text-[11px] text-amber-700 font-bold bg-amber-50 p-2 rounded-xl border border-amber-200">
              Details saved to your "Concierge" tab with active showroom pass.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* LOCKED / FIXED: SHOWROOM HUB & VEHICLE (User cannot change) */}
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/90 space-y-2.5">
              {/* Showroom Hub (Fixed) */}
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Showroom Hub Location
                </span>
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200">
                  <MapPin className="w-4 h-4 text-red-600 flex-shrink-0" />
                  <span className="truncate">
                    {selectedShowroomObj?.name || 'AutoVault Mumbai - BKC Flagship Pavilion'}
                  </span>
                </div>
              </div>

              {/* Selected Vehicle (Fixed) */}
              <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-slate-200">
                <div className="flex items-center space-x-2.5 min-w-0">
                  <img
                    src={currentCar.images?.[0] || 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80'}
                    alt={currentCar.model}
                    className="w-14 h-10 object-cover rounded-xl border border-slate-200 flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 truncate">
                      {currentCar.year} {currentCar.make} {currentCar.model}
                    </p>
                    <p className="text-[11px] text-amber-700 font-extrabold">{formatINR(currentCar.price)}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-1 text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 flex-shrink-0 ml-2">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  <span>Available</span>
                </div>
              </div>
            </div>

            {/* STEP 1: SELECT CALENDAR DATE */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center space-x-1">
                <Calendar className="w-3.5 h-3.5 text-amber-600" />
                <span>1. Select Calendar Date</span>
              </label>
              <MiniCalendarPicker
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
              />
            </div>

            {/* STEP 2: SELECT TIME SLOT */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>2. Select Time Slot</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {availableTimes.map((t, idx) => {
                  const slotInfo = getSlotAvailability(t);
                  const isSelected = selectedTime === t && !slotInfo.isCarBooked && !slotInfo.isFull;

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={slotInfo.isCarBooked || slotInfo.isFull}
                      onClick={() => setSelectedTime(t)}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        slotInfo.isCarBooked || slotInfo.isFull
                          ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                          : isSelected
                          ? 'bg-amber-500 text-white border-amber-500 shadow-xs cursor-pointer'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50 cursor-pointer'
                      }`}
                    >
                      <p className={`text-xs font-black truncate ${slotInfo.isCarBooked ? 'line-through text-slate-400' : ''}`}>{t}</p>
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

            {/* Experience Type Pills */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Appointment Experience
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'Showroom Physical Test Drive', label: '🏎️ Showroom Test Drive' },
                  { id: 'Technical 150-Point Inspection', label: '🔍 Physical Inspection' }
                ].map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setVisitType(item.id)}
                    className={`py-2 px-3 rounded-xl border text-[11px] font-bold text-center transition-all cursor-pointer ${
                      visitType === item.id
                        ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* STEP 5: NAME AND PHONE (Requested: Name and Phone fifth) */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  5. Your Name *
                </label>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="e.g. Julian Vance"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:bg-white focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  Phone / WhatsApp *
                </label>
                <input
                  type="text"
                  required
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="+91 98201 44820"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:bg-white focus:border-amber-500"
                />
              </div>
            </div>

            {/* Gorgeous Booking Action Button */}
            <button
              type="submit"
              className="w-full bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 text-white py-3.5 px-6 rounded-2xl text-xs font-extrabold uppercase tracking-widest flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/25 transition-all active:scale-98 cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
              <span>Confirm Calendar Test Drive</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
        </div>
      </div>
    </div>
  );
}