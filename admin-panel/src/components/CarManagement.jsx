import React, { useState } from 'react';
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit3,
  ShieldCheck, 
  Video, 
  Eye, 
  Star, 
  ExternalLink, 
  UserCheck, 
  Calendar, 
  MapPin, 
  Play,
  Building2,
  CheckCircle2,
  XCircle,
  Sparkles,
  Share2
} from 'lucide-react';
import { formatINR, getCarTitle } from '../utils/format';

export default function CarManagement({ 
  cars, 
  showrooms = [], 
  onOpenUploadModal, 
  onEditCar, 
  onDeleteCar, 
  onUpdateCarStatus,
  onToggleVideoCalling 
}) {
  const [search, setSearch] = useState('');
  const [filterMake, setFilterMake] = useState('All');
  const [filterShowroom, setFilterShowroom] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [selectedCarDetail, setSelectedCarDetail] = useState(null);

  const resolveCarShowroomLabel = (car) => {
    const activeShowroom = showrooms.find(s => s.id === car.showroomId);
    if (activeShowroom) return activeShowroom.name;
    if (car.listingType === 'online' || car.source === 'Online Sale') {
      return car.location || 'Direct Online Market';
    }
    if (showrooms.length > 0) return 'Unassigned Showroom';
    return car.showroomName || car.location || 'Unassigned Showroom';
  };

  const handleShareWhatsApp = (car) => {
    const title = getCarTitle(car) || 'Luxury Vehicle';
    const origin = (typeof window !== 'undefined' && window.location?.origin) ? window.location.origin : 'https://autovault.in';
    const shareUrl = `${origin}/?car=${encodeURIComponent(car.id)}`;
    const lines = [
      `🚘 *${title}*`,
      car.variant ? `_${car.variant}_` : null,
      '',
      `💰 *Price:* ${car.price ? formatINR(car.price) : 'Price on Request'}`,
      `📍 *Location:* ${resolveCarShowroomLabel(car)}`,
      car.status ? `✅ *Availability:* ${car.status}` : null,
      '',
      '*Specifications:*',
      car.year ? `• Year: ${car.year}` : null,
      car.mileage != null ? `• Odometer: ${Number(car.mileage).toLocaleString()} ${car.mileageUnit || 'km'}` : null,
      `• Ownership: ${car.numberOfOwners || (car.previousOwners ? `${car.previousOwners} Owner(s)` : '1st Owner')}`,
      car.engine ? `• Engine: ${car.engine}` : null,
      car.horsepower ? `• Power: ${car.horsepower} HP${car.torque ? ` • ${car.torque}` : ''}` : null,
      [car.fuelType, car.transmission].filter(Boolean).length ? `• Powertrain: ${[car.fuelType, car.transmission].filter(Boolean).join(' • ')}` : null,
      car.drivetrain ? `• Drivetrain: ${car.drivetrain}` : null,
      car.registrationState ? `• Registration: ${car.registrationState}` : null,
      '',
      `🔗 *View Full Listing & Details:*`,
      shareUrl
    ].filter((l) => l !== null);
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener,noreferrer');
  };

  const makes = ['All', ...new Set(cars.map(c => c.make))];
  const showroomOptions = [
    'All',
    ...Array.from(new Set([
      ...showrooms.map(s => s.name),
      ...cars.map(c => resolveCarShowroomLabel(c))
    ].filter(Boolean)))
  ];

  const filteredCars = cars.filter(c => {
    const resolvedShowroom = resolveCarShowroomLabel(c);
    const matchesSearch = 
      (c.title || '').toLowerCase().includes(search.toLowerCase()) ||
      c.make.toLowerCase().includes(search.toLowerCase()) ||
      c.model.toLowerCase().includes(search.toLowerCase()) ||
      c.variant?.toLowerCase().includes(search.toLowerCase()) ||
      c.vin?.toLowerCase().includes(search.toLowerCase()) ||
      c.registrationState?.toLowerCase().includes(search.toLowerCase()) ||
      c.numberOfOwners?.toLowerCase().includes(search.toLowerCase()) ||
      resolvedShowroom.toLowerCase().includes(search.toLowerCase());
    
    const matchesMake = filterMake === 'All' || c.make === filterMake;
    const matchesShowroom = filterShowroom === 'All' || resolvedShowroom === filterShowroom;
    const matchesStatus = filterStatus === 'All' || c.status === filterStatus;

    return matchesSearch && matchesMake && matchesShowroom && matchesStatus;
  });

  return (
    <div className="space-y-4 sm:space-y-6 p-2 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 font-cinzel">Fleet & Inventory Command</h2>
          <p className="text-xs text-slate-500 font-medium">Curate luxury used vehicles, owners, registration telemetry, showrooms, and multimedia</p>
        </div>
        <button
          onClick={onOpenUploadModal}
          className="w-full sm:w-auto justify-center bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center space-x-2 shadow-md shadow-amber-600/20 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Upload New Vehicle</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 sm:gap-3 bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by make, model, VIN, owners, or state..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
          />
        </div>

        <div>
          <select
            value={filterMake}
            onChange={(e) => setFilterMake(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold"
          >
            {makes.map(m => (
              <option key={m} value={m}>Brand: {m}</option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={filterShowroom}
            onChange={(e) => setFilterShowroom(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold"
          >
            {showroomOptions.map(sh => (
              <option key={sh} value={sh}>
                {sh === 'All' ? 'Showroom: All Hubs' : `Hub: ${sh.split(' - ')[1] || sh}`}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold"
          >
            <option value="All">Status: All Statuses</option>
            <option value="Available">Available</option>
            <option value="Reserved">Reserved</option>
            <option value="Sold">Sold</option>
          </select>
        </div>
      </div>

      {/* Mobile Full-Width Vehicle Cards */}
      <div className="md:hidden space-y-3">
        {filteredCars.map((car) => (
          <div key={car.id} className="bg-white rounded-2xl border border-slate-200 p-3 shadow-xs space-y-3">
            <div className="flex items-start space-x-3">
              <div className="relative w-20 h-16 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 flex-shrink-0 shadow-xs">
                <img src={car.images[0]} alt={car.model} className="w-full h-full object-cover" />
                {car.featured && (
                  <div className="absolute top-1 left-1 p-0.5 rounded bg-amber-500 text-white" title="Featured Spotlight">
                    <Star className="w-2.5 h-2.5 fill-white" />
                  </div>
                )}
                {car.videoUrl && (
                  <div className="absolute bottom-1 right-1 p-0.5 rounded bg-black/70 text-white" title="HD Walkaround Video Connected">
                    <Video className="w-2.5 h-2.5" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-sm text-slate-900 leading-snug">
                    {getCarTitle(car)}
                  </h3>
                  <p className="font-extrabold text-sm text-amber-600 shrink-0 whitespace-nowrap">
                    {formatINR(car.price)}
                  </p>
                </div>
                <p className="text-slate-500 text-xs font-medium truncate">{car.variant}</p>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
                  VIN: {car.vin || 'N/A'} • {car.mileage?.toLocaleString()} {car.mileageUnit || 'km'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-amber-50 text-amber-900 font-bold border border-amber-200 max-w-full">
                <Building2 className="w-3 h-3 text-amber-600 shrink-0" />
                <span className="truncate">{resolveCarShowroomLabel(car)}</span>
              </span>
              <span className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                <UserCheck className="w-3 h-3 text-amber-600 shrink-0" />
                <span>{car.numberOfOwners || (car.previousOwners ? `${car.previousOwners} Owner(s)` : '1st Owner')}</span>
              </span>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
              <div className="flex items-center space-x-1.5">
                <button
                  onClick={() => onToggleVideoCalling && onToggleVideoCalling(car.id, car.enableVideoCalling)}
                  className={`inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                    car.enableVideoCalling !== false
                      ? 'bg-purple-100 text-purple-900 border border-purple-300'
                      : 'bg-slate-100 text-slate-500 border border-slate-200'
                  }`}
                >
                  <Video className="w-3 h-3 text-purple-600" />
                  <span>{car.enableVideoCalling !== false ? 'ON' : 'OFF'}</span>
                </button>

                <select
                  value={car.status}
                  onChange={(e) => onUpdateCarStatus(car.id, e.target.value)}
                  className={`text-[11px] font-bold px-2 py-1.5 rounded-lg border focus:outline-none ${
                    car.status === 'Available'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : car.status === 'Reserved'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <option value="Available">Available</option>
                  <option value="Reserved">Reserved</option>
                  <option value="Sold">Sold</option>
                </select>
              </div>

              <div className="flex items-center space-x-1.5 shrink-0">
                <button
                  onClick={() => handleShareWhatsApp(car)}
                  className="p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-pointer"
                  title="Share Listing on WhatsApp"
                >
                  <Share2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onEditCar(car)}
                  className="p-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 cursor-pointer"
                  title="Edit"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setSelectedCarDetail(car)}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  title="Inspect"
                >
                  <Eye className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onDeleteCar(car.id)}
                  className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Vehicle Grid Table */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-4 px-6">Title / Vehicle</th>
                <th className="py-4 px-6">Showroom Hub</th>
                <th className="py-4 px-6">Owners & Registration</th>
                <th className="py-4 px-6">Valuation (INR)</th>
                <th className="py-4 px-6">1-on-1 Video</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCars.map((car) => (
                <tr key={car.id} className="hover:bg-slate-50/70 transition-colors">
                  {/* Vehicle details & image */}
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-4">
                      <div className="relative w-20 h-14 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 flex-shrink-0 shadow-xs">
                        <img src={car.images[0]} alt={car.model} className="w-full h-full object-cover" />
                        {car.featured && (
                          <div className="absolute top-1 left-1 p-0.5 rounded bg-amber-500 text-white" title="Featured Spotlight">
                            <Star className="w-2.5 h-2.5 fill-white" />
                          </div>
                        )}
                        {car.videoUrl && (
                          <div className="absolute bottom-1 right-1 p-0.5 rounded bg-black/70 text-white" title="HD Walkaround Video Connected">
                            <Video className="w-2.5 h-2.5" />
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-slate-900">
                          {getCarTitle(car)}
                        </div>
                        <p className="text-slate-500 text-xs font-medium">{car.variant}</p>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">VIN: {car.vin || 'N/A'}</p>
                      </div>
                    </div>
                  </td>

                  {/* SHOWROOM TAG */}
                  <td className="py-4 px-6 min-w-[180px] max-w-[240px]">
                    <span className="inline-flex items-start space-x-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-900 text-[11px] font-bold border border-amber-200 leading-snug whitespace-normal break-words">
                      <Building2 className="w-3.5 h-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
                      <span className="whitespace-normal leading-snug break-words">
                        {resolveCarShowroomLabel(car)}
                      </span>
                    </span>
                  </td>

                  {/* 4 REGISTRATION & OWNERSHIP COLUMNS */}
                  <td className="py-4 px-6">
                    <p className="font-bold text-slate-800 flex items-center space-x-1">
                      <UserCheck className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                      <span>{car.numberOfOwners || (car.previousOwners ? `${car.previousOwners} Owner(s)` : '1st Owner')}</span>
                    </p>
                    <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                      Mfg: <span className="font-semibold text-slate-900">{car.manufacturedMonthYear || 'March 2023'}</span>
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Reg: <span className="font-semibold text-slate-800">{car.registrationState || 'MH (Maharashtra)'}</span> ({car.registrationMonthYear || 'May 2023'})
                    </p>
                  </td>

                  {/* Valuation (INR) & Mileage */}
                  <td className="py-4 px-6">
                    <p className="font-extrabold text-sm text-amber-600 whitespace-nowrap">
                      {formatINR(car.price)}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 font-medium">
                      {car.mileage?.toLocaleString()} {car.mileageUnit || 'km'}
                    </p>
                  </td>

                  {/* 1-on-1 Video Calling Toggle */}
                  <td className="py-4 px-6">
                    <button
                      onClick={() => onToggleVideoCalling && onToggleVideoCalling(car.id, car.enableVideoCalling)}
                      className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                        car.enableVideoCalling !== false
                          ? 'bg-purple-100 text-purple-900 border border-purple-300 hover:bg-purple-200'
                          : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
                      }`}
                      title="Toggle 1-on-1 Video Calling for Customer App"
                    >
                      <Video className="w-3 h-3 text-purple-600" />
                      <span>{car.enableVideoCalling !== false ? 'ON' : 'OFF'}</span>
                    </button>
                  </td>

                  {/* Status Dropdown */}
                  <td className="py-4 px-6">
                    <select
                      value={car.status}
                      onChange={(e) => onUpdateCarStatus(car.id, e.target.value)}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border focus:outline-none transition-colors ${
                        car.status === 'Available'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : car.status === 'Reserved'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      <option value="Available">Available</option>
                      <option value="Reserved">Reserved</option>
                      <option value="Sold">Sold</option>
                    </select>
                  </td>

                  {/* Action Buttons: Share, Edit, View, Delete */}
                  <td className="py-4 px-6 text-right space-x-2">
                    <button
                      onClick={() => handleShareWhatsApp(car)}
                      className="p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors shadow-2xs cursor-pointer"
                      title="Share Listing on WhatsApp"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>

                    {/* EDIT BUTTON (Opens modal with EVERYTHING for editing!) */}
                    <button
                      onClick={() => onEditCar(car)}
                      className="p-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition-colors shadow-2xs font-bold cursor-pointer"
                      title="Edit all vehicle details, specs & media"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => setSelectedCarDetail(car)}
                      className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors shadow-2xs cursor-pointer"
                      title="Inspect Full Sheet"
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => onDeleteCar(car.id)}
                      className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors shadow-2xs cursor-pointer"
                      title="Remove Listing"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Inspection Full Page */}
      {selectedCarDetail && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden">
          <div className="w-full h-full max-w-4xl mx-auto bg-white p-4 sm:p-7 overflow-y-auto space-y-5 flex-1">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-cinzel">
                  {getCarTitle(selectedCarDetail)}
                </h3>
                <p className="text-xs text-amber-700 font-bold">{selectedCarDetail.variant}</p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    const carToEdit = selectedCarDetail;
                    setSelectedCarDetail(null);
                    onEditCar(carToEdit);
                  }}
                  className="bg-amber-600 hover:bg-amber-700 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-xs cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Everything</span>
                </button>
                <button
                  onClick={() => setSelectedCarDetail(null)}
                  className="text-slate-400 hover:text-slate-700 font-bold text-xl p-1 cursor-pointer"
                >
                  &times;
                </button>
              </div>
            </div>

            {/* Showroom & Price Badge */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-amber-600" />
                <span className="text-xs font-bold text-slate-800">
                  {resolveCarShowroomLabel(selectedCarDetail)}
                </span>
              </div>
              <span className="text-base font-black text-amber-600">
                {formatINR(selectedCarDetail.price)}
              </span>
            </div>

            {/* DYNAMIC HIGHLIGHT PILLS (Not fixed, customizable!) */}
            {selectedCarDetail.highlightPills && selectedCarDetail.highlightPills.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Dynamic Highlight Badges</span>
                <div className="grid grid-cols-3 gap-2">
                  {selectedCarDetail.highlightPills.map((pill, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-center">
                      <p className="text-[10px] font-bold text-amber-800 uppercase">{pill.label}</p>
                      <p className="text-xs font-black text-slate-900 mt-0.5">{pill.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Ownership & Registration Info Box */}
            <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500 font-medium">No of Owners:</span>
                <p className="font-bold text-slate-900">{selectedCarDetail.numberOfOwners || '1st Owner'}</p>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Manufactured:</span>
                <p className="font-bold text-slate-900">{selectedCarDetail.manufacturedMonthYear || 'March 2023'}</p>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Registration State:</span>
                <p className="font-bold text-slate-900">{selectedCarDetail.registrationState || 'Maharashtra (MH)'}</p>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Registration Date:</span>
                <p className="font-bold text-slate-900">{selectedCarDetail.registrationMonthYear || 'May 2023'}</p>
              </div>
            </div>

            {/* Photos carousel */}
            <div className="grid grid-cols-2 gap-2">
              {selectedCarDetail.images.map((img, i) => (
                <img key={i} src={img} alt="car" className="w-full h-36 object-cover rounded-xl border border-slate-200" />
              ))}
            </div>

            {/* Video preview link */}
            {selectedCarDetail.videoUrl && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Video className="w-4 h-4 text-amber-700" />
                  <span className="text-xs font-bold text-slate-900">HD Walkaround Video Connected</span>
                </div>
                <a
                  href={selectedCarDetail.videoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-amber-700 font-bold hover:underline flex items-center space-x-1"
                >
                  <span>Preview Video Stream</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}

            {/* Inspection report */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>150-Point Technical Scorecard ({selectedCarDetail.inspectionScore}/100)</span>
              </h4>
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-700 pt-1 font-medium">
                <div>• Engine: {selectedCarDetail.inspectionDetails?.engineAndTransmission}</div>
                <div>• Brakes: {selectedCarDetail.inspectionDetails?.brakesAndSuspension}</div>
                <div>• Electronics: {selectedCarDetail.inspectionDetails?.interiorElectronics}</div>
                <div>• Bodywork: {selectedCarDetail.inspectionDetails?.bodyAndChassis}</div>
              </div>
            </div>

            <button
              onClick={() => setSelectedCarDetail(null)}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2.5 rounded-xl text-xs font-bold cursor-pointer"
            >
              Close Technical Sheet
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
