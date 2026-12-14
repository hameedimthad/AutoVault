import React, { useState } from 'react';
import { 
  Building2, 
  Plus, 
  MapPin, 
  Phone, 
  MessageCircle,
  User, 
  Clock, 
  Car, 
  Trash2, 
  Edit3, 
  ExternalLink, 
  Sparkles, 
  Check, 
  X,
  Camera,
  Upload,
  Navigation,
  Calendar,
  AlertTriangle,
  LocateFixed,
  ChevronDown
} from 'lucide-react';
import { formatINR, API_BASE_URL, getCarTitle } from '../utils/format';

const INDIAN_STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra & Nagar Haveli and Daman & Diu",
  "Delhi NCR",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu & Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal"
];

const POPULAR_CITIES = [
  "Mumbai",
  "New Delhi",
  "Bengaluru",
  "Chennai",
  "Hyderabad",
  "Kolkata",
  "Pune",
  "Ahmedabad",
  "Chandigarh",
  "Jaipur",
  "Kochi",
  "Goa",
  "Lucknow",
  "Surat",
  "Indore",
  "Gurugram",
  "Noida",
  "Coimbatore"
];

const CITY_TO_STATE_MAP = {
  'chennai': 'Tamil Nadu',
  'mumbai': 'Maharashtra',
  'pune': 'Maharashtra',
  'bengaluru': 'Karnataka',
  'bangalore': 'Karnataka',
  'hyderabad': 'Telangana',
  'delhi': 'Delhi NCR',
  'new delhi': 'Delhi NCR',
  'gurgaon': 'Haryana',
  'gurugram': 'Haryana',
  'noida': 'Uttar Pradesh',
  'kolkata': 'West Bengal',
  'ahmedabad': 'Gujarat',
  'surat': 'Gujarat',
  'jaipur': 'Rajasthan',
  'kochi': 'Kerala',
  'chandigarh': 'Chandigarh',
  'lucknow': 'Uttar Pradesh',
  'goa': 'Goa',
  'indore': 'Madhya Pradesh',
  'coimbatore': 'Tamil Nadu'
};

