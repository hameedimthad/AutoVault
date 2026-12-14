import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Upload, 
  Camera, 
  CheckCircle2, 
  Sparkles, 
  Repeat, 
  Tag, 
  Trash2, 
  Video, 
  CarFront, 
  Calendar, 
  Gauge, 
  IndianRupee,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  AlertCircle,
  Play,
  RotateCcw,
  Check,
  Sliders,
  Compass,
  Armchair,
  Layers,
  ArrowRight,
  Building2,
  Globe,
  MapPin,
  Clock,
  LocateFixed,
  ChevronDown,
  ExternalLink,
  CreditCard,
  Lock,
  QrCode,
  Wallet,
  Shield,
  Info
} from 'lucide-react';
import { formatINR, API_BASE_URL } from '../utils/format';
import CarVideoStudioModal from './CarVideoStudioModal';
import indiaCatalogSeed from '../data/india_car_catalog_2011_2026.json';

export const INDIAN_STATES = [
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

export const STATE_CITIES_MAP = {
  "Maharashtra": ["Mumbai", "Pune", "Nagpur", "Nashik", "Thane", "Aurangabad", "Navi Mumbai"],
  "Delhi NCR": ["New Delhi", "Gurugram", "Noida", "Faridabad", "Ghaziabad", "Greater Noida"],
  "Karnataka": ["Bengaluru", "Mysuru", "Mangaluru", "Hubli-Dharwad", "Belagavi"],
  "Telangana": ["Hyderabad", "Secunderabad", "Warangal", "Nizamabad", "Karimnagar"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem"],
  "Gujarat": ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Gandhinagar"],
  "Punjab": ["Chandigarh", "Ludhiana", "Amritsar", "Jalandhar", "Mohali", "Patiala"],
  "Haryana": ["Gurugram", "Faridabad", "Panipat", "Ambala", "Panchkula", "Karnal"],
  "Uttar Pradesh": ["Noida", "Greater Noida", "Lucknow", "Kanpur", "Agra", "Varanasi", "Prayagraj"],
  "West Bengal": ["Kolkata", "Howrah", "Durgapur", "Siliguri", "Asansol"],
  "Rajasthan": ["Jaipur", "Udaipur", "Jodhpur", "Kota", "Bikaner"],
  "Kerala": ["Kochi", "Thiruvananthapuram", "Kozhikode", "Thrissur", "Kollam"],
  "Goa": ["Panaji", "Margao", "Vasco da Gama", "Mapusa", "Ponda"],
  "Madhya Pradesh": ["Indore", "Bhopal", "Gwalior", "Jabalpur"],
  "Chandigarh": ["Chandigarh"],
  "Andhra Pradesh": ["Visakhapatnam", "Vijayawada", "Guntur", "Tirupati"],
  "Bihar": ["Patna", "Gaya", "Bhagalpur", "Muzaffarpur"],
  "Odisha": ["Bhubaneswar", "Cuttack", "Rourkela", "Puri"],
  "Uttarakhand": ["Dehradun", "Haridwar", "Rishikesh", "Nainital"]
};

export const BRAND_MODELS_MAP = {
  'Porsche': [
    '911 GT3 (992)',
    '911 GT3 RS',
    '911 Turbo S',
    '911 Carrera S',
    '911 Targa 4S',
    '718 Cayman GT4 RS',
    '718 Boxster GTS',
    'Taycan Turbo S',
    'Panamera GTS',
    'Cayenne Turbo GT',
    'Macan GTS'
  ],
  'Ferrari': [
    'F8 Tributo',
    'F8 Spider',
    'SF90 Stradale',
    'SF90 Spider',
    '296 GTB',
    '296 GTS',
    '812 Superfast',
    '812 GTS',
    'Roma',
    'Roma Spider',
    'Portofino M',
    'Purosangue',
    '488 Pista'
  ],
  'Mercedes-AMG': [
    'G 63',
    'GT Black Series',
    'GT R',
    'GT 63 S 4-Door',
    'SL 63',
    'C 63 S E Performance',
    'E 63 S',
    'A 45 S',
    'GLS 63'
  ],
  'Mercedes-Benz': [
    'S 580 Maybach',
    'GLS 600 Maybach',
    'S 450 4MATIC',
    'E 350d',
    'GLE 450',
    'GLS 450',
    'EQS 580',
    'G 400d'
  ],
  'Lamborghini': [
    'Huracán STO',
    'Huracán Tecnica',
    'Huracán Evo',
    'Aventador SVJ',
    'Aventador Ultimae',
    'Revuelto',
    'Urus Performante',
    'Urus S',
    'Urus'
  ],
  'Aston Martin': [
    'DB11 V8',
    'DB12 Coupe',
    'DB12 Volante',
    'DBS Superleggera',
    'Vantage V8',
    'DBX 707',
    'Vanquish'
  ],
  'BMW': [
    'M4 Competition (G82)',
    'M3 Competition (G80)',
    'M5 Competition',
    'M8 Gran Coupe',
    'XM Label Red',
    'Z4 M40i',
    'X5 M Competition',
    'X7 M60i',
    'i7 M70'
  ],
  'Audi': [
    'RS6 Avant',
    'RS7 Sportback',
    'RS Q8',
    'R8 V10 Performance',
    'e-tron GT RS',
    'RS5 Coupe',
    'S8',
    'Q8 55 TFSI'
  ],
  'Land Rover': [
    'Range Rover SV',
    'Range Rover Autobiography',
    'Range Rover Sport SV',
    'Defender 110 V8 Carpathian',
    'Defender 90 V8',
    'Velar SVAutobiography'
  ],
  'Bentley': [
    'Continental GT Speed',
    'Continental GT V8',
    'Continental GTC',
    'Flying Spur W12 Speed',
    'Bentayga EWB Azure',
    'Bentayga Speed'
  ],
  'Rolls-Royce': [
    'Phantom VIII Extended',
    'Ghost Black Badge',
    'Cullinan Black Badge',
    'Spectre EV',
    'Wraith Black Badge',
    'Dawn'
  ],
  'Maserati': [
    'MC20',
    'MC20 Cielo',
    'GranTurismo Trofeo',
    'Grecale Trofeo',
    'Levante Trofeo'
  ],
  'McLaren': [
    '720S Spider',
    '750S Coupe',
    '765LT',
    'Artura',
    'GT'
  ]
};

export const POPULAR_BRANDS = [
  'Porsche', 'Ferrari', 'Mercedes-AMG', 'Mercedes-Benz', 'Lamborghini', 
  'Aston Martin', 'BMW', 'Audi', 'Land Rover', 'Bentley', 'Rolls-Royce', 'Maserati', 'McLaren'
];

export const INSPECTION_ANGLES = [
  { id: 'front', label: 'Front Exterior', subtitle: 'Front bumper, headlights, grille & hood', guide: 'Stand 6 feet back facing the front center. Ensure full bumper, headlights, and hood are in frame.', required: true, category: 'exterior' },
  { id: 'right', label: 'Right Side Exterior', subtitle: 'Full right profile & alloy wheels', guide: 'Capture the full passenger-side exterior profile including both wheels and doors.', required: true, category: 'exterior' },
  { id: 'back', label: 'Back / Rear Exterior', subtitle: 'Rear bumper, tail lights & exhaust', guide: 'Stand facing the trunk/exhaust. Capture rear bumper, tail lights, and registration plate area.', required: true, category: 'exterior' },
  { id: 'left', label: 'Left Side Exterior', subtitle: 'Full left profile & alloy wheels', guide: 'Capture the full driver-side exterior profile from fender to quarter panel.', required: true, category: 'exterior' },
  { id: 'driver_front_interior', label: 'Driver Side Front Interior', subtitle: 'Driver seat, steering wheel & door trim', guide: 'Open driver door. Capture steering wheel, dashboard, driver bolster, and floor carpet.', required: true, category: 'interior' },
  { id: 'passenger_front_interior', label: 'Passenger Side Front Interior', subtitle: 'Front passenger seat, dash & glove box', guide: 'Open passenger door. Capture passenger seat leather, glove compartment, and door card.', required: true, category: 'interior' },
  { id: 'driver_back_interior', label: 'Driver Side Back Interior', subtitle: 'Rear seat behind driver & legroom', guide: 'Capture rear cabin seating behind the driver seat, seatbacks, and carpet.', required: true, category: 'interior' },
  { id: 'passenger_back_interior', label: 'Passenger Side Back Interior', subtitle: 'Rear seat behind passenger & headrest', guide: 'Capture rear cabin seating behind passenger seat, center armrest, and ceiling headliner.', required: true, category: 'interior' },
  { id: 'odometer', label: 'Odometer Display', subtitle: 'Cluster instrument with engine/ACC ON', guide: 'Switch ignition to ON/ACC to illuminate digits. Frame a sharp, readable photo of the km reading.', required: true, category: 'telemetry' },
  { id: 'center_console', label: 'Center Console', subtitle: 'Infotainment screen, gear selector & AC', guide: 'Capture the center cockpit showing infotainment display, climate controls, and gear shift.', required: true, category: 'interior' },
  { id: 'scratch_1', label: 'Noticeable Scratch 1', subtitle: 'Paint scratch, chip or dent (or skip)', guide: 'Close-up photo of any cosmetic scratch, stone chip, or curb rash. Skip if bodywork is clean.', required: false, category: 'damage' },
  { id: 'scratch_2', label: 'Noticeable Scratch 2', subtitle: 'Paint scratch, chip or dent (or skip)', guide: 'Close-up of secondary scratch or dent. Skip if vehicle has no additional cosmetic marks.', required: false, category: 'damage' },
  { id: 'scratch_3', label: 'Noticeable Scratch 3', subtitle: 'Paint scratch, chip or dent (or skip)', guide: 'Close-up of tertiary scratch or dent. Skip if not applicable.', required: false, category: 'damage' },
  { id: 'scratch_4', label: 'Noticeable Scratch 4', subtitle: 'Paint scratch, chip or dent (or skip)', guide: 'Close-up of fourth scratch or dent. Skip if not applicable.', required: false, category: 'damage' }
];

export const DEFAULT_SHOWROOM_HUBS = [
  {
    id: "showroom-001",
    name: "AutoVault Mumbai - BKC Flagship Pavilion",
    city: "Mumbai",
    state: "Maharashtra",
    address: "G-Block, Bandra Kurla Complex (BKC), Mumbai 400051",
    workingHours: "10:00 AM - 08:30 PM (Mon - Sun)"
  },
  {
    id: "showroom-002",
    name: "AutoVault Delhi NCR - The Aerocity Grand Vault",
    city: "New Delhi",
    state: "Delhi NCR",
    address: "Worldmark 2, Asset 8, Aerocity, New Delhi 110037",
    workingHours: "10:00 AM - 09:00 PM (Mon - Sun)"
  },
  {
    id: "showroom-003",
    name: "AutoVault Bengaluru - UB City Heritage Lounge",
    city: "Bengaluru",
    state: "Karnataka",
    address: "Vittal Mallya Road, UB City, Bengaluru 560001",
    workingHours: "10:30 AM - 08:00 PM (Tue - Sun)"
  },
  {
    id: "showroom-004",
    name: "AutoVault Hyderabad - Jubilee Hills Bespoke Gallery",
    city: "Hyderabad",
    state: "Telangana",
    address: "Road No. 36, Jubilee Hills, Hyderabad 500033",
    workingHours: "10:00 AM - 08:30 PM (Mon - Sun)"
  }
];

export default function SellExchangeModal({ 
  isOpen, 
  onClose, 
  defaultType = 'sell', // 'sell' or 'exchange'
  currentUser,
  socket,
  showrooms: initialShowrooms = [],
  settings,
  onSuccess
}) {
  const [requestType, setRequestType] = useState(defaultType); // 'sell' or 'exchange'
  const [saleMethod, setSaleMethod] = useState('park-n-sale'); // 'park-n-sale' | 'online'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submittedData, setSubmittedData] = useState(null);

  // Synchronize requestType with defaultType whenever it changes or modal opens
  useEffect(() => {
    if (defaultType) {
      setRequestType(defaultType);
    }
  }, [defaultType, isOpen]);

  // Online Listing Fee (Defined in Backend)
  const [onlineListingFee, setOnlineListingFee] = useState(2999);
  const [razorpayKeyId, setRazorpayKeyId] = useState('rzp_test_AutoVaultOnlineListing');
  const [isOnlineSalesEnabled, setIsOnlineSalesEnabled] = useState(() => {
    if (settings?.enableOnlineSales !== undefined) return Boolean(settings.enableOnlineSales);
    return true;
  });
  const [isExchangeEnabled, setIsExchangeEnabled] = useState(() => {
    if (settings?.enableExchange !== undefined) return Boolean(settings.enableExchange);
    return true;
  });

  // Keep flags updated whenever settings prop updates
  useEffect(() => {
    if (settings?.enableOnlineSales !== undefined) {
      setIsOnlineSalesEnabled(Boolean(settings.enableOnlineSales));
    }
    if (settings?.enableExchange !== undefined) {
      setIsExchangeEnabled(Boolean(settings.enableExchange));
    }
  }, [settings?.enableOnlineSales, settings?.enableExchange]);

  // Real-time socket listener for settings-updated event
  useEffect(() => {
    if (!socket) return;
    const handleSettingsUpdated = (newSettings) => {
      if (newSettings && newSettings.enableOnlineSales !== undefined) {
        setIsOnlineSalesEnabled(Boolean(newSettings.enableOnlineSales));
      }
      if (newSettings && newSettings.enableExchange !== undefined) {
        setIsExchangeEnabled(Boolean(newSettings.enableExchange));
      }
    };
    socket.on('settings-updated', handleSettingsUpdated);
    return () => {
      socket.off('settings-updated', handleSettingsUpdated);
    };
  }, [socket]);

  // Fallbacks when Online Sales or Exchange are disabled
  useEffect(() => {
    if (!isOnlineSalesEnabled && saleMethod === 'online') {
      setSaleMethod('park-n-sale');
    }
    if (!isExchangeEnabled && requestType === 'exchange') {
      setRequestType('sell');
    }
  }, [isOnlineSalesEnabled, saleMethod, isExchangeEnabled, requestType]);

  // Razorpay Payment Gateway Modal State
  const [isRazorpayModalOpen, setIsRazorpayModalOpen] = useState(false);
  const [paymentMethodTab, setPaymentMethodTab] = useState('upi'); // 'upi', 'card', 'netbanking'
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paidPaymentId, setPaidPaymentId] = useState('');

  // Showrooms & Brands state
  const [showrooms, setShowrooms] = useState(
    initialShowrooms && initialShowrooms.length > 0 ? initialShowrooms : DEFAULT_SHOWROOM_HUBS
  );
  const [brandsList, setBrandsList] = useState(POPULAR_BRANDS);
  const [carCatalog, setCarCatalog] = useState(() => indiaCatalogSeed?.catalog || {});

  // Park n Sale fields
  const [selectedHubId, setSelectedHubId] = useState(
    (initialShowrooms && initialShowrooms[0]?.id) || ''
  );
  const getTomorrowDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  };
  const [dropOffDate, setDropOffDate] = useState(getTomorrowDate());
  const [dropOffTime, setDropOffTime] = useState('11:00 AM - 1:00 PM');

  // Online Sale fields
  const [state, setState] = useState('Maharashtra');
  const [isCustomState, setIsCustomState] = useState(false);
  const [customState, setCustomState] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [isCustomCity, setIsCustomCity] = useState(false);
  const [customCity, setCustomCity] = useState('');
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [locationAccuracy, setLocationAccuracy] = useState(null);
  const [locationAddress, setLocationAddress] = useState('');
  const [isCapturingLocation, setIsCapturingLocation] = useState(false);
  const [locationCaptured, setLocationCaptured] = useState(false);
  const [locationError, setLocationError] = useState('');

  // Car Form State (Dropdowns for Brand & Model)
  const [brand, setBrand] = useState('Porsche');
  const [customBrand, setCustomBrand] = useState('');
  const [model, setModel] = useState('911 GT3 (992)');
  const [isCustomModel, setIsCustomModel] = useState(false);
  const [customModel, setCustomModel] = useState('');
  const [year, setYear] = useState('2023');
  const [km, setKm] = useState('');
  const [expectedPrice, setExpectedPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Video State
  const [videoData, setVideoData] = useState(null);
  const [isVideoUploading, setIsVideoUploading] = useState(false);
  const [isVideoStudioOpen, setIsVideoStudioOpen] = useState(false);

  // Inspection Photos State
  const [anglePhotos, setAnglePhotos] = useState({});
  const [isPhotoUploading, setIsPhotoUploading] = useState(false);

  // Guided Sequential Inspection Flow State
  const [isGuidedFlowOpen, setIsGuidedFlowOpen] = useState(false);
  const [currentAngleIndex, setCurrentAngleIndex] = useState(0);

  // Hidden file input refs
  const videoCameraInputRef = useRef(null);
  const videoUploadInputRef = useRef(null);
  const angleCameraInputRef = useRef(null);
  const angleUploadInputRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const modalDialogRef = useRef(null);

  // Exchange Desired Preferences State (Cascading Dropdowns)
  const [desiredBrand, setDesiredBrand] = useState('Ferrari');
  const [desiredModel, setDesiredModel] = useState('F8 Tributo');
  const [isCustomDesiredModel, setIsCustomDesiredModel] = useState(false);
  const [customDesiredModel, setCustomDesiredModel] = useState('');
  const [desiredYearRange, setDesiredYearRange] = useState('2021 - 2025');
  const [desiredPriceRange, setDesiredPriceRange] = useState('₹2.0 Cr - ₹3.5 Cr');

  // Auto-reset scroll position when switching between Sell and Exchange tabs
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [requestType]);

  // Online Listing Fee Model & Perks State (Configurable from Admin)
  const [onlineListingFeeEnabled, setOnlineListingFeeEnabled] = useState(true);
  const [onlineListingPerks, setOnlineListingPerks] = useState([
    "Direct Buyer Inquiries — No dealer brokerage or middleman fee",
    "Verified Direct Owner Badge across entire platform & search",
    "360° Walkaround Video Showcase & 14-Angle HD photo gallery",
    "Multi-Day VIP Push Notification Broadcast to 25,000+ exotic collectors",
    "30-Day Active Listing Visibility with priority regional spotlight",
    "Complimentary Concierge Guidance for RC transfer & documentation"
  ]);
  const [showPerksModal, setShowPerksModal] = useState(false);

  // Contact Info
  const [clientName, setClientName] = useState(currentUser?.name || '');
  const [clientPhone, setClientPhone] = useState(currentUser?.phone || '');

  useEffect(() => {
    if (currentUser?.name) setClientName(currentUser.name);
    if (currentUser?.phone) setClientPhone(currentUser.phone);
  }, [currentUser]);

  // Fetch showrooms, settings (online listing fee & perks) and brands on mount and when modal opens
  useEffect(() => {
    if (initialShowrooms && initialShowrooms.length > 0) {
      setShowrooms(initialShowrooms);
      if (!selectedHubId || !initialShowrooms.some(s => s.id === selectedHubId)) {
        setSelectedHubId(initialShowrooms[0].id);
      }
    }

    const loadShowrooms = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/showrooms`);
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          setShowrooms(data.data);
          if (data.data.length > 0 && (!selectedHubId || !data.data.some(s => s.id === selectedHubId))) {
            setSelectedHubId(data.data[0].id);
          } else if (data.data.length === 0) {
            setSelectedHubId('');
          }
        }
      } catch (err) {
        console.warn('Could not load showroom hubs:', err);
      }
    };

    loadShowrooms();

    fetch(`${API_BASE_URL}/api/settings`)
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data) {
          if (data.data.onlineListingFee !== undefined) setOnlineListingFee(Number(data.data.onlineListingFee));
          if (data.data.razorpayKeyId) setRazorpayKeyId(data.data.razorpayKeyId);
          if (data.data.enableOnlineSales !== undefined) setIsOnlineSalesEnabled(Boolean(data.data.enableOnlineSales));
          if (data.data.onlineListingFeeEnabled !== undefined) setOnlineListingFeeEnabled(Boolean(data.data.onlineListingFeeEnabled));
          if (Array.isArray(data.data.onlineListingPerks) && data.data.onlineListingPerks.length > 0) {
            setOnlineListingPerks(data.data.onlineListingPerks);
          }
        }
      })
      .catch(err => console.error('Failed to load platform settings:', err));

    fetch(`${API_BASE_URL}/api/brands`)
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.data) && data.data.length > 0) {
          const names = data.data.map(b => b.name);
          setBrandsList(Array.from(new Set([...names, ...POPULAR_BRANDS])));
        }
      })
      .catch(err => console.warn('Using default popular brands list:', err));

    fetch(`${API_BASE_URL}/api/car-catalog`)
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data && typeof data.data === 'object') {
          setCarCatalog(data.data);
        }
      })
      .catch(() => {});
  }, [isOpen, initialShowrooms]);

  const getModelsForBrand = (targetBrand) => {
    if (!targetBrand || targetBrand === 'Other' || targetBrand === 'Any') return [];
    const matchedBrandKey = Object.keys(carCatalog || {}).find(
      k => k.toLowerCase() === targetBrand.toLowerCase()
    );
    const catalogEntries = [];
    if (matchedBrandKey && carCatalog[matchedBrandKey]) {
      Object.entries(carCatalog[matchedBrandKey]).forEach(([modelName, variants]) => {
        if (Array.isArray(variants) && variants.length > 0) {
          variants.forEach(v => catalogEntries.push(`${modelName} ${v}`.trim()));
        } else {
          catalogEntries.push(modelName);
        }
      });
    }
    return Array.from(new Set([...(BRAND_MODELS_MAP[targetBrand] || []), ...catalogEntries]));
  };

  const handleBrandChange = (newBrand) => {
    setBrand(newBrand);
    if (newBrand === 'Other') {
      setIsCustomModel(true);
      setModel('');
    } else {
      const models = getModelsForBrand(newBrand);
      if (models.length > 0) {
        setModel(models[0]);
        setIsCustomModel(false);
      } else {
        setModel('');
        setIsCustomModel(true);
      }
    }
  };

  const handleModelChange = (val) => {
    if (val === '__custom__') {
      setIsCustomModel(true);
      setModel('');
    } else {
      setIsCustomModel(false);
      setModel(val);
    }
  };

  const handleStateChange = (val) => {
    if (val === '__custom__') {
      setIsCustomState(true);
      setState('');
      setCity('');
      setIsCustomCity(true);
    } else {
      setIsCustomState(false);
      setState(val);
      const cities = STATE_CITIES_MAP[val] || [];
      if (cities.length > 0) {
        setCity(cities[0]);
        setIsCustomCity(false);
      } else {
        setCity('');
        setIsCustomCity(true);
      }
    }
  };

  const handleCityChange = (val) => {
    if (val === '__custom__') {
      setIsCustomCity(true);
      setCity('');
    } else {
      setIsCustomCity(false);
      setCity(val);
    }
  };

  const handleCaptureLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser or device.');
      return;
    }
    setIsCapturingLocation(true);
    setLocationError('');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const acc = Math.round(pos.coords.accuracy || 10);
        setLatitude(lat);
        setLongitude(lng);
        setLocationAccuracy(acc);
        setLocationCaptured(true);
        setIsCapturingLocation(false);

        const currentCity = isCustomCity ? customCity : city;
        const currentState = isCustomState ? customState : state;
        if (!locationAddress) {
          setLocationAddress(`${currentCity || 'City'}, ${currentState || 'India'} (${lat}° N, ${lng}° E)`);
        }
      },
      (err) => {
        console.warn('Geolocation capture error:', err);
        setIsCapturingLocation(false);
        setLocationError(err.message || 'GPS location capture timed out. You may enter address details below.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  if (!isOpen) return null;

  const mandatoryAngles = INSPECTION_ANGLES.filter(a => a.required);
  const completedMandatoryCount = mandatoryAngles.filter(a => Boolean(anglePhotos[a.id]?.url && !anglePhotos[a.id]?.skipped)).length;
  const isAllMandatoryCompleted = completedMandatoryCount === mandatoryAngles.length;
  const totalCapturedCount = Object.values(anglePhotos).filter(p => Boolean(p?.url && !p?.skipped)).length;

  const handleVideoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsVideoUploading(true);
    const reader = new FileReader();
    reader.onloadend = () => {
      setVideoData({
        url: reader.result,
        name: file.name,
        size: file.size,
        timestamp: new Date().toISOString()
      });
      setIsVideoUploading(false);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleStudioVideoCaptured = async (blob, finalMime) => {
    const ext = (finalMime || blob?.type || '').includes('mp4') ? 'mp4' : 'webm';
    const fileName = `walkaround-${Date.now()}.${ext}`;
    setIsVideoUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', blob, fileName);
      const res = await fetch(`${API_BASE_URL}/api/upload`, { method: 'POST', body: formData });
      const data = await res.json();
      if (res.ok && data?.url) {
        setVideoData({
          url: data.url,
          name: fileName,
          size: blob.size,
          timestamp: new Date().toISOString()
        });
        setIsVideoUploading(false);
        return;
      }
    } catch {
      // Fallback to base64 data URL if offline or upload endpoint unreachable
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setVideoData({
        url: reader.result,
        name: fileName,
        size: blob.size,
        timestamp: new Date().toISOString()
      });
      setIsVideoUploading(false);
    };
    reader.readAsDataURL(blob);
  };

  const handleAnglePhotoChange = (e, targetAngleId = null) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const angleId = targetAngleId || INSPECTION_ANGLES[currentAngleIndex]?.id;
    if (!angleId) return;

    setIsPhotoUploading(true);
    const reader = new FileReader();
    reader.onloadend = () => {
      setAnglePhotos(prev => ({
        ...prev,
        [angleId]: {
          url: reader.result,
          name: file.name,
          timestamp: new Date().toISOString(),
          skipped: false
        }
      }));
      setIsPhotoUploading(false);

      if (isGuidedFlowOpen && currentAngleIndex < INSPECTION_ANGLES.length - 1) {
        setTimeout(() => {
          setCurrentAngleIndex(prev => prev + 1);
        }, 350);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSkipCurrentAngle = () => {
    const currentAngle = INSPECTION_ANGLES[currentAngleIndex];
    if (currentAngle && !currentAngle.required) {
      setAnglePhotos(prev => ({
        ...prev,
        [currentAngle.id]: {
          url: null,
          name: 'Skipped',
          timestamp: new Date().toISOString(),
          skipped: true
        }
      }));
      if (currentAngleIndex < INSPECTION_ANGLES.length - 1) {
        setCurrentAngleIndex(prev => prev + 1);
      }
    }
  };

  const removeAnglePhoto = (angleId) => {
    setAnglePhotos(prev => {
      const copy = { ...prev };
      delete copy[angleId];
      return copy;
    });
  };

  const handleOpenGuidedFlow = (startIndex = null) => {
    if (startIndex !== null) {
      setCurrentAngleIndex(startIndex);
    } else {
      const firstMissingIndex = INSPECTION_ANGLES.findIndex(a => a.required && !anglePhotos[a.id]?.url);
      setCurrentAngleIndex(firstMissingIndex >= 0 ? firstMissingIndex : 0);
    }
    setIsGuidedFlowOpen(true);
  };

  // Validate form before submission or opening payment
  const validateForm = () => {
    setFormError('');

    const finalBrand = brand === 'Other' ? customBrand.trim() : brand;
    if (!finalBrand) {
      setFormError('Please specify the brand of your vehicle.');
      return false;
    }

    const finalModel = isCustomModel ? customModel.trim() : model.trim();
    if (!finalModel) {
      setFormError('Please select or specify your vehicle model & variant.');
      return false;
    }

    if (requestType === 'sell') {
      if (saleMethod === 'park-n-sale') {
        if (!selectedHubId) {
          setFormError('Please select an AutoVault Showroom Hub for parking your car.');
          return false;
        }
        if (!dropOffDate) {
          setFormError('Please select the date you will come and park your car at the showroom.');
          return false;
        }
      } else if (saleMethod === 'online') {
        const finalState = isCustomState ? customState.trim() : state;
        const finalCity = isCustomCity ? customCity.trim() : city;
        if (!finalState || !finalCity) {
          setFormError('Please select your state and city for the online listing.');
          return false;
        }
      }
    }

    // Validate 10 Mandatory Angles
    const missingAngles = mandatoryAngles.filter(a => !anglePhotos[a.id]?.url || anglePhotos[a.id]?.skipped);
    if (missingAngles.length > 0) {
      const missingList = missingAngles.map(a => a.label).join(', ');
      setFormError(`Please capture all 10 mandatory angles before submitting. Missing: ${missingList}`);
      const firstMissingIndex = INSPECTION_ANGLES.findIndex(a => a.id === missingAngles[0].id);
      handleOpenGuidedFlow(firstMissingIndex >= 0 ? firstMissingIndex : 0);
      return false;
    }

    return true;
  };

  // Core submission execution
  const executeSubmit = async (paymentRefId = null) => {
    setIsSubmitting(true);
    setFormError('');

    const finalBrand = brand === 'Other' ? customBrand.trim() : brand;
    const finalModel = isCustomModel ? customModel.trim() : model.trim();
    const finalDesiredModel = isCustomDesiredModel ? customDesiredModel.trim() : (desiredModel.trim() || 'Any Curated Exotic');
    const selectedHub = showrooms.find(s => s.id === selectedHubId);
    const finalState = isCustomState ? customState.trim() : state;
    const finalCity = isCustomCity ? customCity.trim() : city;
    const isFreeListing = requestType === 'sell' && saleMethod === 'online' && !onlineListingFeeEnabled;

    const mediaUrls = [
      ...(videoData?.url ? [videoData.url] : []),
      ...Object.values(anglePhotos).filter(p => Boolean(p && p.url && !p.skipped)).map(p => p.url)
    ];

    const payload = {
      type: requestType,
      saleMethod: requestType === 'sell' ? saleMethod : null,
      hubId: (requestType === 'sell' && saleMethod === 'park-n-sale') ? selectedHubId : null,
      hubName: (requestType === 'sell' && saleMethod === 'park-n-sale') ? (selectedHub?.name || 'AutoVault Showroom Hub') : null,
      dropOffDate: (requestType === 'sell' && saleMethod === 'park-n-sale') ? dropOffDate : null,
      dropOffTime: (requestType === 'sell' && saleMethod === 'park-n-sale') ? dropOffTime : null,
      state: (requestType === 'sell' && saleMethod === 'online') ? finalState : null,
      city: (requestType === 'sell' && saleMethod === 'online') ? finalCity : null,
      latitude: (requestType === 'sell' && saleMethod === 'online') ? latitude : null,
      longitude: (requestType === 'sell' && saleMethod === 'online') ? longitude : null,
      locationAddress: (requestType === 'sell' && saleMethod === 'online') ? (locationAddress.trim() || `${finalCity}, ${finalState}`) : null,
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      brand: finalBrand,
      model: finalModel,
      year: parseInt(year, 10) || 2023,
      km: parseInt(km, 10) || 0,
      expectedPrice: expectedPrice ? Number(expectedPrice) : null,
      mediaUrls,
      inspectionPhotos: anglePhotos,
      videoUrl: videoData?.url || null,
      notes: notes.trim(),
      exchangePreferences: requestType === 'exchange' ? {
        desiredBrand,
        desiredModel: finalDesiredModel,
        desiredYearRange,
        desiredPriceRange
      } : null,
      paymentStatus: (requestType === 'sell' && saleMethod === 'online') ? (isFreeListing ? 'Free' : 'Paid') : null,
      paymentId: (requestType === 'sell' && saleMethod === 'online') ? (isFreeListing ? 'free_promotional_listing' : (paymentRefId || paidPaymentId || null)) : null,
      paymentAmount: (requestType === 'sell' && saleMethod === 'online') ? (isFreeListing ? 0 : onlineListingFee) : null,
      paidAt: (requestType === 'sell' && saleMethod === 'online') ? new Date().toISOString() : null,
      listingDurationDays: 30
    };

    try {
      const res = await fetch(`${API_BASE_URL}/api/trade-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setIsSuccess(true);
        setSubmittedData(data.data);
        if (onSuccess) onSuccess(data.data);
      } else {
        setFormError(data.message || 'Error submitting request. Please try again.');
      }
    } catch (err) {
      console.error('Failed to submit trade request:', err);
      setFormError('Network error submitting request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Main Submit Trigger
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    // For Online Sale, require Razorpay payment gateway checkout before submission only if fee is enabled
    if (requestType === 'sell' && saleMethod === 'online' && onlineListingFeeEnabled && !paidPaymentId) {
      setIsRazorpayModalOpen(true);
      return;
    }

    executeSubmit();
  };

  // Razorpay Gateway Checkout Payment Simulation / Trigger
  const handleRazorpayPaymentSuccess = () => {
    setPaymentProcessing(true);
    setTimeout(() => {
      const generatedPaymentId = `pay_rzp_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`;
      setPaidPaymentId(generatedPaymentId);
      setPaymentProcessing(false);
      setIsRazorpayModalOpen(false);
      executeSubmit(generatedPaymentId);
    }, 1200);
  };

  const handleResetAndClose = () => {
    setIsSuccess(false);
    setSubmittedData(null);
    setKm('');
    setExpectedPrice('');
    setNotes('');
    setVideoData(null);
    setAnglePhotos({});
    setIsGuidedFlowOpen(false);
    setFormError('');
    setLocationCaptured(false);
    setLocationError('');
    setIsRazorpayModalOpen(false);
    setPaidPaymentId('');
    onClose();
  };

  const activeGuidedAngle = INSPECTION_ANGLES[currentAngleIndex] || INSPECTION_ANGLES[0];
  const activeAnglePhoto = anglePhotos[activeGuidedAngle.id];

  const availableModelsForBrand = getModelsForBrand(brand);
  const availableCitiesForState = STATE_CITIES_MAP[state] || [];
  const selectedHubObj = showrooms.find(s => s.id === selectedHubId);

  return (
    <div className="w-full h-full bg-white flex flex-col overflow-hidden">
      {/* Hidden Master Inputs */}
      <input type="file" ref={videoCameraInputRef} accept="video/*" capture="environment" onChange={handleVideoFileChange} className="hidden" />
      <input type="file" ref={videoUploadInputRef} accept="video/*" onChange={handleVideoFileChange} className="hidden" />
      <input type="file" ref={angleCameraInputRef} accept="image/*" capture="environment" onChange={handleAnglePhotoChange} className="hidden" />
      <input type="file" ref={angleUploadInputRef} accept="image/*" onChange={handleAnglePhotoChange} className="hidden" />

      <div 
        ref={modalDialogRef}
        className="w-full max-w-full sm:max-w-lg md:max-w-3xl mx-auto bg-white flex-1 min-h-0 flex flex-col relative overflow-hidden"
      >
        {/* Pinned Fixed Page Header: Back Button, Title, Subtitle, and Mode Switcher */}
        <div className="shrink-0 bg-white/95 backdrop-blur-md px-2.5 py-3 sm:p-5 pb-2.5 sm:pb-3 border-b border-slate-100 space-y-2.5 z-20 shadow-2xs">
          <div className="relative flex items-center justify-center min-h-[36px]">
            <button
              type="button"
              onClick={handleResetAndClose}
              className="absolute left-0 inline-flex items-center space-x-1 text-xs font-bold text-amber-800 hover:text-amber-950 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 rounded-xl border border-amber-200/80 transition-all cursor-pointer active:scale-95 z-10"
              title="Return to Previous Screen"
            >
              <ChevronLeft className="w-4 h-4 text-amber-700" />
              <span>Back</span>
            </button>

            <h1 className="text-base sm:text-lg font-black text-slate-900 font-cinzel tracking-tight text-center">
              {isExchangeEnabled ? 'Sell / Exchange' : 'Sell Vehicle'}
            </h1>
          </div>

          <p className="text-[11px] text-slate-500 font-medium text-center leading-snug">
            {requestType === 'sell' 
              ? (isOnlineSalesEnabled 
                  ? 'Choose Park n Sale Showroom Consignment or Direct Online Listing' 
                  : 'Park n Sale Showroom Consignment & Platform Showcase')
              : 'Trade in your exotic against our curated showroom fleet with guaranteed instant valuation'}
          </p>

          {/* 2 MAIN SWITCH BUTTONS: SELL vs EXCHANGE (Pinned at identical position) */}
          {!isSuccess && isExchangeEnabled && (
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setRequestType('sell');
                  if (scrollContainerRef.current) scrollContainerRef.current.scrollTop = 0;
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  requestType === 'sell'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Tag className="w-3.5 h-3.5" />
                <span>Sell Vehicle</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRequestType('exchange');
                  if (scrollContainerRef.current) scrollContainerRef.current.scrollTop = 0;
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  requestType === 'exchange'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
                <span>Exchange / Trade-In</span>
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Form Content */}
        <div ref={scrollContainerRef} className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-2.5 py-3 sm:p-6 pt-3 space-y-4" style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}>

        {isSuccess ? (
          <div className="text-center py-6 space-y-4 bg-emerald-50/70 rounded-3xl border border-emerald-200 p-6">
            <div className="w-14 h-14 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-md shadow-emerald-500/20">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h4 className="text-lg font-black text-emerald-950 font-cinzel">
                {submittedData?.type === 'exchange' 
                  ? 'Exchange Request Confirmed!' 
                  : submittedData?.saleMethod === 'park-n-sale'
                  ? 'Park n Sale Consignment Booked!'
                  : 'Online Listing Submitted & Paid!'}
              </h4>
              <p className="text-xs text-emerald-800 font-bold mt-1">
                Reference ID: <span className="font-mono">{submittedData?.id}</span>
              </p>
              
              {submittedData?.saleMethod === 'park-n-sale' ? (
                <div className="mt-3 p-3 bg-white/80 rounded-2xl border border-emerald-200 text-left space-y-1.5 text-xs">
                  <p className="font-bold text-slate-900 flex items-center space-x-1.5">
                    <Building2 className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Showroom Hub: {submittedData?.hubName}</span>
                  </p>
                  <p className="text-slate-600 flex items-center space-x-1.5">
                    <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Drop-off Date: <strong>{submittedData?.dropOffDate}</strong> ({submittedData?.dropOffTime || 'Day Slot'})</span>
                  </p>
                  <p className="text-[11px] text-emerald-900 pt-1 border-t border-emerald-100">
                    ✨ Once we receive and verify your vehicle at the showroom hub, our admin approves it and it goes <strong>LIVE on the AutoVault website</strong>!
                  </p>
                </div>
              ) : submittedData?.saleMethod === 'online' ? (
                <div className="mt-3 p-3 bg-white/80 rounded-2xl border border-emerald-200 text-left space-y-2 text-xs">
                  <div className="flex items-center justify-between p-2 rounded-xl bg-emerald-100/70 border border-emerald-300">
                    <span className="font-bold text-emerald-900 flex items-center space-x-1">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Razorpay Payment Verified: {formatINR(onlineListingFee)}</span>
                    </span>
                    <span className="font-mono text-[10px] text-emerald-800 font-bold">
                      {submittedData?.paymentId || 'pay_verified'}
                    </span>
                  </div>
                  <p className="font-bold text-slate-900 flex items-center space-x-1.5">
                    <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>Location: {submittedData?.city}, {submittedData?.state}</span>
                  </p>
                  <p className="text-[11px] text-emerald-900 pt-1 border-t border-emerald-100">
                    ✨ Your online listing will be live for <strong>30 days</strong>. Once reviewed by admin, it will appear in the <strong>Online Marketplace</strong> with your direct contact number!
                  </p>
                </div>
              ) : (
                <p className="text-xs text-slate-600 mt-2 max-w-sm mx-auto leading-relaxed">
                  Our Chief Exotic Valuation Partner is reviewing your vehicle inspection media ({totalCapturedCount} photos) and will reach out to <strong>{submittedData?.clientPhone}</strong>.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={handleResetAndClose}
              className="bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 px-6 rounded-xl text-xs font-black uppercase tracking-wider shadow-md cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* IF SELL: 2 DISTINCT OPTIONS -> PARK N SALE vs ONLINE */}
            {requestType === 'sell' && (
              <div className="space-y-3 bg-gradient-to-br from-amber-500/10 via-slate-50 to-amber-500/5 p-4 rounded-3xl border border-amber-200/90 shadow-2xs">
                {isOnlineSalesEnabled ? (
                  <>
                    <div className="flex items-center justify-between pb-1 border-b border-amber-200/60">
                      <span className="text-[10.5px] font-black uppercase tracking-wider text-amber-950 flex items-center space-x-1.5">
                        <ShieldCheck className="w-4 h-4 text-amber-600" />
                        <span>Choose Selling Method *</span>
                      </span>
                    </div>

                    {/* Selling Method Cards: Park n Sale vs Online (Online Sale is hidden when disabled by admin) */}
                    <div className="grid grid-cols-2 gap-2.5">
                      {/* Option 1: Park n Sale */}
                      <button
                        type="button"
                        onClick={() => setSaleMethod('park-n-sale')}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between relative ${
                          saleMethod === 'park-n-sale'
                            ? 'bg-amber-600 text-white border-amber-600 shadow-md ring-2 ring-amber-400/40'
                            : 'bg-white text-slate-800 border-slate-200 hover:border-amber-300'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full mb-1">
                          <div className={`w-7 h-7 rounded-xl flex items-center justify-center ${
                            saleMethod === 'park-n-sale' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                          }`}>
                            <Building2 className="w-4 h-4" />
                          </div>
                          <span className={`text-[8.5px] font-black px-1.5 py-0.5 rounded uppercase ${
                            saleMethod === 'park-n-sale' ? 'bg-amber-800 text-amber-100' : 'bg-slate-100 text-slate-600'
                          }`}>
                            Showroom
                          </span>
                        </div>
                        <div>
                          <h4 className="text-xs font-black uppercase tracking-tight">Park n Sale</h4>
                          <p className={`text-[9.5px] leading-tight mt-0.5 ${
                            saleMethod === 'park-n-sale' ? 'text-amber-100' : 'text-slate-500'
                          }`}>
                            Park at Hub • Inspect & Approve • Live on Website
                          </p>
                        </div>
                      </button>

                      {/* Option 2: Online */}
                      <button
                        type="button"
                        onClick={() => setSaleMethod('online')}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between relative ${
                          saleMethod === 'online'
                            ? 'bg-amber-600 text-white border-amber-600 shadow-md ring-2 ring-amber-400/40'
                            : 'bg-white text-slate-800 border-slate-200 hover:border-amber-300'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full mb-1">
                          <div className={`w-7 h-7 rounded-xl flex items-center justify-center ${
                            saleMethod === 'online' ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-800'
                          }`}>
                            <Globe className="w-4 h-4" />
                          </div>
                          <span className={`text-[8.5px] font-black px-1.5 py-0.5 rounded uppercase ${
                            saleMethod === 'online' ? 'bg-amber-800 text-amber-100' : 'bg-slate-100 text-slate-600'
                          }`}>
                            Direct
                          </span>
                        </div>
                        <div>
                          <h4 className="text-xs font-black uppercase tracking-tight">Online Sale</h4>
                          <p className={`text-[9.5px] leading-tight mt-0.5 ${
                            saleMethod === 'online' ? 'text-amber-100' : 'text-slate-500'
                          }`}>
                            {onlineListingFeeEnabled ? 'GPS & City • Razorpay Fee • Direct Calls' : 'GPS & City • Free Listing • Direct Calls'}
                          </p>
                        </div>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between pb-1 border-b border-amber-200/60">
                    <span className="text-[10.5px] font-black uppercase tracking-wider text-amber-950 flex items-center space-x-1.5">
                      <Building2 className="w-4 h-4 text-amber-600" />
                      <span>Showroom Hub & Parking Schedule</span>
                    </span>
                  </div>
                )}

                {/* DYNAMIC SUB-FIELDS BASED ON CHOSEN SELL OPTION */}
                {saleMethod === 'park-n-sale' ? (
                  <div className="p-3 bg-white rounded-2xl border border-amber-200 space-y-2.5 animate-fadeIn">
                    {isOnlineSalesEnabled && (
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-700 flex items-center space-x-1">
                          <Building2 className="w-3.5 h-3.5 text-amber-600" />
                          <span>Showroom Hub & Parking Schedule</span>
                        </span>
                      </div>
                    )}

                    {/* Showroom Hub Dropdown */}
                    <div>
                      <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                        Select AutoVault Showroom Hub *
                      </label>
                      <div className="relative">
                        <select
                          value={selectedHubId}
                          onChange={(e) => setSelectedHubId(e.target.value)}
                          className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl px-3 pr-8 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white appearance-none cursor-pointer shadow-2xs"
                          required
                        >
                          {(showrooms.length > 0 ? showrooms : DEFAULT_SHOWROOM_HUBS).map(hub => (
                            <option key={hub.id} value={hub.id}>
                              {hub.name} ({hub.city}, {hub.state})
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>

                      {selectedHubObj && (
                        <p className="text-[10px] text-slate-500 mt-1 pl-1 flex items-center space-x-1">
                          <MapPin className="w-3 h-3 text-amber-600 shrink-0" />
                          <span className="truncate">{selectedHubObj.address} • {selectedHubObj.workingHours}</span>
                        </p>
                      )}
                    </div>

                    {/* Date and Time the customer will come and park the car (Strict equal 50/50 sizing & clean gap) */}
                    <div className="grid grid-cols-2 gap-3 pt-1 w-full">
                      <div className="w-full min-w-0">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1 truncate">
                          Parking Date *
                        </label>
                        <div className="relative w-full min-w-0">
                          <input
                            type="date"
                            min={new Date().toISOString().split('T')[0]}
                            value={dropOffDate}
                            onChange={(e) => setDropOffDate(e.target.value)}
                            className="w-full min-w-0 h-11 bg-slate-50 border border-slate-200 rounded-xl px-2.5 text-center text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white cursor-pointer shadow-2xs box-border"
                            style={{ WebkitAppearance: 'none', appearance: 'none', height: '44px', minHeight: '44px', maxHeight: '44px', lineHeight: '1.2' }}
                            required
                          />
                        </div>
                      </div>

                      <div className="w-full min-w-0">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1 truncate">
                          Time Slot *
                        </label>
                        <div className="relative w-full min-w-0">
                          <select
                            value={dropOffTime}
                            onChange={(e) => setDropOffTime(e.target.value)}
                            className="w-full min-w-0 h-11 bg-slate-50 border border-slate-200 rounded-xl pl-2 pr-6 text-center text-[10.5px] sm:text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white appearance-none cursor-pointer shadow-2xs box-border"
                            style={{ WebkitAppearance: 'none', appearance: 'none', height: '44px', minHeight: '44px', maxHeight: '44px', lineHeight: '1.2' }}
                          >
                            <option value="10:00 AM - 12:00 PM">10:00 AM - 12:00 PM</option>
                            <option value="11:00 AM - 1:00 PM">11:00 AM - 1:00 PM</option>
                            <option value="1:00 PM - 3:00 PM">1:00 PM - 3:00 PM</option>
                            <option value="3:00 PM - 5:00 PM">3:00 PM - 5:00 PM</option>
                            <option value="5:00 PM - 7:00 PM">5:00 PM - 7:00 PM</option>
                            <option value="7:00 PM - 9:00 PM">7:00 PM - 9:00 PM</option>
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>
                    </div>

                    <p className="text-[10px] text-amber-900/80 bg-amber-50 p-2 rounded-xl border border-amber-200/60 leading-tight">
                      📌 <strong>Workflow:</strong> Bring your car on the scheduled date to the selected hub. Once received by our desk, it will be approved and published <strong>LIVE on the website</strong>.
                    </p>
                  </div>
                ) : (
                  /* Online Sale fields: State, City Dropdowns & GPS Location Capture */
                  <div className="p-3 bg-white rounded-2xl border border-blue-200 space-y-2.5 animate-fadeIn">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-700 flex items-center space-x-1">
                        <Globe className="w-3.5 h-3.5 text-blue-600" />
                        <span>Online Listing Details & Location</span>
                      </span>
                    </div>

                    {/* Listing Charge Banner */}
                    <div className="p-3 bg-gradient-to-br from-amber-50 via-white to-amber-50/50 rounded-2xl border border-amber-300 shadow-2xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-1.5">
                          <CreditCard className="w-4 h-4 text-amber-600" />
                          <span className="text-xs font-black uppercase tracking-wider text-slate-900">
                            Listing Fee:{' '}
                            {onlineListingFeeEnabled ? (
                              <span className="text-amber-700 font-cinzel">{formatINR(onlineListingFee)}</span>
                            ) : (
                              <span className="text-emerald-700 font-black">FREE (₹0)</span>
                            )}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowPerksModal(true)}
                          className="inline-flex items-center space-x-1 text-[10px] font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 px-2.5 py-1 rounded-xl border border-amber-300 shadow-2xs transition-all cursor-pointer active:scale-95"
                          title="View Online Listing Perks & Privileges"
                        >
                          <Sparkles className="w-3 h-3 text-amber-600" />
                          <span>View Perks</span>
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-600 leading-tight">
                        {onlineListingFeeEnabled 
                          ? 'Fixed charge for 30 Days Live Online Showcase. Buyers will call and WhatsApp you directly on your phone.'
                          : 'Promotional Offer: List your vehicle 100% free with zero platform fee. Direct buyer calls & WhatsApp.'}
                      </p>

                      {/* Online Listing Perks & Privileges Link */}
                      <div className="pt-0.5">
                        <button
                          type="button"
                          onClick={() => setShowPerksModal(true)}
                          className="inline-flex items-center space-x-1.5 text-[10.5px] font-bold text-amber-800 hover:text-amber-950 underline decoration-amber-500/70 hover:decoration-amber-900 underline-offset-2 cursor-pointer transition-colors group"
                        >
                          <Sparkles className="w-3 h-3 text-amber-600 group-hover:scale-110 transition-transform" />
                          <span>Online Listing Perks & Privileges</span>
                        </button>
                      </div>

                      {paidPaymentId && (
                        <div className="pt-1 flex items-center space-x-1 text-[10px] font-bold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Payment Completed (Ref: {paidPaymentId})</span>
                        </div>
                      )}
                    </div>

                    {/* State and City Dropdowns */}
                    <div className="grid grid-cols-2 gap-2">
                      {/* State Dropdown */}
                      <div>
                        <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                          State / Region *
                        </label>
                        {!isCustomState ? (
                          <div className="relative">
                            <select
                              value={state}
                              onChange={(e) => handleStateChange(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white appearance-none pr-7 cursor-pointer"
                              required
                            >
                              {INDIAN_STATES.map(st => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                              <option value="__custom__">+ Enter Custom State...</option>
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        ) : (
                          <div className="flex items-center space-x-1">
                            <input
                              type="text"
                              value={customState}
                              onChange={(e) => setCustomState(e.target.value)}
                              placeholder="Enter State..."
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => { setIsCustomState(false); setState('Maharashtra'); }}
                              className="p-1.5 text-xs text-slate-400 hover:text-slate-700"
                              title="Back to list"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* City Dropdown */}
                      <div>
                        <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                          City *
                        </label>
                        {!isCustomCity ? (
                          <div className="relative">
                            <select
                              value={city}
                              onChange={(e) => handleCityChange(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white appearance-none pr-7 cursor-pointer"
                              required
                            >
                              {availableCitiesForState.map(ct => (
                                <option key={ct} value={ct}>{ct}</option>
                              ))}
                              <option value="__custom__">+ Enter Custom City...</option>
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        ) : (
                          <div className="flex items-center space-x-1">
                            <input
                              type="text"
                              value={customCity}
                              onChange={(e) => setCustomCity(e.target.value)}
                              placeholder="Enter City..."
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                              required
                            />
                            {availableCitiesForState.length > 0 && (
                              <button
                                type="button"
                                onClick={() => { setIsCustomCity(false); setCity(availableCitiesForState[0]); }}
                                className="p-1.5 text-xs text-slate-400 hover:text-slate-700"
                                title="Back to list"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* GPS Location Capture Button & Coordinates */}
                    <div className="pt-1 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block">
                          Pinpoint Vehicle Location (GPS)
                        </label>
                        {locationCaptured && (
                          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded flex items-center space-x-1">
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>GPS Locked</span>
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleCaptureLocation}
                        disabled={isCapturingLocation}
                        className={`w-full py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center space-x-2 transition-all cursor-pointer active:scale-98 ${
                          locationCaptured
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100'
                            : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                        }`}
                      >
                        <LocateFixed className={`w-4 h-4 ${isCapturingLocation ? 'animate-spin' : ''}`} />
                        <span>
                          {isCapturingLocation 
                            ? 'Pinpointing GPS Coordinates...' 
                            : locationCaptured 
                            ? `GPS Captured (${latitude?.toFixed(4)}, ${longitude?.toFixed(4)}) - Retake` 
                            : '📍 Capture Live Location (GPS)'}
                        </span>
                      </button>

                      {locationError && (
                        <p className="text-[10px] text-amber-700 bg-amber-50 p-2 rounded-xl border border-amber-200">
                          {locationError}
                        </p>
                      )}

                      {/* Optional Location Address Field */}
                      <div>
                        <input
                          type="text"
                          value={locationAddress}
                          onChange={(e) => setLocationAddress(e.target.value)}
                          placeholder="Specific locality / landmark (e.g. Bandra West, Near Linking Rd)"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* IF EXCHANGE: CHOOSE DESIRED VEHICLE IN EXCHANGE (STARTING AT EXACT SAME POSITION) */}
            {requestType === 'exchange' && (
              <div className="space-y-3 bg-gradient-to-br from-amber-500/10 via-slate-50 to-amber-500/5 p-4 rounded-3xl border border-amber-200/90 shadow-2xs">
                <div className="flex items-center justify-between pb-1 border-b border-amber-200/60">
                  <span className="text-[10.5px] font-black uppercase tracking-wider text-amber-950 flex items-center space-x-1.5">
                    <Repeat className="w-4 h-4 text-amber-600" />
                    <span>Select Desired Car in Exchange *</span>
                  </span>
                </div>

                {/* Dropdowns for Desired Brand & Desired Model */}
                <div className="p-3 bg-white rounded-2xl border border-amber-200 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Desired Brand Dropdown */}
                    <div>
                      <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                        Desired Brand *
                      </label>
                      <div className="relative">
                        <select
                          value={desiredBrand}
                          onChange={(e) => {
                            const b = e.target.value;
                            setDesiredBrand(b);
                            const models = b === 'Any' ? [] : getModelsForBrand(b);
                            setDesiredModel(models.length > 0 ? models[0] : 'Any Model');
                            setIsCustomDesiredModel(false);
                          }}
                          className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl px-3 pr-8 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white appearance-none cursor-pointer shadow-2xs"
                        >
                          <option value="Any">Any Curated Exotic Brand</option>
                          {brandsList.map(b => (
                            <option key={b} value={b}>{b}</option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* Desired Model Dropdown */}
                    <div>
                      <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                        Desired Model *
                      </label>
                      {!isCustomDesiredModel ? (
                        <div className="relative">
                          <select
                            value={desiredModel}
                            onChange={(e) => {
                              if (e.target.value === '__custom__') {
                                setIsCustomDesiredModel(true);
                                setCustomDesiredModel('');
                              } else {
                                setDesiredModel(e.target.value);
                              }
                            }}
                            className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl px-3 pr-8 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white appearance-none cursor-pointer shadow-2xs"
                          >
                            <option value="Any Model">Any Model in Fleet</option>
                            {(desiredBrand !== 'Any' ? getModelsForBrand(desiredBrand) : []).map(m => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                            <option value="__custom__">+ Enter Custom Model...</option>
                          </select>
                          <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      ) : (
                        <div className="flex items-center space-x-1.5">
                          <input
                            type="text"
                            value={customDesiredModel}
                            onChange={(e) => setCustomDesiredModel(e.target.value)}
                            placeholder="e.g. F8 Tributo, GT3 RS"
                            className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white shadow-2xs"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setIsCustomDesiredModel(false);
                              setDesiredModel('Any Model');
                            }}
                            className="h-11 px-2.5 text-xs text-slate-400 hover:text-slate-700 bg-slate-100 rounded-xl cursor-pointer"
                            title="Back to dropdown"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Target Year Range & Target Budget */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                        Target Year Range
                      </label>
                      <input
                        type="text"
                        value={desiredYearRange}
                        onChange={(e) => setDesiredYearRange(e.target.value)}
                        placeholder="e.g. 2021 - 2025"
                        className="w-full h-10 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white shadow-2xs"
                      />
                    </div>
                    <div>
                      <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                        Target Budget Range
                      </label>
                      <input
                        type="text"
                        value={desiredPriceRange}
                        onChange={(e) => setDesiredPriceRange(e.target.value)}
                        placeholder="e.g. ₹2.5 Cr - ₹4.0 Cr"
                        className="w-full h-10 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white shadow-2xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {formError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-start space-x-2 animate-fadeIn">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{formError}</span>
              </div>
            )}

            {/* VEHICLE DETAILS & MEDIA INSPECTION */}
            <div className="space-y-3.5 bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-700 flex items-center space-x-1">
                  <CarFront className="w-3.5 h-3.5 text-amber-600" />
                  <span>{requestType === 'exchange' ? 'Car You Want to Sell / Trade In' : 'Vehicle Details to Sell'}</span>
                </span>
              </div>

              {/* MEDIA INSPECTION WORKFLOW IN SEQUENCE */}
              <div className="space-y-2.5 pt-0.5">
                <div className="flex items-center justify-between border-b border-slate-200/60 pb-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
                    <Layers className="w-3.5 h-3.5 text-amber-600" />
                    <span>Inspection Media Workflow</span>
                  </span>
                </div>

                {/* 2 DISTINCT PRIMARY WORKFLOW BUTTONS */}
                <div className="grid grid-cols-1 gap-2.5">
                  
                  {/* BUTTON 1: CAPTURE OR UPLOAD VIDEO */}
                  <div className={`p-3 rounded-2xl border transition-all ${
                    videoData 
                      ? 'bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-500/20' 
                      : 'bg-white border-amber-200 hover:border-amber-400 shadow-2xs'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <div className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs ${
                          videoData ? 'bg-emerald-500 text-white' : 'bg-amber-100 text-amber-800'
                        }`}>
                          <Video className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 leading-tight">
                            1. Walkaround Video
                          </h4>
                          <p className="text-[9.5px] text-slate-500">
                            Capture with camera or upload a 360° walkaround
                          </p>
                        </div>
                      </div>

                      {videoData && (
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center space-x-1">
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Video Added</span>
                        </span>
                      )}
                    </div>

                    {videoData ? (
                      <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-emerald-200">
                        <div className="flex items-center space-x-2 truncate">
                          <div className="w-8 h-8 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center shrink-0">
                            <Play className="w-4 h-4 fill-amber-400" />
                          </div>
                          <div className="truncate">
                            <p className="text-xs font-bold text-slate-900 truncate max-w-[160px]">{videoData.name}</p>
                            <p className="text-[9px] text-slate-400">Walkaround video secured</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => videoUploadInputRef.current?.click()}
                            className="text-[10px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 px-2 py-1 rounded-lg border border-amber-200 cursor-pointer"
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            onClick={() => setVideoData(null)}
                            className="p-1 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                            title="Remove video"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setIsVideoStudioOpen(true)}
                          disabled={isVideoUploading}
                          className="py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold flex items-center justify-center space-x-1.5 cursor-pointer transition-all active:scale-98"
                        >
                          <Camera className="w-3.5 h-3.5 text-amber-700" />
                          <span>{isVideoUploading ? 'Uploading...' : 'Capture Video'}</span>
                        </button>
                        
                        <button
                          type="button"
                          onClick={() => videoUploadInputRef.current?.click()}
                          disabled={isVideoUploading}
                          className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-[11px] font-bold flex items-center justify-center space-x-1.5 cursor-pointer transition-all active:scale-98"
                        >
                          <Upload className="w-3.5 h-3.5 text-slate-600" />
                          <span>Upload Video</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* BUTTON 2: CAPTURE PHOTOS FROM ALL ANGLES (SEQUENTIAL WORKFLOW) */}
                  <div className={`p-3.5 rounded-2xl border transition-all ${
                    isAllMandatoryCompleted
                      ? 'bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-500/20'
                      : completedMandatoryCount > 0
                      ? 'bg-amber-50/60 border-amber-300'
                      : 'bg-white border-amber-300 hover:border-amber-400 shadow-2xs'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <div className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs ${
                          isAllMandatoryCompleted ? 'bg-emerald-500 text-white' : 'bg-amber-600 text-white'
                        }`}>
                          <Camera className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 leading-tight">
                            2. Capture Photos from All Angles
                          </h4>
                          <p className="text-[9.5px] text-slate-500">
                            10 Mandatory Angles • 4 Optional Scratches
                          </p>
                        </div>
                      </div>

                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                        isAllMandatoryCompleted
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : completedMandatoryCount > 0
                          ? 'bg-amber-100 text-amber-900 border-amber-300'
                          : 'bg-red-50 text-red-800 border-red-200'
                      }`}>
                        {completedMandatoryCount} / 10 Mandatory Done
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mb-2.5">
                      <div 
                        className={`h-full transition-all duration-300 ${
                          isAllMandatoryCompleted ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${(completedMandatoryCount / 10) * 100}%` }}
                      />
                    </div>

                    {/* Main Guided Workflow Trigger Button */}
                    <button
                      type="button"
                      onClick={() => handleOpenGuidedFlow()}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center space-x-2 cursor-pointer transition-all active:scale-98 shadow-xs ${
                        isAllMandatoryCompleted
                          ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                          : 'bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white shadow-amber-600/20'
                      }`}
                    >
                      <Camera className="w-4 h-4" />
                      <span>
                        {isAllMandatoryCompleted
                          ? 'Review / Edit All Angles (10/10 Captured)'
                          : completedMandatoryCount > 0
                          ? `Continue Angle Inspection (${completedMandatoryCount}/10)`
                          : 'Start Sequential Angle Inspection'}
                      </span>
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </button>

                    {/* Compact Angles Grid Preview */}
                    {!isGuidedFlowOpen && (
                    <div className="mt-3 pt-2.5 border-t border-slate-200/70">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                          Angle Slots Overview
                        </span>
                        <span className="text-[9px] text-slate-400">
                          Click any card to capture or replace
                        </span>
                      </div>

                      <div className="grid grid-cols-5 gap-1.5">
                        {INSPECTION_ANGLES.map((angle, idx) => {
                          const photo = anglePhotos[angle.id];
                          const hasPhoto = Boolean(photo?.url);
                          const isSkipped = Boolean(photo?.skipped);

                          return (
                            <button
                              key={angle.id}
                              type="button"
                              onClick={() => handleOpenGuidedFlow(idx)}
                              className={`p-1 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between aspect-square group ${
                                hasPhoto
                                  ? 'bg-emerald-50 border-emerald-300'
                                  : isSkipped
                                  ? 'bg-slate-100 border-slate-300 opacity-60'
                                  : angle.required
                                  ? 'bg-white border-amber-300 hover:border-amber-500'
                                  : 'bg-white border-dashed border-slate-300 hover:border-slate-400'
                              }`}
                            >
                              {hasPhoto ? (
                                <img src={photo.url} alt={angle.label} className="w-full h-full object-cover rounded-lg absolute inset-0" />
                              ) : null}

                              <div className="relative z-10 flex items-center justify-between w-full">
                                {hasPhoto ? (
                                  <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[8px] font-black shadow-xs">✓</span>
                                ) : isSkipped ? (
                                  <span className="text-[7px] font-bold px-1.5 py-0.5 rounded bg-slate-400 text-white">Skip</span>
                                ) : (
                                  <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold ${
                                    angle.required ? 'bg-amber-500 text-white' : 'bg-slate-200 text-slate-500'
                                  }`}>{idx + 1}</span>
                                )}
                              </div>

                              <div className="relative z-10 mt-auto pt-0.5">
                                <p className={`text-[8px] font-bold truncate ${
                                  hasPhoto ? 'text-white drop-shadow-md bg-black/50 px-1 rounded' : 'text-slate-800'
                                }`}>
                                  {angle.label.replace('Exterior', '').replace('Interior', '').trim()}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    )}
                  </div>

                </div>
              </div>

              {/* Grid: Brand, Model, Year, Km */}
              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200">
                {/* Brand Dropdown */}
                <div>
                  <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Brand *
                  </label>
                  <div className="relative">
                    <select
                      value={brand}
                      onChange={(e) => handleBrandChange(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 appearance-none pr-7 cursor-pointer"
                    >
                      {brandsList.map(b => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                      <option value="Other">+ Other Bespoke Brand...</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Model Dropdown */}
                <div>
                  <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Model & Variant *
                  </label>
                  {!isCustomModel ? (
                    <div className="relative">
                      <select
                        value={model}
                        onChange={(e) => handleModelChange(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-amber-500 appearance-none pr-7 cursor-pointer"
                        required
                      >
                        {availableModelsForBrand.map(m => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                        <option value="__custom__">+ Enter Custom Model...</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  ) : (
                    <div className="flex items-center space-x-1">
                      <input
                        type="text"
                        value={customModel}
                        onChange={(e) => setCustomModel(e.target.value)}
                        placeholder="Specify Model (e.g. 911 GT3 RS)..."
                        className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-amber-500 placeholder-slate-400"
                        required
                      />
                      {availableModelsForBrand.length > 0 && (
                        <button
                          type="button"
                          onClick={() => { setIsCustomModel(false); setModel(availableModelsForBrand[0]); }}
                          className="p-1.5 text-xs text-slate-400 hover:text-slate-700"
                          title="Back to list"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {brand === 'Other' && (
                  <div className="col-span-2">
                    <input
                      type="text"
                      value={customBrand}
                      onChange={(e) => setCustomBrand(e.target.value)}
                      placeholder="Specify custom brand (e.g. Bugatti, Pagani, Koenigsegg)..."
                      className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-amber-500"
                      required
                    />
                  </div>
                )}

                {/* Year */}
                <div>
                  <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Manufacturing Year *
                  </label>
                  <input
                    type="number"
                    min="1990"
                    max="2026"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>

                {/* Km (Mileage) */}
                <div>
                  <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Odometer / Km *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    value={km}
                    onChange={(e) => setKm(e.target.value)}
                    placeholder="e.g. 8500 km"
                    className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-amber-500 placeholder-slate-400"
                    required
                  />
                </div>

                {/* Expected Price (Optional) */}
                <div className="col-span-2">
                  <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Expected Buyout Valuation (₹ INR)
                  </label>
                  <input
                    type="number"
                    value={expectedPrice}
                    onChange={(e) => setExpectedPrice(e.target.value)}
                    placeholder="e.g. 24800000 (AutoVault Concierge will also value it)"
                    className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-amber-500 placeholder-slate-400"
                  />
                </div>
              </div>
            </div>

            {/* VIP CONTACT & VALUATION NOTES */}
            <div className="space-y-2.5 bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-700 block">
                VIP Contact & Valuation Notes
              </span>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>

                <div>
                  <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    WhatsApp Phone *
                  </label>
                  <input
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="+91 Mobile Number"
                    className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>

                <div className="col-span-2">
                  <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Special Specs / Service History / Condition Notes
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Single owner, full authorized dealer service history, ceramic coated, carbon package..."
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-amber-500 resize-none placeholder-slate-400"
                  />
                </div>
              </div>
            </div>

            {/* Submit Action Button (Clean gap above BottomNav footer) */}
            <div 
              className="pt-3 pb-20 sm:pb-24 flex flex-col items-center"
              style={{ paddingBottom: 'max(5.25rem, calc(4.75rem + env(safe-area-inset-bottom, 16px)))' }}
            >
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full max-w-sm h-12 px-5 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 active:scale-[0.98] text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-600/25 flex items-center justify-center space-x-2 transition-all cursor-pointer border border-amber-400/40 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 shrink-0 text-amber-200" />
                <span className="truncate">
                  {isSubmitting 
                    ? 'Submitting...' 
                    : requestType === 'exchange' 
                    ? 'Submit for Exchange' 
                    : saleMethod === 'park-n-sale'
                    ? 'Confirm Park n Sale'
                    : paidPaymentId 
                    ? 'Submit for Admin Review' 
                    : onlineListingFeeEnabled
                    ? `Pay ${formatINR(onlineListingFee)} • List Online`
                    : 'List Online for Free'}
                </span>
                <ChevronRight className="w-4 h-4 shrink-0 text-amber-200" />
              </button>
            </div>
          </form>
        )}
      </div>

        {/* RAZORPAY PAYMENT GATEWAY CHECKOUT MODAL OVERLAY */}
        {isRazorpayModalOpen && (
          <div className="fixed inset-0 z-60 bg-white flex flex-col overflow-hidden animate-fadeIn">
            <div className="w-full h-full bg-white overflow-y-auto flex flex-col max-w-xl mx-auto">
              {/* Razorpay Blue Branding Header */}
              <div className="bg-[#0c2340] text-white p-4 space-y-1 relative">
                <button
                  type="button"
                  onClick={() => setIsRazorpayModalOpen(false)}
                  className="absolute top-3 right-3 p-1 rounded-full text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-300 font-bold">
                    Razorpay Gateway
                  </span>
                </div>
                <h4 className="text-sm font-extrabold font-cinzel text-white">AutoVault Exotics India</h4>
                <div className="pt-1 flex items-baseline justify-between">
                  <span className="text-xs text-slate-300">Amount Payable:</span>
                  <span className="text-lg font-black font-cinzel text-amber-400">
                    {formatINR(onlineListingFee)}
                  </span>
                </div>
              </div>

              {/* Order Details Bar */}
              <div className="bg-slate-50 px-4 py-2 border-b border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
                <span>30-Day Online Listing: <strong>{year} {brand} {model}</strong></span>
                <span className="text-[9px] font-mono text-slate-400">SECURE SSL</span>
              </div>

              {/* Payment Methods Selection */}
              <div className="p-4 space-y-3">
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl text-[10.5px] font-bold">
                  <button
                    type="button"
                    onClick={() => setPaymentMethodTab('upi')}
                    className={`py-1.5 rounded-lg transition-all ${
                      paymentMethodTab === 'upi' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                    }`}
                  >
                    UPI / QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethodTab('card')}
                    className={`py-1.5 rounded-lg transition-all ${
                      paymentMethodTab === 'card' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                    }`}
                  >
                    Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethodTab('netbanking')}
                    className={`py-1.5 rounded-lg transition-all ${
                      paymentMethodTab === 'netbanking' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                    }`}
                  >
                    NetBanking
                  </button>
                </div>

                {/* Tab 1: UPI */}
                {paymentMethodTab === 'upi' && (
                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-2">
                    <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 flex items-center justify-center mx-auto shadow-2xs">
                      <QrCode className="w-10 h-10 text-slate-800" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Scan & Pay via any UPI App</p>
                      <p className="text-[10px] text-slate-400">Google Pay, PhonePe, Paytm, BHIM</p>
                    </div>
                    <div className="text-[10px] font-mono bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 inline-block">
                      UPI ID: autovault.vip@razorpay
                    </div>
                  </div>
                )}

                {/* Tab 2: Card */}
                {paymentMethodTab === 'card' && (
                  <div className="space-y-2 text-xs">
                    <div>
                      <label className="text-[9px] font-bold uppercase text-slate-400 block mb-0.5">Card Number</label>
                      <input
                        type="text"
                        defaultValue="4111 •••• •••• 9820"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-mono text-slate-800"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[9px] font-bold uppercase text-slate-400 block mb-0.5">Expiry</label>
                        <input
                          type="text"
                          defaultValue="08/29"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-mono text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-bold uppercase text-slate-400 block mb-0.5">CVV</label>
                        <input
                          type="password"
                          defaultValue="•••"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-mono text-slate-800"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab 3: NetBanking */}
                {paymentMethodTab === 'netbanking' && (
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank'].map((bank) => (
                      <div key={bank} className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center space-x-1.5 cursor-pointer hover:bg-slate-100">
                        <Building2 className="w-3.5 h-3.5 text-slate-600" />
                        <span className="font-bold text-[11px] text-slate-800 truncate">{bank}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Pay Action Button */}
                <button
                  type="button"
                  disabled={paymentProcessing}
                  onClick={handleRazorpayPaymentSuccess}
                  className="w-full py-3 px-4 rounded-xl bg-[#0c2340] hover:bg-[#15345b] text-white font-extrabold text-xs uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-blue-900/20 cursor-pointer active:scale-98 transition-all"
                >
                  <Lock className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {paymentProcessing 
                      ? 'Contacting Razorpay...' 
                      : `Pay ${formatINR(onlineListingFee)} with Razorpay`}
                  </span>
                </button>

                <p className="text-[9.5px] text-slate-400 text-center leading-tight">
                  🔒 By clicking Pay, you authorize a one-time listing fee of {formatINR(onlineListingFee)} for 30 days active platform placement.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* GUIDED SEQUENTIAL INSPECTION MODAL */}
        {isGuidedFlowOpen && (
          <div className="fixed inset-0 z-60 bg-white flex flex-col overflow-hidden animate-fadeIn">
            <div className="w-full h-full bg-white p-5 space-y-4 overflow-y-auto no-scrollbar flex flex-col justify-between max-w-xl mx-auto">
              
              {/* Guided Header */}
              <div className="space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center font-black text-xs">
                      {currentAngleIndex + 1}
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-900 font-cinzel leading-tight">
                        {activeGuidedAngle.label}
                      </h4>
                      <p className="text-[10px] text-slate-500">
                        Step {currentAngleIndex + 1} of {INSPECTION_ANGLES.length}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      activeGuidedAngle.required
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}>
                      {activeGuidedAngle.required ? 'Mandatory *' : 'Optional (Can Skip)'}
                    </span>

                    <button
                      type="button"
                      onClick={() => setIsGuidedFlowOpen(false)}
                      className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Horizontal Step Dots */}
                <div className="flex items-center justify-center gap-1 py-1 flex-wrap">
                  {INSPECTION_ANGLES.map((angle, idx) => {
                    const isCaptured = Boolean(anglePhotos[angle.id]?.url);
                    const isSkipped = Boolean(anglePhotos[angle.id]?.skipped);
                    const isActive = idx === currentAngleIndex;

                    return (
                      <button
                        key={angle.id}
                        type="button"
                        onClick={() => setCurrentAngleIndex(idx)}
                        title={`${idx + 1}. ${angle.label}`}
                        className={`w-5 h-5 rounded-full text-[8px] font-bold shrink-0 flex items-center justify-center transition-all cursor-pointer ${
                          isActive
                            ? 'bg-amber-600 text-white shadow-md ring-2 ring-amber-400/50 scale-125'
                            : isCaptured
                            ? 'bg-emerald-500 text-white'
                            : isSkipped
                            ? 'bg-slate-300 text-slate-500'
                            : angle.required
                            ? 'bg-slate-200 text-slate-600'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {isCaptured ? <Check className="w-2.5 h-2.5" /> : idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Main Angle Capture & Preview Viewport */}
              <div className="space-y-3 py-1">
                <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-amber-950 flex items-start space-x-2.5">
                  <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="text-xs font-bold">{activeGuidedAngle.subtitle}</h5>
                    <p className="text-[11px] text-amber-800/90 leading-relaxed mt-0.5">
                      {activeGuidedAngle.guide}
                    </p>
                  </div>
                </div>

                <div className="relative aspect-4/3 w-full bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 flex flex-col items-center justify-center group shadow-inner">
                  {activeAnglePhoto?.url ? (
                    <>
                      <img src={activeAnglePhoto.url} alt={activeGuidedAngle.label} className="w-full h-full object-cover" />
                      <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-xs text-white px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center space-x-1.5 border border-white/20">
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span>Angle Captured</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeAnglePhoto(activeGuidedAngle.id)}
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-red-600/90 text-white hover:bg-red-700 cursor-pointer shadow-md"
                        title="Remove photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : activeAnglePhoto?.skipped ? (
                    <div className="text-center p-6 space-y-2">
                      <div className="w-12 h-12 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                        <Check className="w-6 h-6" />
                      </div>
                      <p className="text-xs font-bold text-slate-300">Angle Marked as Skipped</p>
                    </div>
                  ) : (
                    <div className="text-center p-6 space-y-2">
                      <div className="w-12 h-12 rounded-full bg-slate-800 text-amber-400 flex items-center justify-center mx-auto border border-amber-400/20">
                        <Camera className="w-6 h-6" />
                      </div>
                      <p className="text-xs font-bold text-slate-200">No Photo Captured Yet</p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => angleCameraInputRef.current?.click()}
                      disabled={isPhotoUploading}
                      className="py-3 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs uppercase tracking-wider flex items-center justify-center space-x-2 cursor-pointer transition-all active:scale-98 shadow-md shadow-amber-600/20"
                    >
                      <Camera className="w-4 h-4" />
                      <span>{isPhotoUploading ? 'Saving...' : activeAnglePhoto?.url ? 'Retake Photo' : 'Capture Camera'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => angleUploadInputRef.current?.click()}
                      disabled={isPhotoUploading}
                      className="py-3 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs uppercase tracking-wider flex items-center justify-center space-x-2 border border-slate-300 cursor-pointer transition-all active:scale-98"
                    >
                      <Upload className="w-4 h-4 text-slate-600" />
                      <span>Upload Gallery</span>
                    </button>
                  </div>

                  {!activeGuidedAngle.required && (
                    <button
                      type="button"
                      onClick={handleSkipCurrentAngle}
                      className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-bold flex items-center justify-center space-x-1 cursor-pointer transition-all"
                    >
                      <span>Skip This Scratch Angle ⏭️</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Navigation Footer */}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={currentAngleIndex === 0}
                  onClick={() => setCurrentAngleIndex(prev => Math.max(0, prev - 1))}
                  className="py-2.5 px-3 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none flex items-center space-x-1 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                {currentAngleIndex < INSPECTION_ANGLES.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentAngleIndex(prev => prev + 1)}
                    className="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center space-x-1.5 cursor-pointer shadow-xs"
                  >
                    <span>Next Angle</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsGuidedFlowOpen(false)}
                    className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center space-x-1.5 cursor-pointer shadow-md"
                  >
                    <span>Done ({completedMandatoryCount}/10 Mandatory)</span>
                    <Check className="w-4 h-4" />
                  </button>
                )}
              </div>

            </div>
          </div>
        )}

        {/* ONLINE LISTING INCLUDED PERKS MODAL / TOOLTIP */}
        {showPerksModal && (
          <div className="fixed inset-0 z-[70] bg-white flex flex-col overflow-hidden animate-fadeIn">
            <div className="w-full h-full bg-white p-5 flex flex-col space-y-4 max-w-xl mx-auto overflow-hidden">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
                    <Globe className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 font-cinzel">
                      Online Listing Perks & Privileges
                    </h3>
                    <p className="text-[11px] text-slate-500 font-medium">Direct Marketplace Privileges</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPerksModal(false)}
                  className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer text-sm font-bold transition-colors"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-2 flex-1 overflow-y-auto no-scrollbar py-1">
                {onlineListingPerks.map((perk, i) => (
                  <div key={i} className="flex items-start space-x-2.5 p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/70 text-xs text-slate-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="font-semibold leading-relaxed">{perk}</span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowPerksModal(false)}
                className="w-full bg-slate-900 hover:bg-black text-amber-400 font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider cursor-pointer active:scale-98 transition-all"
              >
                Understood & Close
              </button>
            </div>
          </div>
        )}

      </div>

      <CarVideoStudioModal
        isOpen={isVideoStudioOpen}
        onClose={() => setIsVideoStudioOpen(false)}
        onVideoCaptured={handleStudioVideoCaptured}
        onFallbackFileCapture={() => videoCameraInputRef.current?.click()}
      />
    </div>
  );
}
