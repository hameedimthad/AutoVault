import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Search, 
  ShieldCheck, 
  Video, 
  Bookmark, 
  CarFront, 
  Layers,
  Fuel,
  Cpu,
  Sparkles,
  RotateCcw,
  X,
  ArrowLeft,
  ArrowUpDown,
  ChevronDown,
  Check,
  Share2
} from 'lucide-react';
import { formatINR, API_BASE_URL, getCarTitle } from '../utils/format';

export const getCarBodyType = (car) => {
  if (car.bodyType) return car.bodyType;
  const str = `${car.make} ${car.model} ${car.variant || ''}`.toLowerCase();
  if (str.includes('spider') || str.includes('convertible') || str.includes('cabriolet')) return 'Convertible';
  if (str.includes('g 63') || str.includes('suv') || str.includes('rover') || str.includes('defender') || str.includes('cullinan') || str.includes('urus')) return 'SUV';
  if (str.includes('avant') || str.includes('estate') || str.includes('wagon')) return 'Estate / Avant';
  if (str.includes('sedan') || str.includes('saloon') || str.includes('flying spur') || str.includes('ghost') || str.includes('s-class') || str.includes('7 series')) return 'Sedan';
  return 'Coupe';
};

export const getCarFuelType = (car) => {
  if (car.fuelType) {
    const f = car.fuelType.toLowerCase();
    if (f.includes('electric') || f.includes('ev')) return 'Electric';
    if (f.includes('hybrid')) return 'Hybrid';
    if (f.includes('diesel')) return 'Diesel';
    return 'Petrol';
  }
  return 'Petrol';
};

export const getCarTransmission = (car) => {
  if (car.transmission) {
    const t = car.transmission.toLowerCase();
    if (t.includes('pdk') || t.includes('dual-clutch') || t.includes('f1') || t.includes('dct')) return 'Dual-Clutch (PDK / DCT)';
    if (t.includes('manual')) return 'Manual';
    return 'Automatic';
  }
  return 'Automatic';
};

export const getCarOwnerLabel = (car) => {
  const raw = String(car.numberOfOwners || '').toLowerCase();
  if (raw.includes('brand new') || raw.includes('unregistered') || car.previousOwners === 0) return 'Brand New';
  if (raw.includes('1st') || raw.includes('first') || raw.includes('single') || car.previousOwners === 1) return '1st Owner';
  if (raw.includes('2nd') || raw.includes('second') || car.previousOwners === 2) return '2nd Owner';
  if (raw.includes('3rd') || raw.includes('third') || raw.includes('4th') || (Number(car.previousOwners) || 0) >= 3) return '3rd+ Owner';
  return '1st Owner';
};

const PRICE_MILESTONES = [
  { value: 500000, label: '₹5 Lakh' },
  { value: 1000000, label: '₹10 Lakh' },
  { value: 1500000, label: '₹15 Lakh' },
  { value: 2500000, label: '₹25 Lakh' },
  { value: 4000000, label: '₹40 Lakh' },
  { value: 5000000, label: '₹50 Lakh' },
  { value: 7500000, label: '₹75 Lakh' },
  { value: 10000000, label: '₹1 Cr' },
  { value: 15000000, label: '₹1.5 Cr' },
  { value: 20000000, label: '₹2 Cr' },
  { value: 25000000, label: '₹2.5 Cr' },
  { value: 30000000, label: '₹3 Cr' },
  { value: 35000000, label: '₹3.5 Cr' },
  { value: 40000000, label: '₹4 Cr' },
  { value: 50000000, label: '₹5 Cr' }
];

// Default high-resolution fallback thumbnails for Body Styles from Brand Master Suite
const DEFAULT_BODY_IMAGES = {
  'Coupe': 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=240&q=80',
  'Convertible': 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=240&q=80',
  'SUV': 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=240&q=80',
  'Estate / Avant': 'https://images.unsplash.com/photo-1541348263662-e0c8de4259ba?auto=format&fit=crop&w=240&q=80',
  'Sedan': 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=240&q=80'
};

const DEFAULT_BRAND_LOGOS = {
  'Porsche': 'https://www.carlogos.org/car-logos/porsche-logo.png',
  'Ferrari': 'https://www.carlogos.org/car-logos/ferrari-logo.png',
  'Mercedes-AMG': 'https://www.carlogos.org/car-logos/mercedes-benz-logo.png',
  'Mercedes-Benz': 'https://www.carlogos.org/car-logos/mercedes-benz-logo.png',
  'Aston Martin': 'https://www.carlogos.org/car-logos/aston-martin-logo.png',
  'Audi': 'https://www.carlogos.org/car-logos/audi-logo.png',
  'Land Rover': 'https://www.carlogos.org/car-logos/land-rover-logo.png',
  'BMW': 'https://www.carlogos.org/car-logos/bmw-logo.png',
  'Lamborghini': 'https://www.carlogos.org/car-logos/lamborghini-logo.png',
  'Bentley': 'https://www.carlogos.org/car-logos/bentley-logo.png',
  'Rolls-Royce': 'https://www.carlogos.org/car-logos/rolls-royce-logo.png'
};

// Default Hierarchies specified by User:
// Brand -> Body -> Fuel -> Transmission
// Body -> Brand -> Fuel -> Transmission
// Fuel -> Brand -> Body -> Transmission
// Transmission -> Brand -> Body -> Fuel
const DEFAULT_HIERARCHIES = {
  brand: ['brand', 'bodyType', 'fuelType', 'transmission'],
  bodyType: ['bodyType', 'brand', 'fuelType', 'transmission'],
  fuelType: ['fuelType', 'brand', 'bodyType', 'transmission'],
  transmission: ['transmission', 'brand', 'bodyType', 'fuelType']
};