export default function ShowroomManagement({ showrooms = [], cars = [], onShowroomCreated, onShowroomUpdated, onShowroomDeleted, onTagCarToShowroom }) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingShowroom, setEditingShowroom] = useState(null);
  const [deletingShowroom, setDeletingShowroom] = useState(null);
  const [taggingShowroom, setTaggingShowroom] = useState(null);
  const [filterCity, setFilterCity] = useState('All');
  const [showDayWiseEditor, setShowDayWiseEditor] = useState(false);
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayName, setNewHolidayName] = useState('');
  const [isCustomState, setIsCustomState] = useState(false);
  const [isCustomCity, setIsCustomCity] = useState(false);

  // Default day-wise hours template
  const defaultDayHours = {
    monday: { open: '10:00 AM', close: '08:30 PM', isOpen: true },
    tuesday: { open: '10:00 AM', close: '08:30 PM', isOpen: true },
    wednesday: { open: '10:00 AM', close: '08:30 PM', isOpen: true },
    thursday: { open: '10:00 AM', close: '08:30 PM', isOpen: true },
    friday: { open: '10:00 AM', close: '09:00 PM', isOpen: true },
    saturday: { open: '10:00 AM', close: '09:00 PM', isOpen: true },
    sunday: { open: '11:00 AM', close: '07:00 PM', isOpen: true }
  };

  // Form State for creating/editing showroom
  const [formData, setFormData] = useState({
    name: '',
    city: 'Mumbai',
    state: 'Maharashtra',
    address: '',
    latitude: 19.0657,
    longitude: 72.8687,
    googleMapsUrl: 'https://maps.google.com/?q=19.0657,72.8687',
    phone: '+91 22 6980 4000',
    whatsapp: '+91 98201 44820',
    manager: 'Alexander Drake',
    email: 'bkc@autovault.in',
    workingHours: '10:00 AM - 08:30 PM (Mon - Sun)',
    dayWiseHours: defaultDayHours,
    holidays: [],
    image: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80'
  });

  const cities = ['All', ...new Set(showrooms.map(s => s.city))];

  const filteredShowrooms = showrooms.filter(s => 
    filterCity === 'All' || s.city === filterCity
  );

  const openCreateModal = () => {
    setEditingShowroom(null);
    setShowDayWiseEditor(false);
    setIsCustomState(false);
    setIsCustomCity(false);
    setFormData({
      name: '',
      city: 'Mumbai',
      state: 'Maharashtra',
      address: '',
      latitude: 19.0657,
      longitude: 72.8687,
      googleMapsUrl: 'https://maps.google.com/?q=19.0657,72.8687',
      phone: '+91 22 6980 4000',
      whatsapp: '+91 98201 44820',
      manager: 'Alexander Drake',
      email: 'concierge@autovault.in',
      workingHours: '10:00 AM - 08:30 PM (Mon - Sun)',
      dayWiseHours: defaultDayHours,
      holidays: [],
      image: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80'
    });
    setIsCreateModalOpen(true);
  };

  const openEditModal = (showroom) => {
    setEditingShowroom(showroom);
    setShowDayWiseEditor(false);
    setIsCustomState(Boolean(showroom.state && !INDIAN_STATES.includes(showroom.state)));
    setFormData({
      name: showroom.name || '',
      city: showroom.city || 'Mumbai',
      state: showroom.state || 'Maharashtra',
      address: showroom.address || '',
      latitude: showroom.latitude || 19.0657,
      longitude: showroom.longitude || 72.8687,
      googleMapsUrl: showroom.googleMapsUrl || `https://maps.google.com/?q=${showroom.latitude || 19.0657},${showroom.longitude || 72.8687}`,
      phone: showroom.phone || '+91 22 6980 4000',
      whatsapp: showroom.whatsapp || showroom.phone || '+91 22 6980 4000',
      manager: showroom.manager || 'Alexander Drake',
      email: showroom.email || 'bkc@autovault.in',
      workingHours: showroom.workingHours || '10:00 AM - 08:30 PM (Mon - Sun)',
      dayWiseHours: showroom.dayWiseHours || defaultDayHours,
      holidays: showroom.holidays || [],
      image: showroom.image || 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80'
    });
    setIsCreateModalOpen(true);
  };

  // GPS Tagging with browser geolocation
  const handleDetectGPS = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = parseFloat(position.coords.latitude.toFixed(6));
          const lng = parseFloat(position.coords.longitude.toFixed(6));
          setFormData(prev => ({
            ...prev,
            latitude: lat,
            longitude: lng,
            googleMapsUrl: `https://maps.google.com/?q=${lat},${lng}`
          }));
        },
        (error) => {
          console.warn('Geolocation failed:', error);
          alert('GPS detection unavailable or permission denied. You can manually enter coordinates or choose a preset.');
        }
      );
    } else {
      alert('Geolocation is not supported by your browser.');
    }
  };

  const handleApplyPresetGPS = (lat, lng, city, state) => {
    setFormData(prev => ({
      ...prev,
      city: city || prev.city,
      state: state || prev.state,
      latitude: lat,
      longitude: lng,
      googleMapsUrl: `https://maps.google.com/?q=${lat},${lng}`
    }));
  };

  const handleAddHoliday = (e) => {
    e.preventDefault();
    if (!newHolidayDate || !newHolidayName) return;
    const newHol = {
      id: `hol-${Date.now().toString(36)}`,
      date: newHolidayDate,
      name: newHolidayName,
      isClosed: true
    };
    setFormData(prev => ({
      ...prev,
      holidays: [...(prev.holidays || []), newHol]
    }));
    setNewHolidayDate('');
    setNewHolidayName('');
  };

  const handleRemoveHoliday = (holId) => {
    setFormData(prev => ({
      ...prev,
      holidays: (prev.holidays || []).filter(h => h.id !== holId)
    }));
  };

  const handleDayHourChange = (day, field, val) => {
    setFormData(prev => ({
      ...prev,
      dayWiseHours: {
        ...prev.dayWiseHours,
        [day]: {
          ...(prev.dayWiseHours?.[day] || {}),
          [field]: val
        }
      }
    }));
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await fetch(`${API_BASE_URL}/api/upload`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fileName: file.name,
              fileData: reader.result,
              fileType: file.type
            })
          });
          const data = await res.json();
          if (data.success) {
            setFormData(prev => ({ ...prev, image: data.url }));
          } else {
            setFormData(prev => ({ ...prev, image: reader.result }));
          }
        } catch {
          setFormData(prev => ({ ...prev, image: reader.result }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        googleMapsUrl: formData.googleMapsUrl || `https://maps.google.com/?q=${formData.latitude},${formData.longitude}`
      };

      if (editingShowroom) {
        const res = await fetch(`${API_BASE_URL}/api/showrooms/${editingShowroom.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (data.success && onShowroomUpdated) {
          onShowroomUpdated(data.data);
        }
      } else {
        const res = await fetch(`${API_BASE_URL}/api/showrooms`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (data.success && onShowroomCreated) {
          onShowroomCreated(data.data);
        }
      }
      setIsCreateModalOpen(false);
    } catch (err) {
      console.error('Error saving showroom:', err);
    }
  };

  // Robust delete handler with API call and real-time state purge
  const confirmDeleteShowroom = async () => {
    if (!deletingShowroom) return;
    const targetId = deletingShowroom.id;
    try {
      const res = await fetch(`${API_BASE_URL}/api/showrooms/${targetId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success && onShowroomDeleted) {
        onShowroomDeleted(targetId);
      }
      setDeletingShowroom(null);
    } catch (err) {
      console.error('Error deleting showroom:', err);
      if (onShowroomDeleted) onShowroomDeleted(targetId);
      setDeletingShowroom(null);
    }
  };

  const handleToggleCarTag = async (carId, currentShowroomId) => {
    const targetShowroomId = currentShowroomId === taggingShowroom.id ? null : taggingShowroom.id;
    try {
      if (targetShowroomId) {
        await fetch(`${API_BASE_URL}/api/cars/${carId}/tag-showroom`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ showroomId: targetShowroomId })
        });
      } else {
        await fetch(`${API_BASE_URL}/api/cars/${carId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ showroomId: null, showroomName: 'Unassigned Showroom', location: 'Unassigned' })
        });
      }
      if (onTagCarToShowroom) {
        onTagCarToShowroom(carId, targetShowroomId);
      }
    } catch (err) {
      console.error('Error tagging car:', err);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-8 p-2 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
      {/* Top Banner / Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-100/80 border border-amber-300 text-amber-800 text-[11px] font-bold uppercase tracking-wider mb-2">
            <Building2 className="w-3.5 h-3.5 text-amber-700" />
            <span>Multi-Location Luxury Showroom Hubs</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 font-cinzel">Showroom Hubs, GPS & Inventory Tagging</h2>
          <p className="text-xs text-slate-500 font-medium">
            Create physical luxury galleries across India with GPS directions, day-wise timings, holiday calendar, and tag showcase inventory.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-md hover:shadow-lg transition-all flex items-center space-x-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Showroom</span>
        </button>
      </div>

      {/* Filter Tabs by City */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center space-x-2 overflow-x-auto pb-1">
          {cities.map((city) => (
            <button
              key={city}
              onClick={() => setFilterCity(city)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterCity === city
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {city === 'All' ? 'All Showrooms' : `${city} Hub`}
            </button>
          ))}
        </div>

        <span className="text-xs font-bold text-slate-500 bg-white px-3 py-1.5 rounded-lg border border-slate-200">
          {filteredShowrooms.length} Active Showrooms
        </span>
      </div>

      {/* Showrooms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredShowrooms.map((showroom) => {
          const taggedCars = cars.filter(c => c.showroomId === showroom.id);
          const hasHolidays = showroom.holidays && showroom.holidays.length > 0;

          return (
            <div
              key={showroom.id}
              className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:border-amber-400 transition-all flex flex-col justify-between"
            >
              <div>
                {/* Showroom Facade Image */}
                <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
                  <img
                    src={showroom.image}
                    alt={showroom.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent"></div>

                  <div className="absolute top-4 left-4 flex items-center space-x-2">
                    <span className="px-3 py-1 rounded-full bg-amber-500 text-white text-[10px] font-extrabold uppercase tracking-widest shadow-md">
                      {showroom.city}
                    </span>
                    {showroom.latitude && showroom.longitude && (
                      <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-amber-300 text-[10px] font-bold flex items-center space-x-1 border border-amber-400/30">
                        <Navigation className="w-3 h-3 text-amber-400" />
                        <span>GPS Tagged</span>
                      </span>
                    )}
                  </div>

                  {/* Top-Right Quick Action Buttons */}
                  <div className="absolute top-4 right-4 flex items-center space-x-2">
                    <button
                      onClick={() => openEditModal(showroom)}
                      className="p-2 rounded-full bg-white/90 backdrop-blur-md text-slate-800 hover:bg-white shadow-sm cursor-pointer transition-all"
                      title="Edit Showroom Details"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeletingShowroom(showroom)}
                      className="p-2 rounded-full bg-red-600/95 backdrop-blur-md text-white hover:bg-red-700 shadow-md cursor-pointer transition-all"
                      title="Delete Showroom"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <h3 className="text-lg font-bold font-cinzel leading-tight drop-shadow-sm">
                      {showroom.name}
                    </h3>
                    <p className="text-xs text-slate-200 flex items-center space-x-1.5 mt-1 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                      <span className="truncate">{showroom.address}</span>
                    </p>
                  </div>
                </div>

                {/* Showroom Specs / Telemetry */}
                <div className="p-4 sm:p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Concierge Director</p>
                      <p className="font-bold text-slate-800 mt-0.5 flex items-center space-x-1">
                        <User className="w-3 h-3 text-amber-600 shrink-0" />
                        <span>{showroom.manager}</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Direct Phone & WhatsApp</p>
                      <p className="font-bold text-slate-800 mt-0.5 flex items-center space-x-1">
                        <Phone className="w-3 h-3 text-amber-600 shrink-0" />
                        <span>{showroom.phone}</span>
                      </p>
                      <p className="font-bold text-emerald-700 mt-0.5 flex items-center space-x-1 text-[11px]">
                        <MessageCircle className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>{showroom.whatsapp || showroom.phone}</span>
                      </p>
                    </div>
                    <div className="col-span-2 pt-2 border-t border-slate-200 flex flex-col items-start gap-2">
                      <span className="text-[11px] text-slate-600 font-medium flex items-center space-x-1.5 whitespace-nowrap">
                        <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>{showroom.workingHours}</span>
                      </span>
                      <span className="inline-flex items-center text-[11px] font-bold text-amber-800 bg-amber-50 px-3 py-1 rounded-full border border-amber-200 whitespace-nowrap">
                        {taggedCars.length} Vehicles Tagged
                      </span>
                    </div>

                    {/* GPS Coordinates Badge */}
                    {showroom.latitude && showroom.longitude && (
                      <div className="col-span-2 pt-1.5 flex items-center justify-between text-[11px] text-slate-500 font-mono">
                        <span className="flex items-center space-x-1 text-slate-600">
                          <MapPin className="w-3 h-3 text-red-500" />
                          <span>GPS: {showroom.latitude}, {showroom.longitude}</span>
                        </span>
                        <a
                          href={showroom.googleMapsUrl || `https://maps.google.com/?q=${showroom.latitude},${showroom.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-amber-700 font-bold hover:underline flex items-center space-x-1"
                        >
                          <span>Directions</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Holidays Notice if any */}
                  {hasHolidays && (
                    <div className="p-2.5 rounded-xl bg-orange-50/80 border border-orange-200 flex items-center space-x-2 text-[11px] text-orange-900 font-medium">
                      <Calendar className="w-3.5 h-3.5 text-orange-600 flex-shrink-0" />
                      <span>
                        Upcoming Holiday: <strong>{showroom.holidays[0].name}</strong> ({showroom.holidays[0].date}) - Closed
                      </span>
                    </div>
                  )}

                  {/* Tagged Cars Carousel */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                        Assigned Showroom Vehicles ({taggedCars.length})
                      </h4>
                      <button
                        onClick={() => setTaggingShowroom(showroom)}
                        className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center space-x-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tag / Reassign Cars</span>
                      </button>
                    </div>

                    {taggedCars.length === 0 ? (
                      <div className="p-4 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                        No vehicles currently tagged to this showroom. Click "Tag / Reassign Cars" to allocate inventory.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {taggedCars.map(car => (
                          <div
                            key={car.id}
                            className="p-2.5 rounded-xl border border-slate-200 flex items-center space-x-2.5 bg-slate-50/50 hover:bg-slate-50"
                          >
                            <img
                              src={car.images?.[0] || 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80'}
                              alt={car.model}
                              className="w-12 h-9 object-cover rounded-lg border border-slate-200"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-slate-900 truncate">{car.model}</p>
                              <p className="text-[10px] text-amber-600 font-bold">{formatINR(car.price)}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom Actions Bar (With Explicit Delete Showroom button) */}
              <div className="px-6 pb-6 pt-2 flex items-center space-x-2">
                <button
                  onClick={() => setTaggingShowroom(showroom)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Car className="w-4 h-4 text-amber-600" />
                  <span>Manage Vehicles</span>
                </button>
                <button
                  onClick={() => openEditModal(showroom)}
                  className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-3 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                  title="Edit details"
                >
                  <Edit3 className="w-4 h-4 text-slate-600" />
                </button>
                <button
                  onClick={() => setDeletingShowroom(showroom)}
                  className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 px-3 py-2.5 rounded-xl text-xs font-bold flex items-center space-x-1 cursor-pointer transition-colors"
                  title="Provision to delete showroom"
                >
                  <Trash2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Delete</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE / EDIT SHOWROOM FULL PAGE */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden">
          <div className="w-full h-full max-w-4xl mx-auto bg-white p-4 sm:p-8 space-y-6 overflow-y-auto flex-1">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 font-cinzel">
                    {editingShowroom ? 'Edit Showroom' : 'Create New Luxury Showroom'}
                  </h3>
                  <p className="text-xs text-slate-500">Add physical location for customer app dropdown & navigation</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-xl p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Showroom Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. AutoVault Mumbai - BKC Flagship Pavilion"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:bg-white focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                    <span>City *</span>
                    {isCustomCity && (
                      <button
                        type="button"
                        onClick={() => setIsCustomCity(false)}
                        className="text-[10px] text-amber-600 hover:text-amber-700 font-bold underline cursor-pointer"
                      >
                        Choose from List
                      </button>
                    )}
                  </label>
                  {!isCustomCity ? (
                    <div className="relative">
                      <select
                        value={formData.city}
                        onChange={(e) => {
                          if (e.target.value === '__custom__') {
                            setIsCustomCity(true);
                            setFormData(prev => ({ ...prev, city: '' }));
                          } else {
                            const newCity = e.target.value;
                            const autoState = CITY_TO_STATE_MAP[newCity.trim().toLowerCase()];
                            setFormData(prev => ({
                              ...prev,
                              city: newCity,
                              ...(autoState ? { state: autoState } : {})
                            }));
                          }
                        }}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:bg-white focus:border-amber-500 cursor-pointer appearance-none pr-8"
                      >
                        <option value="">-- Select Showroom City --</option>
                        {POPULAR_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c} {CITY_TO_STATE_MAP[c.toLowerCase()] ? `(${CITY_TO_STATE_MAP[c.toLowerCase()]})` : ''}
                          </option>
                        ))}
                        {formData.city && !POPULAR_CITIES.includes(formData.city) && (
                          <option value={formData.city}>{formData.city}</option>
                        )}
                        <option value="__custom__">+ Enter Custom City / Other...</option>
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                        <ChevronDown className="w-4 h-4" />
                      </div>
                    </div>
                  ) : (
                    <input
                      type="text"
                      required
                      value={formData.city}
                      onChange={(e) => {
                        const newCity = e.target.value;
                        const autoState = CITY_TO_STATE_MAP[newCity.trim().toLowerCase()];
                        setFormData(prev => ({
                          ...prev,
                          city: newCity,
                          ...(autoState ? { state: autoState } : {})
                        }));
                      }}
                      placeholder="e.g. Chennai"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:bg-white focus:border-amber-500"
                    />
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                    <span>State / Region *</span>
                    {isCustomState && (
                      <button
                        type="button"
                        onClick={() => setIsCustomState(false)}
                        className="text-[10px] text-amber-600 hover:text-amber-700 font-bold underline cursor-pointer"
                      >
                        Choose from List
                      </button>
                    )}
                  </label>
                  {!isCustomState ? (
                    <div className="relative">
                      <select
                        value={formData.state}
                        onChange={(e) => {
                          if (e.target.value === '__custom__') {
                            setIsCustomState(true);
                            setFormData(prev => ({ ...prev, state: '' }));
                          } else {
                            setFormData(prev => ({ ...prev, state: e.target.value }));
                          }
                        }}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:bg-white focus:border-amber-500 cursor-pointer appearance-none pr-8"
                      >
                        <option value="">-- Select State / Region --</option>
                        {INDIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                        {formData.state && !INDIAN_STATES.includes(formData.state) && (
                          <option value={formData.state}>{formData.state}</option>
                        )}
                        <option value="__custom__">+ Enter Custom State / Other...</option>
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                        <ChevronDown className="w-4 h-4" />
                      </div>
                    </div>
                  ) : (
                    <input
                      type="text"
                      required
                      value={formData.state}
                      onChange={(e) => setFormData(prev => ({ ...prev, state: e.target.value }))}
                      placeholder="e.g. Tamil Nadu or Custom Region"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:bg-white focus:border-amber-500"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Full Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={formData.address}
                  onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="e.g. G-Block, Bandra Kurla Complex (BKC), Mumbai 400051"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:bg-white focus:border-amber-500"
                />
              </div>

              {/* GPS TAGGING SECTION (Requested by User) */}
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Navigation className="w-4 h-4 text-amber-700" />
                    <span className="text-xs font-extrabold text-amber-900 uppercase tracking-wider">
                      GPS Tagging & Directions Navigation
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleDetectGPS}
                    className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-800 text-[11px] font-bold hover:bg-amber-100 transition-colors cursor-pointer shadow-2xs"
                  >
                    <LocateFixed className="w-3.5 h-3.5 text-amber-600" />
                    <span>Tag Current GPS Location</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                      Latitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={formData.latitude || ''}
                      onChange={(e) => {
                        const lat = parseFloat(e.target.value);
                        setFormData(prev => ({
                          ...prev,
                          latitude: lat,
                          googleMapsUrl: `https://maps.google.com/?q=${lat},${prev.longitude || 0}`
                        }));
                      }}
                      placeholder="e.g. 19.0657"
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                      Longitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={formData.longitude || ''}
                      onChange={(e) => {
                        const lng = parseFloat(e.target.value);
                        setFormData(prev => ({
                          ...prev,
                          longitude: lng,
                          googleMapsUrl: `https://maps.google.com/?q=${prev.latitude || 0},${lng}`
                        }));
                      }}
                      placeholder="e.g. 72.8687"
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                {/* Optional direct Google Maps Share URL */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                    Google Maps Link (Directions URL)
                  </label>
                  <input
                    type="url"
                    value={formData.googleMapsUrl || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, googleMapsUrl: e.target.value }))}
                    placeholder="https://maps.google.com/?q=13.0604,80.2496"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Quick Presets for Indian Supercar Hubs */}
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase mb-1.5">Quick Hub GPS Presets:</p>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleApplyPresetGPS(19.0657, 72.8687, 'Mumbai', 'Maharashtra')}
                      className="px-2 py-1 rounded bg-white hover:bg-amber-100 text-[10px] font-semibold text-slate-700 border border-slate-200 cursor-pointer"
                    >
                      📍 BKC Mumbai (19.0657, 72.8687)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyPresetGPS(28.5502, 77.1200, 'New Delhi', 'Delhi NCR')}
                      className="px-2 py-1 rounded bg-white hover:bg-amber-100 text-[10px] font-semibold text-slate-700 border border-slate-200 cursor-pointer"
                    >
                      📍 Aerocity Delhi (28.5502, 77.1200)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyPresetGPS(12.9716, 77.5960, 'Bengaluru', 'Karnataka')}
                      className="px-2 py-1 rounded bg-white hover:bg-amber-100 text-[10px] font-semibold text-slate-700 border border-slate-200 cursor-pointer"
                    >
                      📍 UB City Bengaluru (12.9716, 77.5960)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyPresetGPS(17.4319, 78.4073, 'Hyderabad', 'Telangana')}
                      className="px-2 py-1 rounded bg-white hover:bg-amber-100 text-[10px] font-semibold text-slate-700 border border-slate-200 cursor-pointer"
                    >
                      📍 Jubilee Hills (17.4319, 78.4073)
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Concierge Manager *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.manager}
                    onChange={(e) => setFormData(prev => ({ ...prev, manager: e.target.value }))}
                    placeholder="Alexander Drake"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:bg-white focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Direct Phone *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="+91 22 6980 4000"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:bg-white focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    WhatsApp Number
                  </label>
                  <input
                    type="text"
                    value={formData.whatsapp}
                    onChange={(e) => setFormData(prev => ({ ...prev, whatsapp: e.target.value }))}
                    placeholder="+91 98201 44820 (defaults to Phone)"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:bg-white focus:border-amber-500"
                  />
                </div>
              </div>

              {/* OPERATING HOURS & DAY-WISE TIMINGS */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Operating Hours *
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowDayWiseEditor(!showDayWiseEditor)}
                    className="text-[11px] font-bold text-amber-700 hover:text-amber-800 underline cursor-pointer"
                  >
                    {showDayWiseEditor ? 'Hide Day-Wise Timings' : '⚙️ Configure Day-Wise Hours'}
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={formData.workingHours}
                  onChange={(e) => setFormData(prev => ({ ...prev, workingHours: e.target.value }))}
                  placeholder="10:00 AM - 08:30 PM (Mon - Sun)"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:bg-white focus:border-amber-500"
                />

                {/* Day-Wise Hours Table */}
                {showDayWiseEditor && (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <p className="text-[11px] font-bold text-slate-700 uppercase">Day-Wise Operating Schedule:</p>
                    {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(day => {
                      const dayConfig = formData.dayWiseHours?.[day] || { open: '10:00 AM', close: '08:30 PM', isOpen: true };
                      return (
                        <div key={day} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0">
                          <span className="w-24 capitalize font-bold text-slate-800">{day}</span>
                          <div className="flex items-center space-x-2">
                            <label className="flex items-center space-x-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={dayConfig.isOpen !== false}
                                onChange={(e) => handleDayHourChange(day, 'isOpen', e.target.checked)}
                                className="rounded text-amber-600"
                              />
                              <span className="text-[10px] font-bold text-slate-600">Open</span>
                            </label>

                            {dayConfig.isOpen !== false ? (
                              <div className="flex items-center space-x-1">
                                <input
                                  type="text"
                                  value={dayConfig.open || '10:00 AM'}
                                  onChange={(e) => handleDayHourChange(day, 'open', e.target.value)}
                                  className="w-20 px-2 py-0.5 rounded border border-slate-300 text-[11px] bg-white text-center font-mono"
                                />
                                <span className="text-slate-400">-</span>
                                <input
                                  type="text"
                                  value={dayConfig.close || '08:30 PM'}
                                  onChange={(e) => handleDayHourChange(day, 'close', e.target.value)}
                                  className="w-20 px-2 py-0.5 rounded border border-slate-300 text-[11px] bg-white text-center font-mono"
                                />
                              </div>
                            ) : (
                              <span className="text-[11px] font-bold text-red-600 bg-red-50 px-3 py-0.5 rounded">
                                Showroom Closed
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* HOLIDAYS CALENDAR (Requested by User: "should be able to mark holiday") */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1.5">
                    <Calendar className="w-4 h-4 text-amber-700" />
                    <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Mark Showroom Holidays & Closures
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500">
                    {formData.holidays?.length || 0} Holidays Scheduled
                  </span>
                </div>

                {/* Holiday Input */}
                <div className="flex items-center space-x-2">
                  <input
                    type="date"
                    value={newHolidayDate}
                    onChange={(e) => setNewHolidayDate(e.target.value)}
                    className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newHolidayName}
                    onChange={(e) => setNewHolidayName(e.target.value)}
                    placeholder="Holiday reason (e.g. Diwali Closed)"
                    className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddHoliday}
                    className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>

                {/* Holidays List */}
                {formData.holidays && formData.holidays.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {formData.holidays.map(h => (
                      <div key={h.id} className="flex items-center justify-between bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs">
                        <span className="font-semibold text-slate-800">
                          📅 {h.date} — <strong className="text-amber-800">{h.name}</strong> (Closed)
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveHoliday(h.id)}
                          className="text-red-600 hover:text-red-800 p-0.5 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Showroom Facade / Image */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Showroom Facade / Interior Photo
                </label>
                <div className="flex items-center space-x-3">
                  <input
                    type="text"
                    value={formData.image}
                    onChange={(e) => setFormData(prev => ({ ...prev, image: e.target.value }))}
                    placeholder="https://..."
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-mono"
                  />
                  <label className="bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-300 px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 cursor-pointer">
                    <Camera className="w-4 h-4" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {formData.image && (
                  <div className="mt-3 aspect-[16/7] rounded-2xl overflow-hidden border border-slate-200">
                    <img
                      src={formData.image}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm cursor-pointer"
                >
                  {editingShowroom ? 'Save Showroom Changes' : 'Publish New Showroom'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEDICATED DELETE SHOWROOM CONFIRMATION FULL PAGE */}
      {deletingShowroom && (
        <div className="fixed inset-0 z-50 bg-white flex items-center justify-center p-4 sm:p-8 animate-fadeIn">
          <div className="w-full max-w-md bg-white space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto border border-red-200">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-lg font-bold text-slate-900 font-cinzel">
                Delete Showroom?
              </h3>
              <p className="text-xs text-slate-600 font-medium">
                Are you sure you want to permanently delete <strong className="text-slate-900">{deletingShowroom.name}</strong>?
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
              <p className="font-bold flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                <span>Inventory Safety Notice:</span>
              </p>
              <p className="text-[11px] text-amber-800">
                Any luxury vehicles currently tagged to this showroom will NOT be deleted. They will safely become <strong>Unassigned</strong> and can be tagged to another hub.
              </p>
            </div>

            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingShowroom(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Keep Showroom
              </button>
              <button
                type="button"
                onClick={confirmDeleteShowroom}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAG / REASSIGN CARS FULL PAGE */}
      {taggingShowroom && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden">
          <div className="w-full h-full max-w-4xl mx-auto bg-white p-4 sm:p-8 space-y-5 overflow-y-auto flex-1">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  {taggingShowroom.city} Vault
                </span>
                <h3 className="text-base font-bold text-slate-900 font-cinzel mt-1">
                  Tag Inventory to {taggingShowroom.name}
                </h3>
              </div>
              <button
                onClick={() => setTaggingShowroom(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-xl p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {cars.map((car) => {
                const isTagged = car.showroomId === taggingShowroom.id;
                return (
                  <div
                    key={car.id}
                    className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                      isTagged
                        ? 'bg-amber-50/60 border-amber-300 shadow-2xs'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <img
                        src={car.images?.[0] || 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80'}
                        alt={car.model}
                        className="w-16 h-12 object-cover rounded-xl border border-slate-200 flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-900 truncate">
                          {getCarTitle(car)}
                        </h4>
                        <p className="text-[11px] font-bold text-amber-700">{formatINR(car.price)}</p>
                        <p className="text-[10px] text-slate-500 truncate">
                          Current Hub: <strong className="text-slate-700">{car.showroomName || 'Unassigned'}</strong>
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleToggleCarTag(car.id, car.showroomId)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer ${
                        isTagged
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                      }`}
                    >
                      {isTagged ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Tagged Here</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tag to Hub</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setTaggingShowroom(null)}
                className="bg-slate-900 hover:bg-black text-white px-5 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}