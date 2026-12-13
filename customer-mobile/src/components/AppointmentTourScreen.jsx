import React, { useState, useEffect } from 'react';
import { 
  Video, 
  Calendar, 
  Clock, 
  CarFront, 
  CheckCircle2, 
  ShieldCheck, 
  Sparkles, 
  ArrowRight,
  Flame,
  Phone,
  Mail,
  User,
  ChevronRight,
  Building2
} from 'lucide-react';
import { formatINR, API_BASE_URL } from '../utils/format';
import { getISTUpcomingDates } from '../utils/istDate';

export default function AppointmentTourScreen({ cars, onStartLiveTour, onBookAppointment, currentUser }) {
  const istUpcomingDates = getISTUpcomingDates(5);
  // Only cars with enableVideoCalling enabled by admin
  const videoEligibleCars = cars.filter(c => c.enableVideoCalling !== false);
  const displayCars = videoEligibleCars.length > 0 ? videoEligibleCars : cars;

  const [selectedCarId, setSelectedCarId] = useState(displayCars[0]?.id || 'car-001');
  const [selectedDate, setSelectedDate] = useState(istUpcomingDates[1]?.value || 'Tomorrow, Nov 17');
  const [selectedTime, setSelectedTime] = useState('02:30 PM');
  const [focusAreas, setFocusAreas] = useState([
    'Engine Cold Start & Sound',
    'Chassis & Paint Inspection'
  ]);
  const [clientName, setClientName] = useState(currentUser?.name || '');
  const [clientPhone, setClientPhone] = useState(currentUser?.phone || '');
  const [clientEmail, setClientEmail] = useState(currentUser?.email || '');

  useEffect(() => {
    if (currentUser?.name) setClientName(currentUser.name);
    if (currentUser?.phone) setClientPhone(currentUser.phone);
    if (currentUser?.email) setClientEmail(currentUser.email);
  }, [currentUser]);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [bookingError, setBookingError] = useState('');
  const [availability, setAvailability] = useState(null);

useEffect(() => {
    fetchAvailability();
  }, [selectedCarId, selectedDate]);

  const fetchAvailability = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/appointments/availability?carId=${selectedCarId}`);
      const data = await res.json();
      if (data.success) {
        setAvailability(data);
      }
    } catch (err) {
      console.error('Failed to fetch availability:', err);
    }
  };

  const availableDates = istUpcomingDates;

  const availableTimes = [
    '10:30 AM',
    '12:00 PM',
    '02:30 PM',
    '04:00 PM',
    '05:30 PM',
    '07:00 PM'
  ];

  const availableFocusAreas = [
    { id: 'Engine Cold Start & Sound', icon: '🔥', label: 'Engine Cold Start & Exhaust Sound' },
    { id: 'Chassis & Paint Inspection', icon: '🛡️', label: '150-Point Paint & PPF Condition' },
    { id: 'Cockpit & Leather Trim', icon: '💎', label: 'Cockpit, Carbon & Leather Trim' },
    { id: 'Electronics & Infotainment', icon: '⚡', label: 'Digital Clusters & Telemetry' }
  ];

  const selectedCar = displayCars.find(c => c.id === selectedCarId) || displayCars[0];

  const toggleFocusArea = (id) => {
    setFocusAreas(prev => 
      prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
    );
  };

  const handleBook = async (e) => {
    e.preventDefault();
    const newAppointment = {
      carId: selectedCar.id,
      carTitle: `${selectedCar.year} ${selectedCar.make} ${selectedCar.model}`,
      customerName: clientName,
      customerEmail: clientEmail,
      customerPhone: clientPhone,
      type: '1-on-1 Video Walkaround Appointment',
      preferredTime: `${selectedDate} at ${selectedTime}`,
      message: `Requested video walkaround. Focus areas: ${focusAreas.join(', ')}`
    };

    if (onBookAppointment) {
      await onBookAppointment(newAppointment);
    }

    setConfirmedBooking(newAppointment);
    setBookingSuccess(true);
  };

  return (
    <div className="pb-24 bg-white min-h-screen px-2.5 sm:px-5 pt-3 sm:pt-4 space-y-5 sm:space-y-6">
      {/* INSTANT LIVE VIDEO TOUR LUXURY CARD (Addresses "make the button more beautiful") */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-black text-white p-6 border border-amber-500/30 shadow-2xl space-y-4">
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none"></div>

        <div className="flex items-center justify-between">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-extrabold uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>VIP Live Video Studio</span>
          </div>
          <span className="flex items-center space-x-1 text-[10px] text-emerald-400 font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            <span>Concierge Ready</span>
          </span>
        </div>

        <div className="space-y-1">
          <h2 className="text-xl font-extrabold font-cinzel tracking-wide text-white leading-tight">
            1-on-1 Virtual Walkaround
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed font-medium">
            Connect directly with our master concierge for an uninterrupted private tour of any vehicle in our showroom.
          </p>
        </div>

        {/* ULTRA-LUXURIOUS GLOWING GOLD BUTTON */}
        <button
          type="button"
          onClick={() => onStartLiveTour(selectedCar)}
          className="w-full relative group overflow-hidden rounded-2xl p-[1px] shadow-[0_10px_25px_rgba(245,158,11,0.35)] hover:shadow-[0_15px_35px_rgba(245,158,11,0.5)] transition-all hover:scale-[1.01] active:scale-[0.98] cursor-pointer"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 rounded-2xl" />
          <div className="relative px-6 py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 flex items-center justify-center space-x-2 text-slate-950 font-black text-xs uppercase tracking-widest font-cinzel">
            <Video className="w-4 h-4 text-slate-950 animate-pulse" />
            <span>Start Live Video Session Now</span>
            <ArrowRight className="w-4 h-4 text-slate-950 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>
      </div>

      {/* Confirmed Booking Banner (if already booked or success) */}
      {confirmedBooking && (
        <div className="p-5 rounded-3xl bg-emerald-50 border border-emerald-300 shadow-sm space-y-3.5 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span className="text-xs font-bold text-emerald-900 uppercase tracking-wider font-cinzel">
                Appointment Arranged
              </span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-200/70 text-emerald-800 text-[10px] font-bold">
              Confirmed
            </span>
          </div>

          <div className="flex items-center space-x-3.5 pt-1">
            <img
              src={selectedCar.images[0]}
              alt={selectedCar.model}
              className="w-16 h-12 object-cover rounded-xl border border-emerald-200"
            />
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                {confirmedBooking.carTitle}
              </h4>
              <p className="text-xs text-emerald-800 font-semibold mt-0.5">
                📅 {confirmedBooking.preferredTime}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-slate-600 font-medium">
            Concierge Director Alexander Drake is assigned to your session. When ready, tap below to enter the live room:
          </p>

          <button
            onClick={() => onStartLiveTour(selectedCar)}
            className="w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-700 text-white py-3.5 px-6 rounded-2xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-emerald-600/25 transition-all transform active:scale-98 cursor-pointer"
          >
            <Video className="w-4 h-4 animate-pulse" />
            <span>Join 1-on-1 Video Session Now</span>
          </button>
        </div>
      )}

      {/* SCHEDULE PRIVATE WALKAROUND SECTION */}
      <div className="pt-2">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 font-cinzel">
              Or Schedule VIP Private Appointment
            </h3>
            <p className="text-[11px] text-slate-500 font-medium">
              Pick date, time slot, and vehicle for a scheduled concierge walkthrough
            </p>
          </div>
          <Calendar className="w-4 h-4 text-amber-600" />
        </div>
      </div>

      {/* Booking Form */}
      <form onSubmit={handleBook} className="space-y-6">
        {/* STEP 1: SELECT CAR */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
              <CarFront className="w-4 h-4 text-amber-600" />
              <span>1. Select Vehicle to Inspect</span>
            </h3>
            <span className="text-[11px] text-amber-700 font-bold">{displayCars.length} Available</span>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {displayCars.map((car) => {
              const isSelected = selectedCarId === car.id;
              return (
                <div
                  key={car.id}
                  onClick={() => setSelectedCarId(car.id)}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-2xs ${
                    isSelected
                      ? 'bg-amber-50/80 border-amber-400 ring-2 ring-amber-400/20 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center space-x-3.5">
                    <img
                      src={car.images[0]}
                      alt={car.model}
                      className="w-16 h-12 object-cover rounded-xl border border-slate-200"
                    />
                    <div>
                      <p className="text-[10px] text-amber-700 font-bold uppercase">{car.year} • {car.make}</p>
                      <h4 className="text-sm font-bold text-slate-900 font-cinzel leading-tight">{car.model}</h4>
                      <p className="text-xs font-extrabold text-amber-600 mt-0.5">
                        {formatINR(car.price)} <span className="text-[10px] text-slate-400 font-semibold">• {car.horsepower} HP</span>
                      </p>
                    </div>
                  </div>

                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                    isSelected ? 'border-amber-600 bg-amber-600' : 'border-slate-300'
                  }`}>
                    {isSelected && <div className="w-2 h-2 rounded-full bg-white"></div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* STEP 2: SELECT DATE */}
        <div className="space-y-3">
          <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
            <Calendar className="w-4 h-4 text-amber-600" />
            <span>2. Select Appointment Date</span>
          </h3>

          <div className="flex space-x-2 overflow-x-auto no-scrollbar pb-1">
            {availableDates.map((d, idx) => {
              const isSelected = selectedDate === d.value;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedDate(d.value)}
                  className={`p-3 rounded-2xl border text-center flex-shrink-0 min-w-[85px] transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-500/20'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 shadow-2xs'
                  }`}
                >
                  <p className={`text-[10px] font-bold uppercase ${isSelected ? 'text-amber-100' : 'text-slate-400'}`}>
                    {d.label}
                  </p>
                  <p className="text-sm font-extrabold mt-0.5 font-cinzel">{d.date}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* STEP 3: SELECT TIME SLOT */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>3. Select Preferred Time Slot</span>
            </h3>
            <span className="text-[10px] text-slate-500 font-semibold">
              Max {availability?.maxCapacityPerSlot || 6} Simultaneous Desks
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {availableTimes.map((t, idx) => {
              const isSelected = selectedTime === t;
              const slotString = `${selectedDate} at ${t}`;
              const isCarBooked = availability?.existingBookings?.some(b => 
                b.carId === selectedCarId && 
                b.preferredTime?.toLowerCase().trim() === slotString.toLowerCase().trim()
              );
              const slotCount = availability?.existingBookings?.filter(b => 
                b.preferredTime?.toLowerCase().trim() === slotString.toLowerCase().trim()
              ).length || 0;
              const isFull = slotCount >= (availability?.maxCapacityPerSlot || 6);
              const isDisabled = isCarBooked || isFull;

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    if (!isDisabled) {
                      setSelectedTime(t);
                      setBookingError('');
                    }
                  }}
                  className={`py-2 px-2 rounded-xl border text-center transition-all ${
                    isDisabled
                      ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                      : isSelected
                      ? 'bg-amber-500 text-white border-amber-500 shadow-sm cursor-pointer'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 shadow-2xs cursor-pointer'
                  }`}
                >
                  <span className="text-xs font-bold block">{t}</span>
                  {isCarBooked ? (
                    <span className="text-[8px] font-bold text-red-500 uppercase block mt-0.5">Car In Demo</span>
                  ) : isFull ? (
                    <span className="text-[8px] font-bold text-amber-700 uppercase block mt-0.5">Desks Full</span>
                  ) : (
                    <span className={`text-[8px] font-bold uppercase block mt-0.5 ${isSelected ? 'text-amber-100' : 'text-emerald-600'}`}>
                      Available
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {bookingError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {bookingError}
            </div>
          )}
        </div>

        {/* STEP 4: INSPECTION FOCUS AREAS */}
        <div className="space-y-3">
          <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
            <ShieldCheck className="w-4 h-4 text-amber-600" />
            <span>4. Key Inspection Focus Areas</span>
          </h3>

          <div className="grid grid-cols-1 gap-2">
            {availableFocusAreas.map((area) => {
              const isChecked = focusAreas.includes(area.id);
              return (
                <div
                  key={area.id}
                  onClick={() => toggleFocusArea(area.id)}
                  className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                    isChecked
                      ? 'bg-amber-50/70 border-amber-300 text-amber-900 shadow-2xs'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <span>{area.icon}</span>
                    <span>{area.label}</span>
                  </div>
                  <CheckCircle2 className={`w-4 h-4 ${isChecked ? 'text-amber-600' : 'text-slate-300'}`} />
                </div>
              );
            })}
          </div>
        </div>

        {/* STEP 5: CLIENT DETAILS */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-2xs">
          <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider font-cinzel">
            Client Consultation Info
          </h4>
          <div className="space-y-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Full Name</label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:bg-white focus:border-amber-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Phone / WhatsApp</label>
                <input
                  type="text"
                  required
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:bg-white focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:bg-white focus:border-amber-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* LUXURY CONFIRMATION BUTTON */}
        <div className="pt-2">
          <button
            type="submit"
            className="w-full bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 text-white py-4 px-6 rounded-2xl text-xs font-extrabold uppercase tracking-widest flex items-center justify-center space-x-2.5 shadow-[0_10px_30px_rgba(217,119,6,0.3)] hover:shadow-[0_14px_35px_rgba(217,119,6,0.4)] active:scale-98 transition-all cursor-pointer"
          >
            <Calendar className="w-4 h-4" />
            <span>Confirm Video Walkaround Appointment</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
