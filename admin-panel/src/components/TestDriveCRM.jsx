import React, { useState, useEffect, useMemo } from 'react';
import { 
  CarFront, 
  Calendar, 
  Clock, 
  MapPin, 
  Phone, 
  Mail, 
  Search, 
  CheckCircle2, 
  AlertCircle, 
  Filter,
  Check,
  User,
  ArrowUpRight,
  Trash2,
  X,
  RotateCcw,
  Plus,
  SlidersHorizontal,
  Building2
} from 'lucide-react';
import { formatINR, API_BASE_URL } from '../utils/format';

export default function TestDriveCRM({ 
  inquiries = [], 
  cars = [], 
  showrooms = [], 
  onUpdateInquiryStatus 
}) {
const [filterStatus, setFilterStatus] = useState('all');
  const [selectedShowroomFilter, setSelectedShowroomFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSlotModalOpen, setIsSlotModalOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [startTime, setStartTime] = useState('10:00 AM');
  const [endTime, setEndTime] = useState('07:00 PM');
  const [slotDuration, setSlotDuration] = useState(90); // duration in minutes
  const [lunchBreakEnabled, setLunchBreakEnabled] = useState(true);
  const [lunchStartTime, setLunchStartTime] = useState('01:00 PM');
  const [lunchEndTime, setLunchEndTime] = useState('02:00 PM');
  const [applyToAllDays, setApplyToAllDays] = useState(false);
  const [newSlotTime, setNewSlotTime] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);

  const [slotSchedule, setSlotSchedule] = useState({
    defaultSlots: ['10:00 AM', '11:30 AM', '02:00 PM', '03:30 PM', '05:00 PM', '06:30 PM'],
    dayWiseSlots: {
      'Monday': ['10:00 AM', '11:30 AM', '02:00 PM', '03:30 PM', '05:00 PM', '06:30 PM'],
      'Tuesday': ['10:00 AM', '11:30 AM', '02:00 PM', '03:30 PM', '05:00 PM', '06:30 PM'],
      'Wednesday': ['10:00 AM', '11:30 AM', '02:00 PM', '03:30 PM', '05:00 PM', '06:30 PM'],
      'Thursday': ['10:00 AM', '11:30 AM', '02:00 PM', '03:30 PM', '05:00 PM', '06:30 PM'],
      'Friday': ['10:00 AM', '11:30 AM', '02:00 PM', '03:30 PM', '05:00 PM', '06:30 PM'],
      'Saturday': ['10:00 AM', '11:30 AM', '01:00 PM', '02:30 PM', '04:00 PM', '05:30 PM', '07:00 PM'],
      'Sunday': ['11:00 AM', '12:30 PM', '02:30 PM', '04:00 PM', '05:30 PM']
    }
  });

  const parseTimeToMinutes = (t) => {
    if (!t) return 0;
    const match = t.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!match) return 0;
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

  // Generate all time intervals based on Start Time, End Time, Duration & Lunch Break
  const generatedSlots = useMemo(() => {
    const start = parseTimeToMinutes(startTime);
    const end = parseTimeToMinutes(endTime);
    if (start >= end) return [];
    const dur = Number(slotDuration) || 90;
    const lunchStartMins = parseTimeToMinutes(lunchStartTime);
    const lunchEndMins = parseTimeToMinutes(lunchEndTime);

    const slots = [];
    let curr = start;
    while (curr + dur <= end) {
      const slotEndMins = curr + dur;
      // If lunch break is enabled, check overlap: slot starts before lunch ends AND slot ends after lunch starts
      const overlapsWithLunch = lunchBreakEnabled && (curr < lunchEndMins && slotEndMins > lunchStartMins);
      if (!overlapsWithLunch) {
        const sStart = formatMinutesToTime(curr);
        const sEnd = formatMinutesToTime(slotEndMins);
        slots.push({
          time: sStart,
          endTime: sEnd,
          label: `${sStart} - ${sEnd}`
        });
      }
      curr += dur;
    }
    return slots;
  }, [startTime, endTime, slotDuration, lunchBreakEnabled, lunchStartTime, lunchEndTime]);

  // Combined list for display: generated intervals plus any already active custom slots
  const allDisplaySlots = useMemo(() => {
    const current = slotSchedule.dayWiseSlots?.[selectedDay] || slotSchedule.defaultSlots || [];
    const list = [...generatedSlots];
    current.forEach(cTime => {
      if (!list.some(s => s.time === cTime)) {
        list.push({
          time: cTime,
          endTime: formatMinutesToTime(parseTimeToMinutes(cTime) + Number(slotDuration)),
          label: `${cTime}`,
          isCustom: true
        });
      }
    });
    list.sort((a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));
    return list;
  }, [generatedSlots, slotSchedule, selectedDay, slotDuration]);

  useEffect(() => {
    fetchSlots();
  }, []);

  const fetchSlots = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/appointments/slots`);
      const data = await res.json();
      if (data.success && data.data) {
        setSlotSchedule(data.data);
        if (data.data.startTime) setStartTime(data.data.startTime);
        if (data.data.endTime) setEndTime(data.data.endTime);
        if (data.data.slotDuration) setSlotDuration(data.data.slotDuration);
        if (data.data.lunchBreakEnabled !== undefined) setLunchBreakEnabled(data.data.lunchBreakEnabled);
        if (data.data.lunchStartTime) setLunchStartTime(data.data.lunchStartTime);
        if (data.data.lunchEndTime) setLunchEndTime(data.data.lunchEndTime);
      }
    } catch (e) {
      console.warn('Fallback slots:', e);
    }
  };

  const persistSlotsSchedule = async (newSchedule) => {
    try {
      const payload = {
        ...newSchedule,
        startTime,
        endTime,
        slotDuration,
        lunchBreakEnabled,
        lunchStartTime,
        lunchEndTime
      };
      await fetch(`${API_BASE_URL}/api/appointments/slots`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (err) {
      console.error('Failed to auto-save slots:', err);
    }
  };

  const handleSaveSlots = async () => {
    try {
      await persistSlotsSchedule(slotSchedule);
      setIsSlotModalOpen(false);
    } catch (err) {
      console.error('Failed to save slots:', err);
    }
  };

  const handleToggleSlot = (slotTime) => {
    const current = slotSchedule.dayWiseSlots?.[selectedDay] || slotSchedule.defaultSlots || [];
    let updatedList;
    if (current.includes(slotTime)) {
      updatedList = current.filter(s => s !== slotTime);
    } else {
      updatedList = [...current, slotTime];
      updatedList.sort((a, b) => parseTimeToMinutes(a) - parseTimeToMinutes(b));
    }

    let updatedSchedule;
    if (applyToAllDays) {
      const allDaysObj = {};
      ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].forEach(d => {
        allDaysObj[d] = [...updatedList];
      });
      updatedSchedule = {
        ...slotSchedule,
        dayWiseSlots: allDaysObj
      };
    } else {
      updatedSchedule = {
        ...slotSchedule,
        dayWiseSlots: {
          ...slotSchedule.dayWiseSlots,
          [selectedDay]: updatedList
        }
      };
    }
    setSlotSchedule(updatedSchedule);
    persistSlotsSchedule(updatedSchedule);
  };

  const handleApplySplitToDay = () => {
    const allTimes = generatedSlots.map(s => s.time);
    let updatedSchedule;
    if (applyToAllDays) {
      const allDaysObj = {};
      ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].forEach(d => {
        allDaysObj[d] = [...allTimes];
      });
      updatedSchedule = { ...slotSchedule, dayWiseSlots: allDaysObj };
    } else {
      updatedSchedule = {
        ...slotSchedule,
        dayWiseSlots: {
          ...slotSchedule.dayWiseSlots,
          [selectedDay]: allTimes
        }
      };
    }
    setSlotSchedule(updatedSchedule);
    persistSlotsSchedule(updatedSchedule);
  };

  const handleSelectAllGenerated = () => {
    const allTimes = generatedSlots.map(s => s.time);
    let updatedSchedule;
    if (applyToAllDays) {
      const allDaysObj = {};
      ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].forEach(d => {
        allDaysObj[d] = [...allTimes];
      });
      updatedSchedule = { ...slotSchedule, dayWiseSlots: allDaysObj };
    } else {
      updatedSchedule = {
        ...slotSchedule,
        dayWiseSlots: {
          ...slotSchedule.dayWiseSlots,
          [selectedDay]: allTimes
        }
      };
    }
    setSlotSchedule(updatedSchedule);
    persistSlotsSchedule(updatedSchedule);
  };

  const handleDeselectAll = () => {
    let updatedSchedule;
    if (applyToAllDays) {
      const allDaysObj = {};
      ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].forEach(d => {
        allDaysObj[d] = [];
      });
      updatedSchedule = { ...slotSchedule, dayWiseSlots: allDaysObj };
    } else {
      updatedSchedule = {
        ...slotSchedule,
        dayWiseSlots: {
          ...slotSchedule.dayWiseSlots,
          [selectedDay]: []
        }
      };
    }
    setSlotSchedule(updatedSchedule);
    persistSlotsSchedule(updatedSchedule);
  };

  const handleAddCustomSlot = (e) => {
    e.preventDefault();
    if (!newSlotTime.trim()) return;
    const current = slotSchedule.dayWiseSlots?.[selectedDay] || slotSchedule.defaultSlots || [];
    if (!current.includes(newSlotTime.trim())) {
      const updated = [...current, newSlotTime.trim()];
      updated.sort((a, b) => parseTimeToMinutes(a) - parseTimeToMinutes(b));
      const updatedSchedule = {
        ...slotSchedule,
        dayWiseSlots: {
          ...slotSchedule.dayWiseSlots,
          [selectedDay]: updated
        }
      };
      setSlotSchedule(updatedSchedule);
      persistSlotsSchedule(updatedSchedule);
      setNewSlotTime('');
    }
  };

  // STRICT FILTER: Physical Test Drives and Vehicle Inspection Appointments (NOT video calls)
  const testDriveBookings = inquiries.filter(i => 
    !i.type?.toLowerCase().includes('video')
  );

  const filteredBookings = testDriveBookings.filter(b => {
    let matchesStatus = true;
    if (filterStatus === 'confirmed') {
      matchesStatus = b.status?.toLowerCase() === 'confirmed';
    } else if (filterStatus === 'completed') {
      matchesStatus = b.status?.toLowerCase() === 'completed';
    } else if (filterStatus === 'did-not-happen') {
      matchesStatus = b.status?.toLowerCase() === 'did not happen';
    } else if (filterStatus === 'pending') {
      matchesStatus = b.status?.toLowerCase() === 'pending';
    }

    if (selectedShowroomFilter !== 'all') {
      const car = getCarDetails(b.carId);
      const bookingShowroomId = b.showroomId || car?.showroomId;
      const bookingLoc = (b.location || b.showroomName || car?.location || car?.showroomName || '').toLowerCase();
      const targetHub = showrooms.find(s => s.id === selectedShowroomFilter);
      const targetCity = (targetHub?.city || '').toLowerCase();
      const matchesId = bookingShowroomId === selectedShowroomFilter;
      const matchesText = targetCity ? bookingLoc.includes(targetCity) : false;
      if (!matchesId && !matchesText) return false;
    }

    const query = searchTerm.toLowerCase();
    const matchesSearch = 
      b.customerName?.toLowerCase().includes(query) ||
      b.carTitle?.toLowerCase().includes(query) ||
      b.customerPhone?.toLowerCase().includes(query) ||
      b.customerEmail?.toLowerCase().includes(query) ||
      b.preferredTime?.toLowerCase().includes(query);

    return matchesStatus && matchesSearch;
  });

  const getCarDetails = (carId) => {
    return cars.find(c => c.id === carId) || null;
  };

  const handleStatusChange = async (bookingId, newStatus) => {
    if (onUpdateInquiryStatus) {
      onUpdateInquiryStatus(bookingId, newStatus);
    } else {
      try {
        await fetch(`${API_BASE_URL}/api/inquiries/${bookingId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: newStatus })
        });
      } catch (err) {
        console.error('Failed to update status:', err);
      }
    }
  };

  const handleDeleteAppointment = async (bookingId) => {
    if (!confirm('Are you sure you want to permanently delete this test drive appointment?')) return;
    try {
      await fetch(`${API_BASE_URL}/api/inquiries/${bookingId}`, {
        method: 'DELETE'
      });
    } catch (err) {
      console.error('Failed to delete booking:', err);
    }
  };

  return (
    <div className="p-2 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6 w-full">
      {/* Title & Stats Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
              <CarFront className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-900 font-cinzel">Test Drive & Inspection Schedule</h2>
              <p className="text-xs text-slate-500 font-medium">
                Physical showroom drive appointments, 150-point inspection visits & trade-in appraisals
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => setIsSlotModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Define Daily Time Slots</span>
          </button>

          <div className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 shadow-2xs text-xs font-bold text-slate-700">
            Total Drives: <span className="text-amber-600 font-black">{testDriveBookings.length}</span>
          </div>
          <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
            Confirmed: <span className="font-black">{testDriveBookings.filter(b => b.status === 'Confirmed').length}</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Search - Single Line Layout Without Wrapping or Scrolling */}
      <div className="flex items-center justify-between gap-2.5 bg-white p-2.5 sm:p-3 rounded-2xl border border-slate-200 shadow-xs flex-nowrap">
        <div className="flex items-center gap-1.5 shrink-0 flex-nowrap">
          {[
            { id: 'all', label: 'All', count: testDriveBookings.length },
            { id: 'confirmed', label: 'Confirmed', count: testDriveBookings.filter(b => b.status === 'Confirmed').length },
            { id: 'completed', label: 'Completed', count: testDriveBookings.filter(b => b.status === 'Completed').length },
            { id: 'did-not-happen', label: 'Did Not Happen', count: testDriveBookings.filter(b => b.status === 'Did Not Happen').length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterStatus(tab.id)}
              className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
                filterStatus === tab.id
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-slate-50/80 border border-slate-200/60'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                filterStatus === tab.id ? 'bg-amber-700/80 text-white' : 'bg-slate-200/90 text-slate-700'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink flex-nowrap min-w-0">
          {/* Showroom Hub Filter */}
          <div className="relative w-36 sm:w-40 md:w-44 shrink-0">
            <select
              value={selectedShowroomFilter}
              onChange={(e) => setSelectedShowroomFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              <option value="all">📍 All Showrooms</option>
              {showrooms.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div className="relative w-36 sm:w-48 md:w-56 shrink min-w-[120px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search client, car, phone..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-amber-500"
            />
          </div>
        </div>
      </div>

      {/* Bookings List */}
      {filteredBookings.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-200 p-8 space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
          <h4 className="text-sm font-bold text-slate-800">No appointments matching this filter</h4>
          <p className="text-xs text-slate-500">All customer test drive and inspection bookings will appear here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBookings.map((booking) => {
            const car = getCarDetails(booking.carId);
            const isConfirmed = booking.status === 'Confirmed';
            const isCompleted = booking.status === 'Completed';

            return (
              <div 
                key={booking.id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-amber-300 p-5 shadow-xs transition-all space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  {/* Top Bar: Badge & Time */}
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                      {booking.type || 'Physical Showroom Test Drive'}
                    </span>
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider border ${
                      isConfirmed 
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                        : isCompleted
                        ? 'bg-blue-50 text-blue-800 border-blue-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}>
                      {booking.status || 'Confirmed'}
                    </span>
                  </div>

                  {/* Vehicle Card Snip */}
                  <div className="flex items-center space-x-3 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    {car?.images?.[0] ? (
                      <img 
                        src={car.images[0]} 
                        alt={booking.carTitle} 
                        className="w-14 h-11 object-cover rounded-lg border border-slate-200 flex-shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-11 bg-slate-200 rounded-lg flex items-center justify-center flex-shrink-0">
                        <CarFront className="w-5 h-5 text-slate-400" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-bold text-slate-900 truncate">{booking.carTitle}</h4>
                      {car && (
                        <p className="text-[11px] font-extrabold text-amber-700">
                          {formatINR(car.price)} • Score: {car.inspectionScore}/100
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Client Info */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-1.5">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-xs font-extrabold text-slate-900">{booking.customerName}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-xs">
                        <a 
                          href={`tel:${booking.customerPhone}`}
                          className="flex items-center space-x-1 text-slate-600 hover:text-amber-700 font-mono text-[11px] font-semibold"
                        >
                          <Phone className="w-3 h-3 text-amber-600" />
                          <span>{booking.customerPhone}</span>
                        </a>
                      </div>
                    </div>

                    {booking.customerEmail && (
                      <div className="flex items-center space-x-1.5 text-[11px] text-slate-500">
                        <Mail className="w-3 h-3 text-slate-400" />
                        <span className="truncate">{booking.customerEmail}</span>
                      </div>
                    )}

                    <div className="flex items-center space-x-1.5 text-[11px] text-amber-900 font-bold bg-amber-50/80 px-2.5 py-1 rounded-lg border border-amber-200/80 w-fit">
                      <Calendar className="w-3 h-3 text-amber-600 flex-shrink-0" />
                      <span>{booking.preferredTime || 'Scheduled Time Pending'}</span>
                    </div>

                    {booking.message && (
                      <p className="text-[11px] text-slate-600 italic bg-slate-50 p-2 rounded-lg border border-slate-100">
                        "{booking.message}"
                      </p>
                    )}
                  </div>
                </div>

                {/* Action Bar */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="text-[10px] text-slate-400 font-mono">
                    ID: {booking.id}
                  </div>

                  <div className="flex items-center space-x-2">
                    {/* Delete Option (Requested by user) */}
                    <button
                      type="button"
                      onClick={() => handleDeleteAppointment(booking.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 border border-slate-200 hover:border-red-200 transition-colors cursor-pointer"
                      title="Delete appointment"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    {booking.status !== 'Completed' && booking.status !== 'Did Not Happen' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(booking.id, 'Did Not Happen')}
                          className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition-all cursor-pointer flex items-center space-x-1"
                          title="Mark Drive Did Not Happen / Cancelled"
                        >
                          <X className="w-3 h-3 text-red-600" />
                          <span>Did Not Happen</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleStatusChange(booking.id, 'Completed')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all cursor-pointer flex items-center space-x-1 shadow-2xs"
                        >
                          <Check className="w-3 h-3" />
                          <span>Mark Completed</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(booking.id, 'Confirmed')}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer flex items-center space-x-1"
                      >
                        <RotateCcw className="w-3 h-3 text-slate-500" />
                        <span>Re-open</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* DEFINE DAILY TIME SLOTS MODAL (SPLIT TIME BUILDER WITH CHECKBOXES) */}
      {isSlotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-2xl bg-white rounded-3xl p-6 border border-slate-200 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto no-scrollbar">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 font-cinzel">
                    Define Daily Test Drive & Inspection Slots
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Configure Start Time, End Time & Duration to auto-split time slots as checkboxes
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSlotModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 1. Day Selector Pills */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                1. Select Day to Configure:
              </label>
              <div className="flex space-x-1.5 overflow-x-auto no-scrollbar pb-1">
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex-shrink-0 ${
                      selectedDay === day
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. AUTO-SPLIT TIME BUILDER: START TIME, END TIME & DURATION */}
            <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/90 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-900 flex items-center space-x-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-amber-700" />
                  <span>2. Set Working Hours & Duration (Auto-Split)</span>
                </span>
                <span className="text-[10px] text-amber-800 font-bold bg-white border border-amber-300 px-2 py-0.5 rounded-md">
                  Splits into {generatedSlots.length} Slots
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Start Time */}
                <div>
                  <label className="text-[11px] font-bold text-slate-700 uppercase block mb-1">
                    Start Time
                  </label>
                  <select
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 cursor-pointer shadow-2xs"
                  >
                    {[
                      '08:00 AM', '08:30 AM', '09:00 AM', '09:30 AM', 
                      '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM'
                    ].map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                {/* End Time */}
                <div>
                  <label className="text-[11px] font-bold text-slate-700 uppercase block mb-1">
                    End Time
                  </label>
                  <select
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 cursor-pointer shadow-2xs"
                  >
                    {[
                      '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM', 
                      '06:00 PM', '06:30 PM', '07:00 PM', '07:30 PM', 
                      '08:00 PM', '08:30 PM', '09:00 PM', '10:00 PM'
                    ].map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                {/* Slot Duration */}
                <div>
                  <label className="text-[11px] font-bold text-slate-700 uppercase block mb-1">
                    Slot Duration
                  </label>
                  <select
                    value={slotDuration}
                    onChange={(e) => setSlotDuration(Number(e.target.value))}
                    className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 cursor-pointer shadow-2xs"
                  >
                    <option value={30}>30 Minutes</option>
                    <option value={45}>45 Minutes</option>
                    <option value={60}>60 Minutes (1 Hour)</option>
                    <option value={90}>90 Minutes (1.5 Hours)</option>
                    <option value={120}>120 Minutes (2 Hours)</option>
                  </select>
                </div>
              </div>

              {/* LUNCH BREAK / PAUSE WINDOW CONFIGURATION */}
              <div className="p-3 bg-white/80 rounded-xl border border-amber-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="flex items-center space-x-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={lunchBreakEnabled}
                      onChange={(e) => setLunchBreakEnabled(e.target.checked)}
                      className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 cursor-pointer"
                    />
                    <span className="text-xs font-extrabold text-slate-800">
                      🍽️ Exclude Staff Lunch Break (Omit slots during this window)
                    </span>
                  </label>
                  {lunchBreakEnabled && (
                    <span className="text-[10px] font-bold text-amber-800 bg-amber-100/90 border border-amber-300 px-2 py-0.5 rounded-full">
                      {lunchStartTime} - {lunchEndTime} Paused
                    </span>
                  )}
                </div>

                {lunchBreakEnabled && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                        Lunch Break Start
                      </label>
                      <select
                        value={lunchStartTime}
                        onChange={(e) => setLunchStartTime(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500"
                      >
                        {['12:00 PM', '12:30 PM', '01:00 PM', '01:30 PM', '02:00 PM'].map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                        Lunch Break End
                      </label>
                      <select
                        value={lunchEndTime}
                        onChange={(e) => setLunchEndTime(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500"
                      >
                        {['01:00 PM', '01:30 PM', '02:00 PM', '02:30 PM', '03:00 PM'].map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-1">
                <p className="text-[11px] text-amber-800 font-medium">
                  {startTime} to {endTime} • <strong>{slotDuration} mins</strong> each {lunchBreakEnabled ? `• Excludes Lunch (${lunchStartTime} - ${lunchEndTime})` : ''}
                </p>
                <button
                  type="button"
                  onClick={handleApplySplitToDay}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1 cursor-pointer shadow-xs transition-transform active:scale-95"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Apply Split to {selectedDay}</span>
                </button>
              </div>
            </div>

            {/* 3. INTERACTIVE SLOTS SHOWN AS CHECKBOXES */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                    3. Select Slots for {selectedDay} ({
                      (slotSchedule.dayWiseSlots?.[selectedDay] || slotSchedule.defaultSlots || []).length
                    } of {allDisplaySlots.length} Active)
                  </h4>
                  <p className="text-[10px] text-slate-500 font-medium">
                    Check the boxes for times you want available; uncheck for lunch breaks or off-hours
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={handleSelectAllGenerated}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-[11px] font-bold cursor-pointer"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={handleDeselectAll}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-[11px] font-bold cursor-pointer"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              {/* Checkbox Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1 no-scrollbar">
                {allDisplaySlots.map((slot) => {
                  const currentList = slotSchedule.dayWiseSlots?.[selectedDay] || slotSchedule.defaultSlots || [];
                  const isChecked = currentList.includes(slot.time);

                  return (
                    <label
                      key={slot.time}
                      onClick={() => handleToggleSlot(slot.time)}
                      className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all select-none ${
                        isChecked
                          ? 'bg-amber-50/90 border-amber-400 shadow-2xs ring-1 ring-amber-400/30'
                          : 'bg-white border-slate-200 hover:border-slate-300 opacity-60'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}} // handled by parent label onClick
                          className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 cursor-pointer flex-shrink-0"
                        />
                        <div className="min-w-0">
                          <p className={`text-xs font-black truncate ${isChecked ? 'text-slate-900' : 'text-slate-400 line-through'}`}>
                            {slot.time}
                          </p>
                          <p className="text-[10px] text-slate-500 font-medium truncate">
                            {slot.endTime ? `${slot.time} - ${slot.endTime}` : slot.label}
                          </p>
                        </div>
                      </div>

                      <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md flex-shrink-0 ml-1 ${
                        isChecked ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {isChecked ? 'Active' : 'Off'}
                      </span>
                    </label>
                  );
                })}
              </div>

              {/* Optional: Add custom one-off time */}
              <div className="pt-2 border-t border-slate-200">
                {!showCustomInput ? (
                  <button
                    type="button"
                    onClick={() => setShowCustomInput(true)}
                    className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Add Custom One-Off Slot Time</span>
                  </button>
                ) : (
                  <form onSubmit={handleAddCustomSlot} className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={newSlotTime}
                      onChange={(e) => setNewSlotTime(e.target.value)}
                      placeholder="e.g. 01:15 PM or 08:30 PM"
                      className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Add & Check
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCustomInput(false)}
                      className="px-2 py-1.5 text-slate-400 hover:text-slate-600 text-xs cursor-pointer"
                    >
                      Close
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* 4. Apply to All 7 Days Option */}
            <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-900">
                  Apply Schedule to All 7 Days
                </p>
                <p className="text-[11px] text-slate-500 font-medium">
                  Replicate this day's active slots to Monday through Sunday automatically
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyToAllDays}
                  onChange={(e) => setApplyToAllDays(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
              </label>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsSlotModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSlots}
                className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center space-x-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Save Schedule</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