export default function FleetCatalogScreen({ 
  cars = [], 
  onSelectCar, 
  onStartLiveTour, 
  onShareCar,
  savedCarIds = [], 
  onToggleSave,
  socket,
  settings 
}) {
  const [search, setSearch] = useState('');
  
  // TOP DISPLAY LAYOUT SELECTOR: 'brand' (default), 'bodyType', 'fuelType', 'transmission'
  const [viewMode, setViewMode] = useState('brand');

  // Hierarchy Step Values
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [selectedBodyType, setSelectedBodyType] = useState('All');
  const [selectedFuelType, setSelectedFuelType] = useState('All');
  const [selectedTransmission, setSelectedTransmission] = useState('All');
  const [onlyVideoCallable, setOnlyVideoCallable] = useState(false);

  // Additional Attribute Filters & Sort
  const [priceFrom, setPriceFrom] = useState('');
  const [priceTo, setPriceTo] = useState('');
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');
  const [selectedOwners, setSelectedOwners] = useState([]);
  const [sortBy, setSortBy] = useState('default');
  const [openFilterMenu, setOpenFilterMenu] = useState(null); // 'price' | 'owners' | 'year' | 'sort' | null
  const filterBarRef = useRef(null);

  useEffect(() => {
    if (!openFilterMenu) return;
    const handleOutside = (e) => {
      if (filterBarRef.current && !filterBarRef.current.contains(e.target)) {
        setOpenFilterMenu(null);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpenFilterMenu(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [openFilterMenu]);

  // Dynamic Fleet Attributes, Brands & Configurable Hierarchy Orders from Admin Panel
  const [fleetAttributes, setFleetAttributes] = useState({
    bodyTypes: [],
    fuelTypes: [],
    transmissions: []
  });
  const [brandsMaster, setBrandsMaster] = useState([]);
  const [configuredHierarchies, setConfiguredHierarchies] = useState(DEFAULT_HIERARCHIES);

  // Fetch dynamic master suite data & hierarchy configs
  useEffect(() => {
    const fetchMasterData = async () => {
      try {
        const [attrRes, brandRes, hierRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/fleet-attributes`).then(r => r.json()).catch(() => ({})),
          fetch(`${API_BASE_URL}/api/brands`).then(r => r.json()).catch(() => ({})),
          fetch(`${API_BASE_URL}/api/filter-hierarchies`).then(r => r.json()).catch(() => ({}))
        ]);

        if (attrRes.success && attrRes.data) setFleetAttributes(attrRes.data);
        if (brandRes.success && brandRes.data) setBrandsMaster(brandRes.data);
        if (hierRes.success && hierRes.data) setConfiguredHierarchies(hierRes.data);
      } catch (err) {
        console.error('Error loading master data for fleet catalog:', err);
      }
    };

    fetchMasterData();

    if (socket) {
      socket.on('fleet-attributes-updated', (updated) => {
        if (updated) setFleetAttributes(updated);
      });
      socket.on('brands-updated', (updated) => {
        if (updated) setBrandsMaster(updated);
      });
      socket.on('filter-hierarchies-updated', (updated) => {
        if (updated) setConfiguredHierarchies(updated);
      });
    }
  }, [socket]);

  // Current active hierarchy order for the selected viewMode
  const activeHierarchy = useMemo(() => {
    return configuredHierarchies[viewMode] || DEFAULT_HIERARCHIES[viewMode] || [viewMode, 'brand', 'bodyType', 'fuelType', 'transmission'].filter((v, i, a) => a.indexOf(v) === i);
  }, [configuredHierarchies, viewMode]);

  // Helpers to get value by dimension
  const getDimensionValue = (dim) => {
    switch (dim) {
      case 'brand': return selectedBrand;
      case 'bodyType': return selectedBodyType;
      case 'fuelType': return selectedFuelType;
      case 'transmission': return selectedTransmission;
      default: return 'All';
    }
  };

  const setDimensionValue = (dim, val) => {
    switch (dim) {
      case 'brand': setSelectedBrand(val); break;
      case 'bodyType': setSelectedBodyType(val); break;
      case 'fuelType': setSelectedFuelType(val); break;
      case 'transmission': setSelectedTransmission(val); break;
      default: break;
    }
  };

  // Determine which step in the hierarchy is currently active in the vertical rail
  const currentStepIndex = useMemo(() => {
    // If Step 0 is not selected, we are on Step 0
    if (getDimensionValue(activeHierarchy[0]) === 'All') return 0;
    // If Step 1 is not selected, we are on Step 1
    if (getDimensionValue(activeHierarchy[1]) === 'All') return 1;
    // If Step 2 is not selected, we are on Step 2
    if (getDimensionValue(activeHierarchy[2]) === 'All') return 2;
    // Otherwise on Step 3
    return 3;
  }, [activeHierarchy, selectedBrand, selectedBodyType, selectedFuelType, selectedTransmission]);

  const activeDimension = activeHierarchy[currentStepIndex];

  // Helper to get body style image from Master Suite
  const getBodyStyleImage = (bodyName) => {
    if (!bodyName) return DEFAULT_BODY_IMAGES['Coupe'];
    const found = fleetAttributes.bodyTypes?.find(
      b => b.name?.toLowerCase() === bodyName.toLowerCase() || b.id?.toLowerCase() === bodyName.toLowerCase()
    );
    if (found?.imageUrl) return found.imageUrl;
    return DEFAULT_BODY_IMAGES[bodyName] || DEFAULT_BODY_IMAGES['Coupe'];
  };

  // Helper to get brand logo from Master Suite
  const getBrandLogo = (brandName) => {
    if (!brandName) return null;
    const found = brandsMaster.find(b => b.name?.toLowerCase() === brandName.toLowerCase());
    if (found?.logoUrl) return found.logoUrl;
    return DEFAULT_BRAND_LOGOS[brandName] || null;
  };

  // Reset filter selections when top display layout mode changes
  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    setSelectedBrand('All');
    setSelectedBodyType('All');
    setSelectedFuelType('All');
    setSelectedTransmission('All');
  };

  const handleResetAllFilters = () => {
    setSelectedBrand('All');
    setSelectedBodyType('All');
    setSelectedFuelType('All');
    setSelectedTransmission('All');
    setOnlyVideoCallable(false);
    setPriceFrom('');
    setPriceTo('');
    setYearFrom('');
    setYearTo('');
    setSelectedOwners([]);
    setSortBy('default');
    setSearch('');
  };

  const toggleOwnerOption = (ownerLabel) => {
    setSelectedOwners(prev =>
      prev.includes(ownerLabel) ? prev.filter(o => o !== ownerLabel) : [...prev, ownerLabel]
    );
  };

  // Step Back in Hierarchy
  const handleStepBack = () => {
    if (currentStepIndex === 0) return;
    const prevIndex = currentStepIndex - 1;
    // Reset previous dimension to 'All'
    setDimensionValue(activeHierarchy[prevIndex], 'All');
    // Also reset any later dimensions
    for (let i = prevIndex + 1; i < activeHierarchy.length; i++) {
      setDimensionValue(activeHierarchy[i], 'All');
    }
  };

  // Cars matching global non-hierarchy filters (Search, 1-on-1 Video, Price From-To, Year From-To, Multi-Select Owners)
  const attributeFilteredCars = useMemo(() => {
    const minP = priceFrom !== '' ? Number(priceFrom) : null;
    const maxP = priceTo !== '' ? Number(priceTo) : null;
    const minY = yearFrom !== '' ? Number(yearFrom) : null;
    const maxY = yearTo !== '' ? Number(yearTo) : null;

    return cars.filter(c => {
      const ownerLabel = getCarOwnerLabel(c);
      const carPrice = Number(c.price) || 0;
      const carYear = Number(c.year) || 0;

      const matchesSearch = !search ||
        (c.title || '').toLowerCase().includes(search.toLowerCase()) ||
        c.make.toLowerCase().includes(search.toLowerCase()) ||
        c.model.toLowerCase().includes(search.toLowerCase()) ||
        c.variant?.toLowerCase().includes(search.toLowerCase());

      const matchesVideo = !onlyVideoCallable || c.enableVideoCalling === true;
      const matchesPrice = (minP === null || carPrice >= minP) && (maxP === null || carPrice <= maxP);
      const matchesYear = (minY === null || carYear >= minY) && (maxY === null || carYear <= maxY);
      const matchesOwners = selectedOwners.length === 0 || selectedOwners.includes(ownerLabel);

      return matchesSearch && matchesVideo && matchesPrice && matchesYear && matchesOwners;
    });
  }, [cars, search, onlyVideoCallable, priceFrom, priceTo, yearFrom, yearTo, selectedOwners]);

  const hasAttributeFilters = Boolean(
    search || onlyVideoCallable || priceFrom !== '' || priceTo !== '' || yearFrom !== '' || yearTo !== '' || selectedOwners.length > 0
  );

  // Subset of attribute-filtered cars matching all hierarchy steps prior to currentStepIndex
  const currentStepCarSubset = useMemo(() => {
    let subset = attributeFilteredCars;
    for (let i = 0; i < currentStepIndex; i++) {
      const dim = activeHierarchy[i];
      const val = getDimensionValue(dim);
      if (val !== 'All') {
        subset = subset.filter(c => {
          if (dim === 'brand') return c.make === val;
          if (dim === 'bodyType') return getCarBodyType(c) === val;
          if (dim === 'fuelType') return getCarFuelType(c) === val;
          if (dim === 'transmission') return getCarTransmission(c) === val;
          return true;
        });
      }
    }
    return subset;
  }, [attributeFilteredCars, activeHierarchy, currentStepIndex, selectedBrand, selectedBodyType, selectedFuelType, selectedTransmission]);

  // Distinct values present in cars matching current upstream & attribute filters (only matching shown on vertical bar)
  const availableOptionsForCurrentStep = useMemo(() => {
    if (activeDimension === 'brand') {
      return [...new Set(currentStepCarSubset.map(c => c.make))].filter(Boolean);
    }
    if (activeDimension === 'bodyType') {
      const present = [...new Set(currentStepCarSubset.map(c => getCarBodyType(c)))].filter(Boolean);
      if (currentStepIndex === 0 && !hasAttributeFilters) {
        const standard = ['Coupe', 'Convertible', 'SUV', 'Estate / Avant', 'Sedan'];
        return [...new Set([...standard, ...present])];
      }
      return present;
    }
    if (activeDimension === 'fuelType') {
      return [...new Set(currentStepCarSubset.map(c => getCarFuelType(c)))].filter(Boolean);
    }
    if (activeDimension === 'transmission') {
      return [...new Set(currentStepCarSubset.map(c => getCarTransmission(c)))].filter(Boolean);
    }
    return [];
  }, [currentStepCarSubset, activeDimension, currentStepIndex, hasAttributeFilters]);

  // Distinct Years & Owners available in current fleet
  const availableYears = useMemo(() => {
    const yrs = [...new Set(cars.map(c => Number(c.year)).filter(y => Number.isFinite(y) && y > 1900))];
    return yrs.sort((a, b) => a - b);
  }, [cars]);

  const availableOwners = useMemo(() => {
    const canonical = ['Brand New', '1st Owner', '2nd Owner', '3rd+ Owner'];
    const present = new Set(cars.map(c => getCarOwnerLabel(c)));
    const base = ['1st Owner', '2nd Owner', '3rd+ Owner'];
    const list = canonical.filter(o => present.has(o) || base.includes(o));
    return list;
  }, [cars]);

  // Final Filtered & Sorted Vehicles
  const finalFilteredCars = useMemo(() => {
    const filtered = attributeFilteredCars.filter(c => {
      const bType = getCarBodyType(c);
      const fType = getCarFuelType(c);
      const tType = getCarTransmission(c);

      const matchesBrand = selectedBrand === 'All' || c.make === selectedBrand;
      const matchesBody = selectedBodyType === 'All' || bType === selectedBodyType;
      const matchesFuel = selectedFuelType === 'All' || fType === selectedFuelType;
      const matchesTransmission = selectedTransmission === 'All' || tType === selectedTransmission;

      return matchesBrand && matchesBody && matchesFuel && matchesTransmission;
    });

    if (sortBy === 'default') return filtered;

    return [...filtered].sort((a, b) => {
      const priceA = Number(a.price) || 0;
      const priceB = Number(b.price) || 0;
      const yearA = Number(a.year) || 0;
      const yearB = Number(b.year) || 0;
      const mileageA = Number(a.mileage) || 0;
      const mileageB = Number(b.mileage) || 0;

      if (sortBy === 'price-asc') return priceA - priceB;
      if (sortBy === 'price-desc') return priceB - priceA;
      if (sortBy === 'year-desc') return yearB - yearA;
      if (sortBy === 'year-asc') return yearA - yearB;
      if (sortBy === 'mileage-asc') return mileageA - mileageB;
      return 0;
    });
  }, [attributeFilteredCars, selectedBrand, selectedBodyType, selectedFuelType, selectedTransmission, sortBy]);

  const hasActiveFilters = selectedBrand !== 'All' || selectedBodyType !== 'All' || selectedFuelType !== 'All' || selectedTransmission !== 'All' || hasAttributeFilters || sortBy !== 'default';

  // Breadcrumb string
  const breadcrumbParts = useMemo(() => {
    const parts = [];
    activeHierarchy.forEach(dim => {
      const val = getDimensionValue(dim);
      if (val !== 'All') {
        parts.push(val);
      }
    });
    return parts;
  }, [activeHierarchy, selectedBrand, selectedBodyType, selectedFuelType, selectedTransmission]);

  return (
    <div className="h-full max-h-full flex-1 min-h-0 max-w-7xl mx-auto w-full bg-white flex flex-col overflow-hidden">
      {/* 1. TOP HEADER & SEARCH BAR (Exact same search bar as Discover page) */}
      <div className="px-2.5 sm:px-5 pt-2.5 sm:pt-3 pb-2 bg-white border-b border-slate-100 sticky top-0 z-20 shadow-2xs space-y-2.5 shrink-0">
        
        {/* Same Search Bar as on Discover/Home page */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search luxury inventory (e.g. 911 GT3, F8, V8)..."
            className="w-full bg-slate-100/80 border border-slate-200 rounded-2xl pl-10 pr-8 py-3 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-amber-500 font-medium transition-all"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 2. DISPLAY LAYOUT SELECTOR ON TOP (Pure White Area) */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Display Layout:
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetAllFilters}
                className="text-[11px] font-bold text-amber-700 hover:text-amber-900 flex items-center space-x-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset All</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-4 gap-1.5 bg-white p-1 rounded-2xl border border-slate-200 shadow-2xs">
            {[
              { id: 'brand', label: 'Brand', icon: Sparkles },
              { id: 'bodyType', label: 'Body', icon: Layers },
              { id: 'fuelType', label: 'Fuel', icon: Fuel },
              { id: 'transmission', label: 'Transmission', icon: Cpu }
            ].map(tab => {
              const Icon = tab.icon;
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleViewModeChange(tab.id)}
                  className={`py-1.5 px-1.5 rounded-xl font-extrabold uppercase flex items-center justify-center space-x-1 transition-all cursor-pointer h-8 text-[10.5px] tracking-tight ${
                    active 
                      ? 'bg-amber-600 text-white shadow-xs' 
                      : 'text-slate-700 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3 h-3 flex-shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. SPLIT SCREEN: PURE WHITE VERTICAL FILTER RAIL + RIGHT 2-COLUMN PRODUCT GRID (INDEPENDENT SCROLLING) */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        
        {/* ======================================================== */}
        {/* LEFT VERTICAL FILTER RAIL (Pure White Background, Internal Stepped Hierarchy) */}
        {/* ======================================================== */}
        <aside 
          className="w-[92px] sm:w-32 md:w-44 lg:w-52 shrink-0 h-full bg-white border-r border-slate-200 flex flex-col py-2 pb-24 md:pb-8 space-y-1 overflow-y-auto no-scrollbar overscroll-contain"
          style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}
        >
          
          {/* BACK BUTTON AT THE TOP OF THE VERTICAL BAR (when drilled down) */}
          {currentStepIndex > 0 && (
            <button
              type="button"
              onClick={handleStepBack}
              className="w-full py-2 px-1 flex flex-col items-center justify-center text-slate-700 hover:text-amber-800 bg-white cursor-pointer mb-1 transition-all group"
              title="Back"
            >
              <div className="w-11 h-11 rounded-xl border border-slate-200 flex items-center justify-center bg-white group-hover:border-amber-400 group-hover:text-amber-700 transition-all shadow-2xs">
                <ArrowLeft className="w-5 h-5 text-slate-700 group-hover:text-amber-700 transition-colors" />
              </div>
            </button>
          )}

          {/* "All" Tile (Shown in ALL hierarchy levels as requested) */}
          {(() => {
            const isAllActive = getDimensionValue(activeDimension) === 'All';
            const allCount = currentStepCarSubset.length;

            return (
              <button
                type="button"
                onClick={() => {
                  setDimensionValue(activeDimension, 'All');
                }}
                className={`w-full py-2 px-1 flex flex-col items-center justify-center transition-all cursor-pointer relative ${
                  isAllActive
                    ? 'bg-white shadow-2xs text-amber-700 font-extrabold'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                {isAllActive && (
                  <span className="absolute left-0 top-0 bottom-0 w-[3.5px] bg-amber-600 rounded-r-md"></span>
                )}
                <div className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-1 transition-all ${
                  isAllActive
                    ? 'bg-amber-50 border-amber-300 text-amber-700 shadow-2xs'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}>
                  <CarFront className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold text-center leading-tight">All</span>
                <span className="text-[10px] opacity-70">({allCount})</span>
              </button>
            );
          })()}

          {/* DYNAMIC HIERARCHY OPTIONS FOR CURRENT STEP */}
          {availableOptionsForCurrentStep.map(opt => {
            const isSel = getDimensionValue(activeDimension) === opt;
            
            // Count matching cars within the current hierarchy step's scoped subset
            const count = currentStepCarSubset.filter(c => {
              if (activeDimension === 'brand') return c.make === opt;
              if (activeDimension === 'bodyType') return getCarBodyType(c) === opt;
              if (activeDimension === 'fuelType') return getCarFuelType(c) === opt;
              if (activeDimension === 'transmission') return getCarTransmission(c) === opt;
              return true;
            }).length;

            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setDimensionValue(activeDimension, opt);
                }}
                className={`w-full py-2 px-1 flex flex-col items-center justify-center transition-all cursor-pointer relative ${
                  isSel
                    ? 'bg-white shadow-2xs text-amber-800 font-extrabold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {/* Active Left Indicator Bar */}
                {isSel && (
                  <span className="absolute left-0 top-0 bottom-0 w-[3.5px] bg-amber-600 rounded-r-md"></span>
                )}

                {/* THUMBNAIL / ICON BY DIMENSION */}
                {/* 1. Body Style Thumbnail Image */}
                {activeDimension === 'bodyType' && (
                  <div className={`w-11 h-11 rounded-xl overflow-hidden mb-1 border transition-all ${
                    isSel 
                      ? 'border-amber-600 ring-2 ring-amber-600/20 shadow-xs' 
                      : 'border-slate-200 bg-white'
                  }`}>
                    <img
                      src={getBodyStyleImage(opt)}
                      alt={opt}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = DEFAULT_BODY_IMAGES['Coupe'];
                      }}
                    />
                  </div>
                )}

                {/* 2. Brand Logo */}
                {activeDimension === 'brand' && (
                  <div className={`w-11 h-11 rounded-xl p-1 mb-1 border flex items-center justify-center bg-white ${
                    isSel 
                      ? 'border-amber-600 ring-2 ring-amber-600/20 shadow-xs' 
                      : 'border-slate-200'
                  }`}>
                    {getBrandLogo(opt) ? (
                      <img src={getBrandLogo(opt)} alt={opt} className="max-h-7 max-w-7 object-contain" />
                    ) : (
                      <Sparkles className="w-5 h-5 text-amber-600" />
                    )}
                  </div>
                )}

                {/* 3. Fuel Icon */}
                {activeDimension === 'fuelType' && (
                  <div className={`w-10 h-10 rounded-xl mb-1 border flex items-center justify-center bg-white ${
                    isSel ? 'border-amber-600 bg-amber-50 text-amber-800' : 'border-slate-200 text-slate-600'
                  }`}>
                    <Fuel className="w-5 h-5" />
                  </div>
                )}

                {/* 4. Transmission Icon */}
                {activeDimension === 'transmission' && (
                  <div className={`w-10 h-10 rounded-xl mb-1 border flex items-center justify-center bg-white ${
                    isSel ? 'border-amber-600 bg-amber-50 text-amber-800' : 'border-slate-200 text-slate-600'
                  }`}>
                    <Cpu className="w-5 h-5" />
                  </div>
                )}

                {/* Option Label */}
                <span className="text-[11px] font-bold text-center leading-tight line-clamp-2 px-0.5">
                  {opt.split(' ')[0]}
                </span>
                <span className={`text-[10px] font-semibold ${isSel ? 'text-amber-700' : 'text-slate-400'}`}>
                  ({count})
                </span>
              </button>
            );
          })}
        </aside>

        {/* ======================================================== */}
        {/* RIGHT MAIN AREA: 2-COLUMN PRODUCT GRID (INDEPENDENT SCROLLING) */}
        {/* ======================================================== */}
        <main 
          className="flex-1 min-w-0 h-full bg-white p-2.5 sm:p-4 pb-24 md:pb-8 space-y-2.5 sm:space-y-4 overflow-y-auto overscroll-contain no-scrollbar"
          style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}
        >
          
          {/* SUB-HEADER: CATEGORY TITLE & 1-ON-1 VIDEO TOGGLE */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 flex items-center justify-between gap-2 shadow-2xs">
            <div className="flex items-center space-x-1.5 min-w-0 pr-1">
              <span className="text-[11px] font-black uppercase text-slate-700 tracking-tight truncate">
                {breadcrumbParts.length > 0 ? breadcrumbParts.join(' • ') : 'All Inventory'}
              </span>
              <span className="text-[11px] font-bold text-slate-400 shrink-0">({finalFilteredCars.length} items)</span>
            </div>

            {/* 1-on-1 Toggle Switch (Shortened label) */}
            <button
              type="button"
              onClick={() => setOnlyVideoCallable(!onlyVideoCallable)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center space-x-1 cursor-pointer transition-all border shrink-0 ${
                onlyVideoCallable 
                  ? 'bg-amber-500 text-white border-amber-600 shadow-2xs' 
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              <Video className="w-3 h-3" />
              <span>1-on-1</span>
            </button>
          </div>

          {/* COMPACT DROPDOWN BAR: PRICE (FROM-TO), OWNERS (CHECKBOXES), YEAR (FROM-TO), SORT */}
          {(() => {
            const fmtMilestone = (val) => PRICE_MILESTONES.find(m => String(m.value) === String(val))?.label || formatINR(Number(val));
            const priceLabel =
              priceFrom !== '' && priceTo !== ''
                ? `${fmtMilestone(priceFrom)} – ${fmtMilestone(priceTo)}`
                : priceFrom !== ''
                ? `Price ≥ ${fmtMilestone(priceFrom)}`
                : priceTo !== ''
                ? `Price ≤ ${fmtMilestone(priceTo)}`
                : 'Price: All';

            const ownersLabel =
              selectedOwners.length === 0
                ? 'Owners: All'
                : selectedOwners.length === 1
                ? selectedOwners[0]
                : `Owners (${selectedOwners.length})`;

            const yearLabel =
              yearFrom !== '' && yearTo !== ''
                ? yearFrom === yearTo
                  ? `Year: ${yearFrom}`
                  : `${yearFrom} – ${yearTo}`
                : yearFrom !== ''
                ? `Year ≥ ${yearFrom}`
                : yearTo !== ''
                ? `Year ≤ ${yearTo}`
                : 'Year: All';

            const SORT_OPTIONS = [
              { id: 'default', label: 'Featured' },
              { id: 'price-asc', label: 'Price: Low to High' },
              { id: 'price-desc', label: 'Price: High to Low' },
              { id: 'year-desc', label: 'Year: Newest First' },
              { id: 'year-asc', label: 'Year: Oldest First' },
              { id: 'mileage-asc', label: 'Mileage: Lowest First' }
            ];
            const activeSortLabel = SORT_OPTIONS.find(s => s.id === sortBy)?.label || 'Featured';

            return (
              <div ref={filterBarRef} className="relative z-20 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2">
                {/* 1. PRICE DROPDOWN (From - To) */}
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Filter by price"
                    aria-expanded={openFilterMenu === 'price'}
                    onClick={() => setOpenFilterMenu(openFilterMenu === 'price' ? null : 'price')}
                    className={`w-full sm:w-auto h-8 rounded-xl px-2.5 text-[10.5px] sm:text-[11px] font-bold border transition-colors cursor-pointer flex items-center justify-between gap-1.5 whitespace-nowrap ${
                      priceFrom !== '' || priceTo !== '' || openFilterMenu === 'price'
                        ? 'bg-amber-50 border-amber-400 text-amber-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="truncate">{priceLabel}</span>
                    <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${openFilterMenu === 'price' ? 'rotate-180 text-amber-700' : 'text-slate-400'}`} />
                  </button>

                  {openFilterMenu === 'price' && (
                    <div className="absolute left-0 top-full mt-1.5 w-[256px] sm:w-72 bg-white border border-slate-200 rounded-2xl shadow-xl p-3 space-y-2.5 z-30">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                          Price Range (From – To)
                        </span>
                        {(priceFrom !== '' || priceTo !== '') && (
                          <button
                            type="button"
                            onClick={() => { setPriceFrom(''); setPriceTo(''); }}
                            className="text-[10px] font-bold text-amber-700 hover:text-amber-900 cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[9.5px] font-bold text-slate-500 mb-1">From</label>
                          <select
                            aria-label="Price from"
                            value={priceFrom}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPriceFrom(val);
                              if (val !== '' && priceTo !== '' && Number(val) > Number(priceTo)) {
                                setPriceTo('');
                              }
                            }}
                            className="w-full h-8 rounded-lg px-2 text-[11px] font-bold border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:border-amber-500 cursor-pointer"
                          >
                            <option value="">Min</option>
                            {PRICE_MILESTONES.map((opt) => (
                              <option key={`pmin-${opt.value}`} value={String(opt.value)}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[9.5px] font-bold text-slate-500 mb-1">To</label>
                          <select
                            aria-label="Price to"
                            value={priceTo}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPriceTo(val);
                              if (val !== '' && priceFrom !== '' && Number(val) < Number(priceFrom)) {
                                setPriceFrom('');
                              }
                            }}
                            className="w-full h-8 rounded-lg px-2 text-[11px] font-bold border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:border-amber-500 cursor-pointer"
                          >
                            <option value="">Max</option>
                            {PRICE_MILESTONES.map((opt) => (
                              <option key={`pmax-${opt.value}`} value={String(opt.value)}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setOpenFilterMenu(null)}
                        className="w-full py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  )}
                </div>

                {/* 2. OWNERS DROPDOWN (Multi-Select Checkboxes) */}
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Filter by number of owners"
                    aria-expanded={openFilterMenu === 'owners'}
                    onClick={() => setOpenFilterMenu(openFilterMenu === 'owners' ? null : 'owners')}
                    className={`w-full sm:w-auto h-8 rounded-xl px-2.5 text-[10.5px] sm:text-[11px] font-bold border transition-colors cursor-pointer flex items-center justify-between gap-1.5 whitespace-nowrap ${
                      selectedOwners.length > 0 || openFilterMenu === 'owners'
                        ? 'bg-amber-50 border-amber-400 text-amber-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="truncate">{ownersLabel}</span>
                    <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${openFilterMenu === 'owners' ? 'rotate-180 text-amber-700' : 'text-slate-400'}`} />
                  </button>

                  {openFilterMenu === 'owners' && (
                    <div className="absolute right-0 sm:left-0 sm:right-auto top-full mt-1.5 w-[220px] sm:w-56 bg-white border border-slate-200 rounded-2xl shadow-xl p-2.5 space-y-1.5 z-30">
                      <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-100">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                          Select Owners
                        </span>
                        {selectedOwners.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setSelectedOwners([])}
                            className="text-[10px] font-bold text-amber-700 hover:text-amber-900 cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="space-y-1">
                        {availableOwners.map((own) => {
                          const checked = selectedOwners.includes(own);
                          const ownCount = cars.filter(c => getCarOwnerLabel(c) === own).length;
                          return (
                            <label
                              key={own}
                              className={`flex items-center justify-between px-2 py-1.5 rounded-xl cursor-pointer select-none transition-colors ${
                                checked ? 'bg-amber-50 text-amber-900 font-bold' : 'hover:bg-slate-50 text-slate-700 font-semibold'
                              }`}
                            >
                              <span className="flex items-center space-x-2 text-[11px]">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleOwnerOption(own)}
                                  className="w-3.5 h-3.5 rounded accent-amber-600 cursor-pointer"
                                />
                                <span>{own}</span>
                              </span>
                              <span className={`text-[10px] ${checked ? 'text-amber-700' : 'text-slate-400'}`}>
                                ({ownCount})
                              </span>
                            </label>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={() => setOpenFilterMenu(null)}
                        className="w-full py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer mt-1"
                      >
                        Done
                      </button>
                    </div>
                  )}
                </div>

                {/* 3. YEAR DROPDOWN (From - To) */}
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Filter by year"
                    aria-expanded={openFilterMenu === 'year'}
                    onClick={() => setOpenFilterMenu(openFilterMenu === 'year' ? null : 'year')}
                    className={`w-full sm:w-auto h-8 rounded-xl px-2.5 text-[10.5px] sm:text-[11px] font-bold border transition-colors cursor-pointer flex items-center justify-between gap-1.5 whitespace-nowrap ${
                      yearFrom !== '' || yearTo !== '' || openFilterMenu === 'year'
                        ? 'bg-amber-50 border-amber-400 text-amber-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="truncate">{yearLabel}</span>
                    <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${openFilterMenu === 'year' ? 'rotate-180 text-amber-700' : 'text-slate-400'}`} />
                  </button>

                  {openFilterMenu === 'year' && (
                    <div className="absolute left-0 top-full mt-1.5 w-[240px] sm:w-64 bg-white border border-slate-200 rounded-2xl shadow-xl p-3 space-y-2.5 z-30">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                          Model Year (From – To)
                        </span>
                        {(yearFrom !== '' || yearTo !== '') && (
                          <button
                            type="button"
                            onClick={() => { setYearFrom(''); setYearTo(''); }}
                            className="text-[10px] font-bold text-amber-700 hover:text-amber-900 cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[9.5px] font-bold text-slate-500 mb-1">From</label>
                          <select
                            aria-label="Year from"
                            value={yearFrom}
                            onChange={(e) => {
                              const val = e.target.value;
                              setYearFrom(val);
                              if (val !== '' && yearTo !== '' && Number(val) > Number(yearTo)) {
                                setYearTo('');
                              }
                            }}
                            className="w-full h-8 rounded-lg px-2 text-[11px] font-bold border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:border-amber-500 cursor-pointer"
                          >
                            <option value="">Any</option>
                            {availableYears.map((yr) => (
                              <option key={`ymin-${yr}`} value={String(yr)}>
                                {yr}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[9.5px] font-bold text-slate-500 mb-1">To</label>
                          <select
                            aria-label="Year to"
                            value={yearTo}
                            onChange={(e) => {
                              const val = e.target.value;
                              setYearTo(val);
                              if (val !== '' && yearFrom !== '' && Number(val) < Number(yearFrom)) {
                                setYearFrom('');
                              }
                            }}
                            className="w-full h-8 rounded-lg px-2 text-[11px] font-bold border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:border-amber-500 cursor-pointer"
                          >
                            <option value="">Any</option>
                            {[...availableYears].reverse().map((yr) => (
                              <option key={`ymax-${yr}`} value={String(yr)}>
                                {yr}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setOpenFilterMenu(null)}
                        className="w-full py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  )}
                </div>

                {/* 4. SORT DROPDOWN */}
                <div className="relative sm:ml-auto">
                  <button
                    type="button"
                    aria-label="Sort inventory"
                    aria-expanded={openFilterMenu === 'sort'}
                    onClick={() => setOpenFilterMenu(openFilterMenu === 'sort' ? null : 'sort')}
                    className={`w-full sm:w-auto h-8 rounded-xl px-2.5 text-[10.5px] sm:text-[11px] font-bold border transition-colors cursor-pointer flex items-center justify-between gap-1.5 whitespace-nowrap ${
                      sortBy !== 'default' || openFilterMenu === 'sort'
                        ? 'bg-amber-50 border-amber-400 text-amber-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="flex items-center space-x-1 min-w-0">
                      <ArrowUpDown className={`w-3 h-3 shrink-0 ${sortBy !== 'default' ? 'text-amber-700' : 'text-slate-400'}`} />
                      <span className="truncate">{sortBy === 'default' ? 'Sort: Featured' : activeSortLabel}</span>
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${openFilterMenu === 'sort' ? 'rotate-180 text-amber-700' : 'text-slate-400'}`} />
                  </button>

                  {openFilterMenu === 'sort' && (
                    <div className="absolute right-0 top-full mt-1.5 w-48 bg-white border border-slate-200 rounded-2xl shadow-xl p-1.5 space-y-0.5 z-30">
                      {SORT_OPTIONS.map((opt) => {
                        const isSelected = sortBy === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setSortBy(opt.id);
                              setOpenFilterMenu(null);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-between cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-amber-50 text-amber-900'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* ======================================================== */}
          {/* PRODUCT LIST: 2 PRODUCTS IN A ROW (grid-cols-2) */}
          {/* ======================================================== */}
          {finalFilteredCars.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 p-4 space-y-2 shadow-2xs">
              <CarFront className="w-8 h-8 text-slate-400 mx-auto" />
              <h4 className="text-sm font-bold text-slate-800">No Vehicles Match Criteria</h4>
              <p className="text-xs text-slate-500">Try resetting filters to explore all luxury models.</p>
              <button
                type="button"
                onClick={handleResetAllFilters}
                className="mt-1 px-3.5 py-1.5 bg-amber-600 text-white text-xs font-bold rounded-lg cursor-pointer shadow-xs"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
              {finalFilteredCars.map((car) => {
                const isSaved = savedCarIds.includes(car.id);

                return (
                  <div
                    key={car.id}
                    onClick={() => onSelectCar(car)}
                    className="rounded-xl overflow-hidden bg-white border border-slate-200/90 hover:border-amber-400 transition-all shadow-2xs hover:shadow-md cursor-pointer group flex flex-col justify-between"
                  >
                    {/* Image Box */}
                    <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                      <img
                        src={car.images?.[0] || 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=800&q=80'}
                        alt={car.model}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />

                      {/* Top Badges */}
                      <div className="absolute top-1.5 left-1.5 flex items-center space-x-1">
                        {settings?.enableInspectionReport !== false && (
                          <span className="px-1.5 py-0.5 rounded bg-white/95 backdrop-blur-md text-[10px] font-bold text-emerald-800 border border-emerald-200 flex items-center space-x-0.5 shadow-2xs">
                            <ShieldCheck className="w-3 h-3 text-emerald-600" />
                            <span>{car.inspectionScore || 99}</span>
                          </span>
                        )}

                        {car.enableVideoCalling && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onStartLiveTour(car);
                            }}
                            className="px-1.5 py-0.5 rounded bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-bold flex items-center space-x-0.5 shadow-2xs cursor-pointer" 
                            title="1-on-1 Call Ready"
                          >
                            <Video className="w-2.5 h-2.5" />
                            <span>Live</span>
                          </button>
                        )}
                      </div>

                      {/* Bookmark Button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSave(car.id);
                        }}
                        className="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-white/90 backdrop-blur-md text-slate-800 border border-slate-200 shadow-2xs cursor-pointer hover:scale-105 transition-transform"
                      >
                        <Bookmark
                          className={`w-3 h-3 ${isSaved ? 'fill-amber-600 text-amber-600' : 'text-slate-500'}`}
                        />
                      </button>

                      {/* Mileage / Spec overlay */}
                      <div className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/60 backdrop-blur-xs text-[9.5px] font-mono text-white font-medium">
                        {car.mileage?.toLocaleString()} {car.mileageUnit || 'km'}
                      </div>
                    </div>

                    {/* Card Content (NO Explore button - clean, compact and clickable) */}
                    <div className="p-2.5 flex-1 flex flex-col justify-between space-y-1.5">
                      <div>
                        {/* Body Style & Fuel Tags */}
                        <div className="flex items-center space-x-1">
                          <span className="text-[9.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 truncate">
                            {getCarBodyType(car)}
                          </span>
                          <span className="text-[9.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 truncate">
                            {getCarFuelType(car)}
                          </span>
                        </div>

                        {/* Car Name - Full Title */}
                        {car.title?.trim() ? (
                          <h3 className="text-xs font-extrabold text-slate-900 font-cinzel leading-snug mt-1.5">
                            {car.title.trim()}
                          </h3>
                        ) : (
                          <>
                            <h3 className="text-[11px] font-extrabold text-slate-900 font-cinzel leading-tight mt-1.5">
                              {car.year} {car.make}
                            </h3>
                            <p className="text-xs font-black text-slate-800 leading-snug mt-0.5">
                              {car.model}
                            </p>
                          </>
                        )}
                      </div>

                      <div className="pt-1 border-t border-slate-100 flex items-center justify-between gap-1.5">
                        <p className="text-sm font-black text-amber-700 whitespace-nowrap">
                          {formatINR(car.price)}
                        </p>
                        {onShareCar && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onShareCar(car);
                            }}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-amber-50 text-slate-600 hover:text-amber-700 border border-slate-200 hover:border-amber-300 cursor-pointer transition-colors shrink-0"
                            title="Share Listing"
                            aria-label={`Share ${getCarTitle(car)}`}
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
