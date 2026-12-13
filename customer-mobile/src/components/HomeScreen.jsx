import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Video, 
  ChevronRight, 
  Bookmark, 
  Star,
  Search,
  Building2,
  MapPin,
  Sparkles,
  Phone
} from 'lucide-react';
import { formatINR } from '../utils/format';

export default function HomeScreen({ 
  cars, 
  onSelectCar, 
  onStartLiveTour, 
  savedCarIds, 
  onToggleSave, 
  activeShowroom,
  onExploreFleet,
  onOpenLocator 
}) {
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const brands = ['All', ...new Set((cars || []).map(c => c.make))];

  const filteredCars = (cars || []).filter(c => {
    const matchesBrand = selectedBrand === 'All' || c.make.toLowerCase() === selectedBrand.toLowerCase();
    const matchesSearch = 
      c.make.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.variant?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesBrand && matchesSearch;
  });

  const featuredCar = (cars || []).find(c => c.featured) || (cars && cars[0]);

  return (
    <div className="pb-24 md:pb-12 max-w-7xl mx-auto w-full space-y-4 sm:space-y-6 bg-white">
      {/* Search Bar & Showroom Locator Quick Strip */}
      <div className="px-2.5 sm:px-5 pt-2.5 sm:pt-3 space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search luxury inventory (e.g. 911 GT3, F8, V8)..."
            className="w-full bg-slate-100/80 border border-slate-200 rounded-2xl pl-10 pr-4 py-3 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
          />
        </div>
      </div>

      {/* Hero Spotlight Vehicle Banner */}
      {featuredCar && !searchQuery && (
        <div className="px-2.5 sm:px-5">
          <div 
            onClick={() => onSelectCar(featuredCar)}
            className="relative rounded-3xl overflow-hidden border border-amber-200/90 bg-white shadow-md cursor-pointer group grid grid-cols-1 lg:grid-cols-12"
          >
            {/* Background Image with Subtle Gradient */}
            <div className="relative aspect-[16/10] lg:aspect-auto lg:min-h-[320px] lg:col-span-7 overflow-hidden bg-slate-100">
              <img
                src={featuredCar.images[0]}
                alt={featuredCar.model}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20"></div>

              {/* Top Badges */}
              <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-amber-500 text-white text-[10px] font-black uppercase tracking-widest flex items-center space-x-1 shadow-md">
                  <Star className="w-3 h-3 fill-white" />
                  <span>Spotlight Drop</span>
                </span>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSave(featuredCar.id);
                  }}
                  className="p-2 rounded-full bg-white/80 backdrop-blur-md text-slate-800 border border-white/40 shadow-sm"
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${savedCarIds.includes(featuredCar.id) ? 'fill-amber-600 text-amber-600' : 'text-slate-700'}`}
                  />
                </button>
              </div>

              {/* Live Video Walkaround Badge (only if admin enabled) */}
              {featuredCar.enableVideoCalling !== false ? (
                <div className="absolute bottom-4 left-4">
                  <div 
                    onClick={(e) => {
                      e.stopPropagation();
                      onStartLiveTour(featuredCar);
                    }}
                    className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-red-600 hover:bg-red-700 active:scale-95 transition-all text-white text-[10px] font-bold uppercase tracking-wider backdrop-blur-md shadow-md cursor-pointer select-none"
                  >
                    <Video className="w-3 h-3 animate-pulse" />
                    <span>Live Video Tour Available</span>
                  </div>
                </div>
              ) : (
                <div className="absolute bottom-4 left-4">
                  <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-slate-900/80 text-white text-[10px] font-bold uppercase tracking-wider backdrop-blur-md shadow-md">
                    <Building2 className="w-3 h-3 text-amber-400" />
                    <span>Showroom Visit Only</span>
                  </div>
                </div>
              )}
            </div>

            {/* Vehicle Specs & Title */}
            <div className="p-5 lg:p-7 space-y-3 bg-white lg:col-span-5 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-bold text-amber-700 uppercase tracking-widest">
                    {featuredCar.year} • {featuredCar.make}
                  </p>
                  <h2 className="text-xl font-bold text-slate-900 font-cinzel leading-tight mt-0.5">
                    {featuredCar.model}
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">{featuredCar.variant}</p>
                </div>

                {/* Showroom Hub Badge */}
                <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200">
                  {featuredCar.showroomName ? featuredCar.showroomName.split(' - ')[0] : 'AutoVault'}
                </span>
              </div>

              {/* DYNAMIC TELEMETRY PILLS (Not fixed, customizable for each car!) */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                {(featuredCar.highlightPills && featuredCar.highlightPills.length > 0
                  ? featuredCar.highlightPills.slice(0, 3)
                  : [
                      { label: 'POWER', value: `${featuredCar.horsepower || 500} HP` },
                      { label: '0-100', value: featuredCar.acceleration || '3.2s' },
                      { label: 'SCORE', value: `${featuredCar.inspectionScore || 98}/100` }
                    ]
                ).map((pill, idx) => (
                  <div key={idx} className="p-2 rounded-xl bg-slate-50 text-center">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">{pill.label}</p>
                    <p className="text-xs font-extrabold text-slate-900 mt-0.5">{pill.value}</p>
                  </div>
                ))}
              </div>

              {/* Price & Action */}
              <div className="pt-2 flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-slate-400 font-medium">Showroom Valuation</p>
                  <p className="text-lg font-black text-amber-600">
                    {formatINR(featuredCar.price)}
                  </p>
                </div>

                <div className="flex items-center space-x-1 text-xs font-bold text-slate-800 group-hover:text-amber-600 transition-colors">
                  <span>View Details</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Brand Horizontal Scroll Filter */}
      <div className="space-y-3">
        <div className="px-2.5 sm:px-5 flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Curated Marquees
          </h3>
          <span className="text-[11px] text-amber-700 font-bold">{filteredCars.length} Available</span>
        </div>

        <div className="flex space-x-2 px-2.5 sm:px-5 overflow-x-auto no-scrollbar pb-1">
          {brands.map((brand) => (
            <button
              key={brand}
              onClick={() => setSelectedBrand(brand)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedBrand === brand
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300'
              }`}
            >
              {brand}
            </button>
          ))}
        </div>
      </div>

      {/* Car Inventory Cards */}
      <div className="px-2.5 sm:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 lg:gap-5">
        {filteredCars.map((car) => {
          const isSaved = savedCarIds.includes(car.id);
          const pillsToDisplay = car.highlightPills && car.highlightPills.length > 0
            ? car.highlightPills.slice(0, 3)
            : [
                { label: 'POWER', value: `${car.horsepower} HP` },
                { label: '0-100', value: car.acceleration },
                { label: 'SCORE', value: `${car.inspectionScore}/100` }
              ];

          return (
            <div
              key={car.id}
              onClick={() => onSelectCar(car)}
              className="rounded-2xl overflow-hidden bg-white border border-slate-200 hover:border-amber-300 transition-all shadow-xs cursor-pointer group"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
                <img
                  src={car.images[0]}
                  alt={car.model}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />

                {/* Badges on image */}
                <div className="absolute top-3 left-3 flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-white/90 backdrop-blur-md text-[10px] font-bold text-emerald-800 border border-emerald-200 flex items-center space-x-1 shadow-xs">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    <span>{car.inspectionScore}/100 Certified</span>
                  </span>
                  {car.enableVideoCalling !== false && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onStartLiveTour(car);
                      }}
                      className="p-1 rounded-md bg-white/90 backdrop-blur-md text-purple-700 border border-purple-200 shadow-xs cursor-pointer hover:bg-purple-50" 
                      title="1-on-1 Live Video Available"
                    >
                      <Video className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSave(car.id);
                  }}
                  className="absolute top-3 right-3 p-2 rounded-full bg-white/90 backdrop-blur-md text-slate-800 border border-slate-200 shadow-xs"
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${isSaved ? 'fill-amber-600 text-amber-600' : 'text-slate-600'}`}
                  />
                </button>

                <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/60 backdrop-blur-xs text-[10px] font-mono text-white font-medium">
                  {car.mileage?.toLocaleString()} {car.mileageUnit || 'km'}
                </div>

                {car.showroomName && (
                  <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/60 backdrop-blur-xs text-[9px] text-amber-300 font-bold flex items-center space-x-1">
                    <MapPin className="w-2.5 h-2.5 text-amber-400" />
                    <span>{car.showroomName.split(' - ')[1] || car.showroomName}</span>
                  </div>
                )}
              </div>

              {/* Car Info Bar */}
              <div className="p-4 space-y-2.5 bg-white">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 font-cinzel leading-tight">
                      {car.year} {car.make} {car.model}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">{car.variant}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-extrabold text-amber-600">
                      {formatINR(car.price)}
                    </p>
                    <p className="text-[10px] text-slate-400 font-semibold">
                      {car.numberOfOwners || '1st Owner'}
                    </p>
                  </div>
                </div>

                {/* DYNAMIC HIGHLIGHT PILLS (Not fixed!) */}
                <div className="grid grid-cols-3 gap-1.5 pt-2">
                  {pillsToDisplay.map((pill, idx) => (
                    <div key={idx} className="p-1.5 rounded-lg bg-slate-50 text-center">
                      <p className="text-[9px] text-slate-400 font-bold uppercase">{pill.label}</p>
                      <p className="text-[11px] font-extrabold text-slate-800">{pill.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
