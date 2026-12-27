import React, { useState, useMemo, useEffect } from 'react';
import { 
  Globe, 
  MapPin, 
  Search, 
  Clock, 
  Phone, 
  MessageCircle, 
  ChevronDown, 
  ChevronRight,
  X, 
  Tag, 
  Bookmark,
  SlidersHorizontal,
  RotateCcw,
  AlertCircle,
  Sparkles,
  Share2
} from 'lucide-react';
import { formatINR, maskName, API_BASE_URL, getCarTitle } from '../utils/format';
import indiaCatalogSeed from '../data/india_car_catalog_2011_2026.json';
import { 
  INDIAN_STATES, 
  STATE_CITIES_MAP, 
  BRAND_MODELS_MAP,
  POPULAR_BRANDS 
} from './SellExchangeModal';

export default function OnlineMarketScreen({
  cars = [],
  onSelectCar,
  onShareCar,
  onOpenSellModal,
  savedCarIds = [],
  onToggleSave,
  settings
}) {
  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [selectedModel, setSelectedModel] = useState('all');
  const [selectedState, setSelectedState] = useState('all');
  const [selectedCity, setSelectedCity] = useState('all');
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedKm, setSelectedKm] = useState('all');
  const [selectedPrice, setSelectedPrice] = useState('all');
  const [selectedOwners, setSelectedOwners] = useState('all');
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [masterBrands, setMasterBrands] = useState([]);
  const [carCatalog, setCarCatalog] = useState(() => indiaCatalogSeed?.catalog || {});

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/brands`)
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.data)) {
          setMasterBrands(data.data.map(b => b.name).filter(Boolean));
        }
      })
      .catch(() => {});

    fetch(`${API_BASE_URL}/api/car-catalog`)
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data && typeof data.data === 'object') {
          setCarCatalog(data.data);
        }
      })
      .catch(() => {});
  }, []);

  const brandOptions = useMemo(() => {
    const carMakes = cars.map(c => c.make).filter(Boolean);
    return Array.from(new Set([...masterBrands, ...POPULAR_BRANDS, ...carMakes]));
  }, [masterBrands, cars]);

  const isOnlineSalesEnabled = settings?.enableOnlineSales !== false;

  // Available models based on selected brand
  const availableModels = useMemo(() => {
    const modelsSet = new Set();
    if (selectedBrand !== 'all') {
      (BRAND_MODELS_MAP[selectedBrand] || []).forEach(m => modelsSet.add(m));
      const matchedBrand = Object.keys(carCatalog || {}).find(k => k.toLowerCase() === selectedBrand.toLowerCase());
      if (matchedBrand && carCatalog[matchedBrand]) {
        Object.keys(carCatalog[matchedBrand]).forEach(m => modelsSet.add(m));
      }
    }
    cars.forEach(c => {
      if ((selectedBrand === 'all' || c.make?.toLowerCase() === selectedBrand.toLowerCase()) && c.model) {
        modelsSet.add(c.model);
      }
    });
    return Array.from(modelsSet);
  }, [cars, selectedBrand, carCatalog]);

  // Available cities based on selected state
  const availableCities = useMemo(() => {
    if (selectedState === 'all' || !STATE_CITIES_MAP[selectedState]) {
      return [];
    }
    return STATE_CITIES_MAP[selectedState];
  }, [selectedState]);

  // Handle state change
  const handleStateChange = (stateVal) => {
    setSelectedState(stateVal);
    setSelectedCity('all');
  };

  // Handle brand change
  const handleBrandChange = (brandVal) => {
    setSelectedBrand(brandVal);
    setSelectedModel('all');
  };

  // Filter cars logic
  const filteredCars = useMemo(() => {
    return cars.filter((car) => {
      // Must be an online listing
      const isOnline = car.source === 'Online Sale' || car.listingType === 'online' || car.saleMethod === 'online';
      if (!isOnline) return false;

      // Brand Filter
      if (selectedBrand !== 'all') {
        if (!car.make || car.make.toLowerCase() !== selectedBrand.toLowerCase()) {
          return false;
        }
      }

      // Model Filter
      if (selectedModel !== 'all') {
        if (!car.model || !car.model.toLowerCase().includes(selectedModel.toLowerCase())) {
          return false;
        }
      }

      // State Filter
      if (selectedState !== 'all') {
        const carState = car.state || (car.location && car.location.split(',')[1]?.trim());
        if (!carState || !carState.toLowerCase().includes(selectedState.toLowerCase())) {
          return false;
        }
      }

      // City Filter
      if (selectedCity !== 'all') {
        const carCity = car.city || (car.location && car.location.split(',')[0]?.trim());
        if (!carCity || !carCity.toLowerCase().includes(selectedCity.toLowerCase())) {
          return false;
        }
      }

      // Year Filter
      if (selectedYear !== 'all') {
        const carYear = Number(car.year);
        if (selectedYear === '2019-older') {
          if (carYear > 2019) return false;
        } else if (carYear !== Number(selectedYear)) {
          return false;
        }
      }

      // KM (Odometer) Filter
      if (selectedKm !== 'all') {
        const carKm = typeof car.mileage === 'number' 
          ? car.mileage 
          : parseInt(String(car.mileage || car.km || '0').replace(/\D/g, ''), 10);

        if (selectedKm === 'under-5k' && carKm >= 5000) return false;
        if (selectedKm === 'under-10k' && carKm >= 10000) return false;
        if (selectedKm === 'under-25k' && carKm >= 25000) return false;
        if (selectedKm === 'under-50k' && carKm >= 50000) return false;
        if (selectedKm === 'above-50k' && carKm < 50000) return false;
      }

      // Price Filter
      if (selectedPrice !== 'all') {
        const p = Number(car.price || 0);
        if (selectedPrice === 'under-50l' && p >= 5000000) return false;
        if (selectedPrice === '50l-1cr' && (p < 5000000 || p >= 10000000)) return false;
        if (selectedPrice === '1cr-2cr' && (p < 10000000 || p >= 20000000)) return false;
        if (selectedPrice === '2cr-3cr' && (p < 20000000 || p >= 30000000)) return false;
        if (selectedPrice === '3cr-5cr' && (p < 30000000 || p >= 50000000)) return false;
        if (selectedPrice === 'above-5cr' && p < 50000000) return false;
      }

      // No of Owners Filter
      if (selectedOwners !== 'all') {
        const rawOwners = String(car.numberOfOwners || car.owners || '').toLowerCase();
        if (selectedOwners === '1st' && !rawOwners.includes('1') && !rawOwners.includes('single')) return false;
        if (selectedOwners === '2nd' && !rawOwners.includes('2')) return false;
        if (selectedOwners === '3rd+' && !rawOwners.includes('3') && !rawOwners.includes('4') && !rawOwners.includes('more')) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const make = car.make?.toLowerCase() || '';
        const model = car.model?.toLowerCase() || '';
        const location = car.location?.toLowerCase() || '';
        const city = car.city?.toLowerCase() || '';
        const state = car.state?.toLowerCase() || '';
        const year = String(car.year || '');
        if (!make.includes(q) && !model.includes(q) && !location.includes(q) && !city.includes(q) && !state.includes(q) && !year.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [
    cars, 
    selectedBrand, 
    selectedModel, 
    selectedState, 
    selectedCity, 
    selectedYear, 
    selectedKm, 
    selectedPrice, 
    selectedOwners, 
    searchQuery
  ]);

  const formatListedDateTime = (car) => {
    if (car.listedAtFormatted) return car.listedAtFormatted;
    const date = new Date(car.listedAt || car.createdAt || Date.now());
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const hasActiveFilters = 
    selectedBrand !== 'all' || 
    selectedModel !== 'all' || 
    selectedState !== 'all' || 
    selectedCity !== 'all' || 
    selectedYear !== 'all' || 
    selectedKm !== 'all' || 
    selectedPrice !== 'all' || 
    selectedOwners !== 'all' || 
    searchQuery.trim() !== '';

  const clearFilters = () => {
    setSelectedBrand('all');
    setSelectedModel('all');
    setSelectedState('all');
    setSelectedCity('all');
    setSelectedYear('all');
    setSelectedKm('all');
    setSelectedPrice('all');
    setSelectedOwners('all');
    setSearchQuery('');
  };

  return (
    <div className="max-w-7xl mx-auto w-full space-y-3 sm:space-y-4 px-2.5 sm:px-6 pt-2 pb-24 md:pb-12 animate-fadeIn">
      {/* Integrated Page Filters Section (Amber Theme Focus & Accents) */}
      <div className="space-y-2.5 pt-1">
        {/* Search Input Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search make, model, city (e.g. Porsche, GT3, Mumbai)..."
            className="w-full bg-slate-100/90 border border-slate-200 rounded-2xl pl-10 pr-9 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Primary Filter Dropdowns: Brand, Model, State, City */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {/* Brand Dropdown */}
          <div className="relative">
            <select
              value={selectedBrand}
              onChange={(e) => handleBrandChange(e.target.value)}
              className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white appearance-none pr-7 cursor-pointer truncate"
            >
              <option value="all">All Brands</option>
              {brandOptions.map(b => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Model Dropdown */}
          <div className="relative">
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white appearance-none pr-7 cursor-pointer truncate"
            >
              <option value="all">
                {selectedBrand !== 'all' ? `All ${selectedBrand} Models` : 'All Models'}
              </option>
              {availableModels.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* State / Region Dropdown */}
          <div className="relative">
            <select
              value={selectedState}
              onChange={(e) => handleStateChange(e.target.value)}
              className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white appearance-none pr-7 cursor-pointer truncate"
            >
              <option value="all">All States & UTs</option>
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* City Dropdown */}
          <div className="relative">
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              disabled={selectedState === 'all' || availableCities.length === 0}
              className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white appearance-none pr-7 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed truncate"
            >
              <option value="all">
                {selectedState === 'all' ? 'Select State First' : 'All Cities in State'}
              </option>
              {availableCities.map((ct) => (
                <option key={ct} value={ct}>{ct}</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Secondary Filter Toggle & Extra Dropdowns (Year, KM, Price, Owners) */}
        <div className="flex items-center justify-between pt-0.5">
          <button
            type="button"
            onClick={() => setShowMoreFilters(!showMoreFilters)}
            className="inline-flex items-center space-x-1.5 text-[11px] font-bold text-amber-800 hover:text-amber-950 cursor-pointer"
          >
            <SlidersHorizontal className="w-3 h-3 text-amber-600" />
            <span>{showMoreFilters ? 'Fewer Filters' : 'More Filters (Year, KM, Price, Owners)'}</span>
            <ChevronDown className={`w-3 h-3 transition-transform ${showMoreFilters ? 'rotate-180' : ''}`} />
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center space-x-1 text-[11px] font-bold text-slate-500 hover:text-amber-800 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset All</span>
            </button>
          )}
        </div>

        {/* Expanded Filters: Year, KM, Price, Owners */}
        {showMoreFilters && (
          <div className="grid grid-cols-2 gap-2 pt-1 animate-fadeIn">
            {/* Year Dropdown */}
            <div className="relative">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                Year
              </label>
              <div className="relative">
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="w-full bg-slate-100 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white appearance-none pr-7 cursor-pointer"
                >
                  <option value="all">All Years</option>
                  <option value="2025">2025</option>
                  <option value="2024">2024</option>
                  <option value="2023">2023</option>
                  <option value="2022">2022</option>
                  <option value="2021">2021</option>
                  <option value="2020">2020</option>
                  <option value="2019-older">2019 & Older</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Kilometers (KM) Dropdown */}
            <div className="relative">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                Kilometers
              </label>
              <div className="relative">
                <select
                  value={selectedKm}
                  onChange={(e) => setSelectedKm(e.target.value)}
                  className="w-full bg-slate-100 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white appearance-none pr-7 cursor-pointer"
                >
                  <option value="all">Any KM</option>
                  <option value="under-5k">Under 5,000 km</option>
                  <option value="under-10k">Under 10,000 km</option>
                  <option value="under-25k">Under 25,000 km</option>
                  <option value="under-50k">Under 50,000 km</option>
                  <option value="above-50k">Above 50,000 km</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Price Dropdown */}
            <div className="relative">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                Price Range
              </label>
              <div className="relative">
                <select
                  value={selectedPrice}
                  onChange={(e) => setSelectedPrice(e.target.value)}
                  className="w-full bg-slate-100 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white appearance-none pr-7 cursor-pointer"
                >
                  <option value="all">Any Price</option>
                  <option value="under-50l">Under ₹50 Lakh</option>
                  <option value="50l-1cr">₹50 Lakh - ₹1 Cr</option>
                  <option value="1cr-2cr">₹1 Cr - ₹2 Cr</option>
                  <option value="2cr-3cr">₹2 Cr - ₹3 Cr</option>
                  <option value="3cr-5cr">₹3 Cr - ₹5 Cr</option>
                  <option value="above-5cr">Above ₹5 Cr</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Number of Owners Dropdown */}
            <div className="relative">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                No. of Owners
              </label>
              <div className="relative">
                <select
                  value={selectedOwners}
                  onChange={(e) => setSelectedOwners(e.target.value)}
                  className="w-full bg-slate-100 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white appearance-none pr-7 cursor-pointer"
                >
                  <option value="all">Any Owners</option>
                  <option value="1st">1st Owner (Single)</option>
                  <option value="2nd">2nd Owner</option>
                  <option value="3rd+">3rd Owner & More</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>
        )}

        {/* Counter summary */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
          <span>
            Showing <strong className="text-slate-900 font-bold">{filteredCars.length}</strong> online {filteredCars.length === 1 ? 'car' : 'cars'}
          </span>
          {hasActiveFilters && (
            <span className="text-[10px] text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
              Filters Active
            </span>
          )}
        </div>
      </div>

      {/* Online Car Listings Feed: Exactly matches the requested Spotlight / Offline Card Format */}
      {filteredCars.length === 0 ? (
        <div className="p-8 rounded-3xl bg-white border border-amber-200/80 text-center space-y-3 shadow-sm mt-2">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <Globe className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 font-cinzel">
              No Online Listings Found
            </h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1 leading-relaxed">
              {hasActiveFilters 
                ? 'No direct owner vehicles match your active filters. Try clearing some filters to see all available cars.' 
                : 'There are currently no active direct owner listings in this directory.'}
            </p>
          </div>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="py-2 px-3.5 rounded-xl bg-slate-900 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center space-x-1.5 cursor-pointer shadow-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Filters</span>
            </button>
          ) : isOnlineSalesEnabled ? (
            <button
              type="button"
              onClick={onOpenSellModal}
              className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-700 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center space-x-1.5 cursor-pointer shadow-md shadow-amber-600/30"
            >
              <Tag className="w-3.5 h-3.5" />
              <span>List Your Car First</span>
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5 pt-1">
          {filteredCars.map((car) => {
            const isSaved = savedCarIds.includes(car.id);
            const rawCoverImage = car.images?.[0];
            const isPlaceholder = !rawCoverImage || rawCoverImage.startsWith('data:image/png;base64,iVBORw0KGgo');
            const coverImage = isPlaceholder
              ? (car.make?.toLowerCase().includes('ferrari')
                  ? 'https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=1200&q=80'
                  : 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=80')
              : rawCoverImage;
            const ownerPhone = car.ownerInfo?.phone || car.sellerPhone;
            const rawOwnerName = car.ownerInfo?.name || car.sellerName || 'Verified Owner';
            const maskedOwnerName = maskName(rawOwnerName);

            // Dynamic highlight pills for 3-box telemetry
            const rawPillsToDisplay = car.highlightPills && car.highlightPills.length > 0
              ? car.highlightPills.slice(0, 3)
              : [
                  { label: 'POWER', value: car.horsepower ? `${car.horsepower} HP` : (typeof car.mileage === 'number' ? `${car.mileage.toLocaleString()} km` : `${car.mileage || 'Low km'}`) },
                  { label: '0-100', value: car.acceleration || (car.fuelType || 'Petrol') },
                  { label: 'SCORE', value: `${car.inspectionScore || 98}/100` }
                ];
            const pillsToDisplay = settings?.enableInspectionReport === false
              ? rawPillsToDisplay.filter(p => !/score/i.test(p.label || ''))
              : rawPillsToDisplay;

            return (
              <div
                key={car.id}
                onClick={() => onSelectCar(car)}
                className="relative rounded-3xl overflow-hidden border border-amber-200/90 bg-white shadow-md hover:border-amber-400 transition-all cursor-pointer group"
              >
                {/* Image Section: Exact aspect-[16/10] matching Spotlight Drop format */}
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                  <img
                    src={coverImage}
                    alt={`${car.year} ${car.make} ${car.model}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

                  {/* Top Badges */}
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[10px] font-black uppercase tracking-widest flex items-center space-x-1 shadow-md">
                      <Globe className="w-3 h-3 text-white" />
                      <span>Direct Owner</span>
                    </span>

                    <div className="flex items-center space-x-1.5">
                      {onShareCar && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onShareCar(car);
                          }}
                          className="p-2 rounded-full bg-white/90 hover:bg-white backdrop-blur-md text-slate-800 border border-white/40 shadow-sm cursor-pointer transition-colors"
                          title="Share Listing"
                          aria-label={`Share ${getCarTitle(car)}`}
                        >
                          <Share2 className="w-3.5 h-3.5 text-slate-700" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onToggleSave) onToggleSave(car.id);
                        }}
                        className="p-2 rounded-full bg-white/90 backdrop-blur-md text-slate-800 border border-white/40 shadow-sm cursor-pointer"
                      >
                        <Bookmark
                          className={`w-3.5 h-3.5 ${isSaved ? 'fill-amber-600 text-amber-600' : 'text-slate-700'}`}
                        />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Vehicle Specs & Title: EXACT format from user's screenshot */}
                <div className="p-5 space-y-3 bg-white">
                  <div className="flex items-start justify-between">
                    <div>
                      {car.title?.trim() ? (
                        <h2 className="text-xl font-bold text-slate-900 font-cinzel leading-tight">
                          {car.title.trim()}
                        </h2>
                      ) : (
                        <>
                          <p className="text-[11px] font-bold text-amber-700 uppercase tracking-widest">
                            {car.year} • {car.make}
                          </p>
                          <h2 className="text-xl font-bold text-slate-900 font-cinzel leading-tight mt-0.5">
                            {car.model}
                          </h2>
                        </>
                      )}
                      <p className="text-xs text-slate-500 font-medium mt-0.5">
                        Seller: <strong className="text-slate-700">{maskedOwnerName}</strong>
                      </p>
                    </div>

                    {/* Location Badge (matching Showroom badge position) */}
                    <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 shrink-0">
                      {car.city || car.location?.split(',')[0] || 'India'}
                    </span>
                  </div>

                  {/* 3-Column Specification Telemetry Pills (Matching user's screenshot exactly!) */}
                  <div className={`grid ${pillsToDisplay.length === 2 ? 'grid-cols-2' : 'grid-cols-3'} gap-2 pt-1`}>
                    {pillsToDisplay.map((pill, idx) => (
                      <div key={idx} className="p-2 rounded-xl bg-slate-50 text-center">
                        <p className="text-[10px] text-slate-400 font-bold uppercase">{pill.label}</p>
                        <p className="text-xs font-extrabold text-slate-900 mt-0.5">{pill.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Price, Listed Timestamp & Actions */}
                  <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                    <div className="min-w-0">
                      <p className="text-[10px] text-slate-400 font-medium">Owner Asking Price</p>
                      <p className="text-lg font-black text-amber-600 font-cinzel whitespace-nowrap">
                        {car.price ? formatINR(car.price) : 'Price on Request'}
                      </p>
                      {/* Clean inline listed timestamp without blue box and without days left */}
                      <p className="text-[10.5px] text-slate-400 flex items-center space-x-1 mt-0.5">
                        <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>Listed {formatListedDateTime(car)}</span>
                      </p>
                    </div>

                    <div className="flex items-center space-x-2" onClick={(e) => e.stopPropagation()}>
                      {ownerPhone && (
                        <>
                          <a
                            href={`tel:${ownerPhone.replace(/[^\d+]/g, '')}`}
                            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 transition-colors shadow-2xs"
                            title="Call Owner Directly"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>
                          <a
                            href={`https://wa.me/${ownerPhone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello, I saw your online listing for the ${getCarTitle(car)} on AutoVault (${car.price ? formatINR(car.price) : ''}) and would like to inquire.`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-2xs"
                            title="WhatsApp Owner"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        </>
                      )}

                      <div className="flex items-center space-x-0.5 text-xs font-bold text-slate-800 group-hover:text-amber-600 transition-colors pl-1">
                        <span>Details</span>
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    </div>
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
