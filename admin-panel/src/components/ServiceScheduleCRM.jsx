import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Calendar, 
  Clock, 
  MapPin, 
  Phone, 
  Search, 
  CheckCircle2, 
  Trash2, 
  RotateCcw, 
  Building2, 
  User, 
  CarFront,
  Filter,
  Check,
  X
} from 'lucide-react';
import { formatINR, API_BASE_URL } from '../utils/format';

export default function ServiceScheduleCRM({ socket }) {
  const [bookings, setBookings] = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

useEffect(() => {
    fetchBookings();

    if (socket) {
      socket.on('new-service-booking', (newBooking) => {
        setBookings(prev => [newBooking, ...prev]);
      });

      socket.on('service-booking-updated', (updated) => {
        setBookings(prev => prev.map(b => b.id === updated.id ? updated : b));
      });

      socket.on('service-booking-deleted', ({ id }) => {
        setBookings(prev => prev.filter(b => b.id !== id));
      });
    }
  }, [socket]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/api/service-bookings`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setBookings(data.data);
      }
    } catch (err) {
      console.error('Failed to load service bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSetStatus = async (bookingId, newStatus) => {
    // Optimistic update
    setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: newStatus } : b));

    try {
      await fetch(`${API_BASE_URL}/api/service-bookings/${bookingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
    } catch (err) {
      console.error('Failed to update booking status:', err);
      fetchBookings();
    }
  };

  const handleDeleteBooking = async (bookingId) => {
    if (!confirm('Are you sure you want to permanently delete this service booking appointment?')) return;

    // Optimistic delete
    setBookings(prev => prev.filter(b => b.id !== bookingId));

    try {
      await fetch(`${API_BASE_URL}/api/service-bookings/${bookingId}`, {
        method: 'DELETE'
      });
    } catch (err) {
      console.error('Failed to delete booking:', err);
      fetchBookings();
    }
  };

  const filteredBookings = bookings.filter(b => {
    const matchesCategory = activeCategory === 'all' || b.serviceCategory === activeCategory;
    let matchesStatus = true;
    if (statusFilter === 'confirmed') matchesStatus = b.status?.toLowerCase() === 'confirmed';
    if (statusFilter === 'completed') matchesStatus = b.status?.toLowerCase() === 'completed';
    if (statusFilter === 'did-not-happen') matchesStatus = b.status?.toLowerCase() === 'did not happen';

    const query = searchTerm.toLowerCase();
    const matchesSearch = 
      b.clientName?.toLowerCase().includes(query) ||
      b.serviceTitle?.toLowerCase().includes(query) ||
      b.clientVehicle?.toLowerCase().includes(query) ||
      b.clientPhone?.toLowerCase().includes(query) ||
      b.location?.toLowerCase().includes(query);

    return matchesCategory && matchesStatus && matchesSearch;
  });

  const totalRevenue = bookings.reduce((sum, b) => sum + (Number(b.price) || 0), 0);
  const confirmedCount = bookings.filter(b => b.status === 'Confirmed').length;
  const completedCount = bookings.filter(b => b.status === 'Completed').length;
  const didNotHappenCount = bookings.filter(b => b.status === 'Did Not Happen').length;

  return (
    <div className="p-2 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6 w-full">
      {/* Title & Revenue Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-900 font-cinzel">Service Booking Schedule</h2>
              <p className="text-xs text-slate-500 font-medium">
                Live Car Wash & Detailing appointments booked via AutoVault Mobile App
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 shadow-2xs text-xs font-bold text-slate-700">
            Total Srv Revenue: <span className="text-emerald-700 font-black">{formatINR(totalRevenue)}</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
            Confirmed: <span className="font-black">{confirmedCount}</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700">
            Completed: <span className="font-black">{completedCount}</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'All Services', count: bookings.length },
            { id: 'car-wash', label: '🚿 Car Wash', count: bookings.filter(b => b.serviceCategory === 'car-wash').length },
            { id: 'detailing', label: '✨ Detailing & PPF', count: bookings.filter(b => b.serviceCategory === 'detailing').length },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
                activeCategory === cat.id
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <span>{cat.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                activeCategory === cat.id ? 'bg-amber-700/80 text-white' : 'bg-slate-200/80 text-slate-700'
              }`}>
                {cat.count}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search client, car, package..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-amber-500"
          />
        </div>
      </div>

      {/* Appointment Cards Grid */}
      {filteredBookings.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-200 p-8 space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
          <h4 className="text-sm font-bold text-slate-800">No scheduled appointments found</h4>
          <p className="text-xs text-slate-500">Service appointments scheduled by clients appear here automatically.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBookings.map((booking) => {
            const isCompleted = booking.status === 'Completed';
            const isDidNotHappen = booking.status === 'Did Not Happen';

            return (
              <div 
                key={booking.id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-amber-300 p-5 shadow-xs transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  {/* Category Pill & Status Badge */}
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md border ${
                      booking.serviceCategory === 'car-wash'
                        ? 'bg-blue-50 text-blue-800 border-blue-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}>
                      {booking.serviceCategory === 'car-wash' ? '🚿 Car Wash' : '✨ Detailing'}
                    </span>

                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg border ${
                      isCompleted
                        ? 'bg-slate-100 text-slate-700 border-slate-300'
                        : isDidNotHappen
                        ? 'bg-red-50 text-red-800 border-red-200'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}>
                      ● {booking.status || 'Confirmed'}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-base font-extrabold text-slate-900">{booking.clientName}</h4>
                    <p className="text-xs font-bold text-amber-700 mt-0.5">{booking.serviceTitle}</p>
                    <p className="text-xs font-semibold text-slate-600 mt-1">
                      Vehicle: <strong className="text-slate-900 font-bold">{booking.clientVehicle}</strong>
                    </p>
                  </div>

                  {/* Scheduled Details */}
                  <div className="space-y-2 text-xs text-slate-600 font-medium bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <div className="flex items-center space-x-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <a href={`tel:${booking.clientPhone}`} className="hover:text-amber-700 font-mono font-bold">
                        {booking.clientPhone}
                      </a>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                      <span className="font-extrabold text-slate-900">
                        {booking.date} at {booking.time}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate">{booking.location}</span>
                    </div>
                    {booking.notes && (
                      <p className="text-[11px] text-slate-500 italic pt-1.5 border-t border-slate-200">
                        Notes: "{booking.notes}"
                      </p>
                    )}
                  </div>
                </div>

                {/* Footer: Price, Mark as Completed / Not Completed, Delete */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-base font-black text-amber-600">
                    {formatINR(booking.price)}
                  </span>

                  <div className="flex items-center space-x-2">
                    {/* Delete Option (Requested by user) */}
                    <button
                      type="button"
                      onClick={() => handleDeleteBooking(booking.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 border border-slate-200 hover:border-red-200 transition-colors cursor-pointer"
                      title="Delete this appointment"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    {/* Status Actions */}
                    {!isCompleted && !isDidNotHappen ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSetStatus(booking.id, 'Did Not Happen')}
                          className="py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 flex items-center space-x-1"
                          title="Mark Appointment as Did Not Happen"
                        >
                          <X className="w-3.5 h-3.5 text-red-600" />
                          <span>Did Not Happen</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSetStatus(booking.id, 'Completed')}
                          className="py-2 px-3.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center space-x-1.5 transition-all cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark as Completed</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetStatus(booking.id, 'Confirmed')}
                        className="py-2 px-3.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center space-x-1.5 transition-all cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-slate-600" />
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
    </div>
  );
}
