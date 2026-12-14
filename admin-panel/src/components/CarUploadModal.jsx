import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Car, 
  Gauge, 
  ShieldCheck, 
  Video, 
  CheckCircle2, 
  Plus, 
  Trash2,
  Sparkles,
  Flame,
  Camera,
  Upload,
  FileText,
  Calendar,
  MapPin,
  UserCheck,
  Play,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  Star
} from 'lucide-react';

import { formatINR, API_BASE_URL, getCarTitle } from '../utils/format';
import CarVideoRecorderModal from './CarVideoRecorderModal';
import indiaCatalogSeed from '../data/india_car_catalog_2011_2026.json';

const getInitialMergedCatalog = () => {
  try {
    const raw = localStorage.getItem('autovault_local_car_catalog');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        return parsed;
      }
    }
  } catch {}
  return indiaCatalogSeed?.catalog || {};
};

export default function CarUploadModal({ isOpen, onClose, onCarCreated, onCarUpdated, carToEdit, showrooms = [], socket = null }) {
  const [activeStep, setActiveStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [isVideoStudioOpen, setIsVideoStudioOpen] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [recordedVideoBlob, setRecordedVideoBlob] = useState(null);
  const [draggedImageIndex, setDraggedImageIndex] = useState(null);

  const videoFileInputRef = useRef(null);
  const videoCameraInputRef = useRef(null);
  const photoFileInputRef = useRef(null);
  const photoCameraInputRef = useRef(null);

  // Dynamic Dropdown Lists from Admin Master
  const [brandsList, setBrandsList] = useState([]);
  const [carCatalog, setCarCatalog] = useState(() => getInitialMergedCatalog());
  const [fleetAttributes, setFleetAttributes] = useState({
    bodyTypes: [
      { id: 'coupe', name: 'Coupe' },
      { id: 'convertible', name: 'Convertible' },
      { id: 'suv', name: 'SUV' },
      { id: 'estate-avant', name: 'Estate / Avant' },
      { id: 'sedan', name: 'Sedan' }
    ],
    fuelTypes: [
      { id: 'petrol', name: 'Petrol' },
      { id: 'hybrid', name: 'Hybrid' },
      { id: 'electric', name: 'Electric' },
      { id: 'diesel', name: 'Diesel' }
    ],
    transmissions: [
      "7-Speed Dual-Clutch PDK",
      "7-Speed F1 Dual-Clutch",
      "8-Speed Dual-Clutch (PDK / DCT)",
      "AMG SPEEDSHIFT TCT 9G",
      "8-Speed ZF Automatic with Paddle Shift",
      "8-Speed Tiptronic with Sport Differential",
      "6-Speed Manual with Rev-Matching",
      "Automatic with Paddle Shift"
    ],
    drivetrains: [
      "AWD (All-Wheel Drive)",
      "RWD (Rear-Wheel Drive)",
      "4WD (Four-Wheel Drive with Low Range)",
      "FWD (Front-Wheel Drive)"
    ],
    ownersList: [
      "1st Owner (Single Owner)",
      "2nd Owner (Corporate / Individual)",
      "3rd Owner",
      "4th Owner+"
    ],
    registrationStates: [
      "Maharashtra (MH-01 / MH-02)",
      "Delhi NCR (DL-01 / DL-03)",
      "Karnataka (KA-01 / KA-05)",
      "Tamil Nadu (TN-01 / TN-07)",
      "Haryana (HR-26 / HR-29)",
      "Telangana (TS-09 / TS-10)",
      "Gujarat (GJ-01 / GJ-06)",
      "Punjab (PB-65 / PB-10)",
      "West Bengal (WB-02 / WB-06)",
      "Rajasthan (RJ-14 / RJ-45)",
      "Kerala (KL-01 / KL-07)",
      "Uttar Pradesh (UP-16 / UP-32)",
      "Goa (GA-03 / GA-07)",
      "Chandigarh (CH-01)",
      "Bharat Series (BH Series)"
    ]
  });
  const [customMode, setCustomMode] = useState({
    make: false,
    model: false,
    variant: false,
    bodyType: false,
    year: false,
    numberOfOwners: false,
    manufacturedMonthYear: false,
    registrationState: false,
    registrationMonthYear: false,
    transmission: false,
    drivetrain: false,
    fuelType: false
  });

  const toggleCustom = (field) => {
    setCustomMode(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const MODEL_SUGGESTIONS = {
    'Porsche': ['911 GT3 (992)', '911 Turbo S', '718 Cayman GT4 RS', 'Taycan Turbo S', 'Panamera GTS', 'Cayenne Turbo GT'],
    'Ferrari': ['F8 Tributo Spider', 'SF90 Stradale', '296 GTB', '812 Superfast', 'Roma Spider', 'Purosangue'],
    'Mercedes-AMG': ['G 63 AMG 4MATIC+', 'AMG GT Black Series', 'AMG SL 55 4MATIC+', 'E 63 S AMG 4MATIC+', 'C 63 AMG'],
    'Aston Martin': ['DBS Superleggera', 'Vantage V8', 'DBX 707', 'DB12 Coupe', 'Valhalla'],
    'Audi': ['RS6 Avant', 'R8 V10 Performance', 'RSQ8', 'e-tron GT RS', 'RS7 Sportback'],
    'Lamborghini': ['Huracán STO', 'Urus Performante', 'Revuelto', 'Aventador SVJ'],
    'Bentley': ['Continental GT Speed', 'Flying Spur V8', 'Bentayga W12'],
    'Rolls-Royce': ['Ghost Extended', 'Cullinan Black Badge', 'Spectre EV', 'Phantom VIII'],
    'BMW': ['M8 Competition', 'M5 CS', 'M4 CSL', 'XM Label Red'],
    'Land Rover': ['Range Rover SV Autobiography', 'Defender 110 V8', 'Range Rover Sport SVR']
  };

  const YEAR_OPTIONS = [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2012, 2010];
  const MONTH_YEAR_OPTIONS = [
    'January 2026', 'February 2026', 'March 2026',
    'December 2025', 'November 2025', 'October 2025', 'September 2025', 'August 2025', 'July 2025', 'June 2025', 'May 2025', 'April 2025', 'March 2025', 'February 2025', 'January 2025',
    'December 2024', 'November 2024', 'October 2024', 'September 2024', 'August 2024', 'July 2024', 'June 2024', 'May 2024', 'April 2024', 'March 2024', 'February 2024', 'January 2024',
    'December 2023', 'November 2023', 'October 2023', 'September 2023', 'August 2023', 'June 2023', 'March 2023', 'January 2023',
    'December 2022', 'June 2022', 'January 2022', 'Year 2021', 'Year 2020', 'Year 2019'
  ];

  useEffect(() => {
    fetchDropdownMaster();
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchDropdownMaster();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleBrandsSync = () => fetchDropdownMaster();
    const handleAttrsSync = () => fetchDropdownMaster();
    const handleCatalogSync = () => fetchDropdownMaster();
    window.addEventListener('autovault:brands-updated', handleBrandsSync);
    window.addEventListener('autovault:fleet-attributes-updated', handleAttrsSync);
    window.addEventListener('autovault:car-catalog-updated', handleCatalogSync);

    if (socket) {
      socket.on('brands-updated', (updatedBrands) => {
        if (Array.isArray(updatedBrands)) setBrandsList(updatedBrands);
      });
      socket.on('fleet-attributes-updated', (updatedAttrs) => {
        if (updatedAttrs) setFleetAttributes(updatedAttrs);
      });
      socket.on('car-catalog-updated', (updatedCatalog) => {
        if (updatedCatalog && typeof updatedCatalog === 'object') setCarCatalog(updatedCatalog);
      });
    }

    return () => {
      window.removeEventListener('autovault:brands-updated', handleBrandsSync);
      window.removeEventListener('autovault:fleet-attributes-updated', handleAttrsSync);
      window.removeEventListener('autovault:car-catalog-updated', handleCatalogSync);
      if (socket) {
        socket.off('brands-updated');
        socket.off('fleet-attributes-updated');
        socket.off('car-catalog-updated');
      }
    };
  }, [socket]);

  const fetchDropdownMaster = async () => {
    try {
      const [resBrands, resAttrs, resCatalog] = await Promise.all([
        fetch(`${API_BASE_URL}/api/brands`),
        fetch(`${API_BASE_URL}/api/fleet-attributes`),
        fetch(`${API_BASE_URL}/api/car-catalog`).catch(() => null)
      ]);
      const dataBrands = await resBrands.json();
      if (dataBrands.success && dataBrands.data) setBrandsList(dataBrands.data);
      const dataAttrs = await resAttrs.json();
      if (dataAttrs.success && dataAttrs.data) setFleetAttributes(dataAttrs.data);
      if (resCatalog && resCatalog.ok && (resCatalog.headers.get('content-type') || '').includes('application/json')) {
        const dataCatalog = await resCatalog.json();
        if (dataCatalog.success && dataCatalog.data && Object.keys(dataCatalog.data).length > 0) {
          setCarCatalog(dataCatalog.data);
          return;
        }
      }
      setCarCatalog(getInitialMergedCatalog());
    } catch (err) {
      console.error('Failed to load dropdown attributes:', err);
    }
  };

  const EMPTY_FORM_DATA = {
    // Step 1: Identification & Registration Columns
    title: '',
    make: '',
    model: '',
    year: '',
    bodyType: 'Coupe',
    variant: '',
    price: '',
    currency: 'INR',
    mileage: '',
    mileageUnit: 'km',
    showroomId: showrooms[0]?.id || '',
    showroomName: showrooms[0]?.name || '',
    location: showrooms[0]?.name || '',
    status: 'Available',
    featured: false,
    enableVideoCalling: true,
    condition: 'Certified Pre-Owned (Mint)',
    vin: '',
    
    // 4 REGISTRATION COLUMNS:
    numberOfOwners: '',
    manufacturedMonthYear: '',
    registrationState: '',
    registrationMonthYear: '',

    // DYNAMIC HIGHLIGHT PILLS
    highlightPills: [
      { label: 'POWER', value: '' },
      { label: '0-100', value: '' },
      { label: 'SCORE', value: '99/100' }
    ],

    // Step 2: Performance Specs & Powertrain
    engine: '',
    transmission: '',
    drivetrain: '',
    horsepower: '',
    torque: '',
    acceleration: '',
    topSpeed: '',
    fuelType: 'Petrol',
    exteriorColor: '',
    interiorColor: '',
    exhaustAudioNote: '',

    // Step 3: 150-Point Inspection
    warranty: '',
    inspectionScore: 99,
    inspectionSummary: '',
    inspectionDetails: {
      engineAndTransmission: '100/100',
      brakesAndSuspension: '99/100',
      interiorElectronics: '100/100',
      bodyAndChassis: '99/100',
      tires: '95/100'
    },

    // Step 4: Media & Features
    images: [],
    videoUrl: '',
    features: []
  };

  // Form State starts EMPTY when uploading new car
  const [formData, setFormData] = useState(EMPTY_FORM_DATA);

  const matchedCatalogBrandKey = formData?.make
    ? Object.keys(carCatalog || {}).find(k => k.toLowerCase() === formData.make.trim().toLowerCase())
    : null;
  const catalogModelsMap = matchedCatalogBrandKey ? (carCatalog[matchedCatalogBrandKey] || {}) : {};
  const catalogModelsList = Object.keys(catalogModelsMap);

  const suggestedModels = formData?.make
    ? (MODEL_SUGGESTIONS[formData.make] || [])
    : [];

  const currentModelList = formData?.make
    ? Array.from(new Set([...catalogModelsList, ...suggestedModels]))
    : [];

  const matchedCatalogModelKey = formData?.model
    ? Object.keys(catalogModelsMap).find(k => k.toLowerCase() === formData.model.trim().toLowerCase())
    : null;
  const currentVariantList = matchedCatalogModelKey
    ? (catalogModelsMap[matchedCatalogModelKey] || [])
    : [];

  const [newImageUrl, setNewImageUrl] = useState('');
  const [newFeatureText, setNewFeatureText] = useState('');

  // If carToEdit is provided, pre-fill EVERYTHING for editing; otherwise RESET to empty boxes!
  useEffect(() => {
    if (isOpen) {
      if (carToEdit) {
        setFormData({
          title: carToEdit.title || '',
          make: carToEdit.make || '',
          model: carToEdit.model || '',
          year: carToEdit.year || '',
          bodyType: carToEdit.bodyType || 'Coupe',
          variant: carToEdit.variant || '',
          price: carToEdit.price || '',
          currency: 'INR',
          mileage: carToEdit.mileage || '',
          mileageUnit: carToEdit.mileageUnit || 'km',
          showroomId: carToEdit.showroomId || (showrooms[0]?.id || ''),
          showroomName: carToEdit.showroomName || (showrooms[0]?.name || ''),
          location: carToEdit.location || '',
          status: carToEdit.status || 'Available',
          featured: Boolean(carToEdit.featured),
          enableVideoCalling: carToEdit.enableVideoCalling !== undefined ? Boolean(carToEdit.enableVideoCalling) : true,
          condition: carToEdit.condition || 'Certified Pre-Owned (Mint)',
          vin: carToEdit.vin || '',
          
          numberOfOwners: carToEdit.numberOfOwners || (carToEdit.previousOwners ? `${carToEdit.previousOwners} Owner(s)` : ''),
          manufacturedMonthYear: carToEdit.manufacturedMonthYear || '',
          registrationState: carToEdit.registrationState || '',
          registrationMonthYear: carToEdit.registrationMonthYear || '',

          highlightPills: carToEdit.highlightPills && carToEdit.highlightPills.length > 0
            ? carToEdit.highlightPills
            : [
                { label: 'POWER', value: carToEdit.horsepower ? `${carToEdit.horsepower} HP` : '' },
                { label: '0-100', value: carToEdit.acceleration || '' },
                { label: 'SCORE', value: `${carToEdit.inspectionScore || 98}/100` }
              ],

          engine: carToEdit.engine || '',
          transmission: carToEdit.transmission || '',
          drivetrain: carToEdit.drivetrain || '',
          horsepower: carToEdit.horsepower || '',
          torque: carToEdit.torque || '',
          acceleration: carToEdit.acceleration || '',
          topSpeed: carToEdit.topSpeed || '',
          fuelType: carToEdit.fuelType || 'Petrol',
          exteriorColor: carToEdit.exteriorColor || '',
          interiorColor: carToEdit.interiorColor || '',
          exhaustAudioNote: carToEdit.exhaustAudioNote || '',

          warranty: carToEdit.warranty || '',
          inspectionScore: carToEdit.inspectionScore || 98,
          inspectionSummary: carToEdit.inspectionSummary || '',
          inspectionDetails: carToEdit.inspectionDetails || {
            engineAndTransmission: '100/100',
            brakesAndSuspension: '98/100',
            interiorElectronics: '100/100',
            bodyAndChassis: '98/100',
            tires: '85% tread depth'
          },

          images: carToEdit.images || [],
          videoUrl: carToEdit.videoUrl || '',
          features: carToEdit.features || []
        });
      } else {
        // Brand new vehicle upload: completely EMPTY boxes as requested by user!
        setFormData({
          ...EMPTY_FORM_DATA,
          showroomId: showrooms[0]?.id || '',
          showroomName: showrooms[0]?.name || '',
          location: showrooms[0]?.name || ''
        });
      }
      setActiveStep(1);
      setCustomMode({
        make: false,
        model: false,
        variant: false,
        bodyType: false,
        year: false,
        numberOfOwners: false,
        manufacturedMonthYear: false,
        registrationState: false,
        registrationMonthYear: false,
        transmission: false,
        drivetrain: false,
        fuelType: false
      });
    }
  }, [isOpen, carToEdit, showrooms]);

  // Close active camera studio when modal closes
  useEffect(() => {
    if (!isOpen) {
      setIsVideoStudioOpen(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleInspectionChange = (subfield, value) => {
    setFormData(prev => ({
      ...prev,
      inspectionDetails: {
        ...prev.inspectionDetails,
        [subfield]: value
      }
    }));
  };

  // Upload Video from Phone/Device File Picker
  const handleVideoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const tempUrl = URL.createObjectURL(file);
    setFormData(prev => ({ ...prev, videoUrl: tempUrl }));
    setIsUploadingVideo(true);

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
        if (data.success && data.url) {
          setFormData(prev => ({ ...prev, videoUrl: data.url }));
          URL.revokeObjectURL(tempUrl);
        }
      } catch {
        // Keep local preview fallback if upload fails
      } finally {
        setIsUploadingVideo(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Upload Photos from Phone/Device
  const handlePhotoFilesChange = (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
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
            setFormData(prev => ({ ...prev, images: [...prev.images, data.url] }));
          } else {
            setFormData(prev => ({ ...prev, images: [...prev.images, reader.result] }));
          }
        } catch {
          setFormData(prev => ({ ...prev, images: [...prev.images, reader.result] }));
        }
      };
      reader.readAsDataURL(file);
    });
  };

  // Handle video captured from Showroom Camera Studio (uploads to server)
  const handleStudioVideoCaptured = (blob, finalMime) => {
    setRecordedVideoBlob(blob);
    const tempBlobUrl = URL.createObjectURL(blob);
    setFormData(prev => ({ ...prev, videoUrl: tempBlobUrl }));
    setIsUploadingVideo(true);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const ext = (finalMime || '').includes('webm') ? 'webm' : 'mp4';
        const res = await fetch(`${API_BASE_URL}/api/upload`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: `walkaround-${Date.now()}.${ext}`,
            fileData: reader.result,
            fileType: finalMime || 'video/webm'
          })
        });
        const data = await res.json();
        if (data.success && data.url) {
          setFormData(prev => ({ ...prev, videoUrl: data.url }));
          URL.revokeObjectURL(tempBlobUrl);
        }
      } catch (err) {
        console.warn('Recorded video upload failed, keeping local preview:', err);
      } finally {
        setIsUploadingVideo(false);
      }
    };
    reader.readAsDataURL(blob);
  };

  const addImage = () => {
    if (newImageUrl.trim()) {
      setFormData(prev => ({ ...prev, images: [...prev.images, newImageUrl.trim()] }));
      setNewImageUrl('');
    }
  };

  const removeImage = (index) => {
    setFormData(prev => ({ ...prev, images: prev.images.filter((_, idx) => idx !== index) }));
  };

  const moveImage = (fromIdx, toIdx) => {
    setFormData(prev => {
      if (toIdx < 0 || toIdx >= prev.images.length || fromIdx === toIdx) return prev;
      const updated = [...prev.images];
      const [moved] = updated.splice(fromIdx, 1);
      updated.splice(toIdx, 0, moved);
      return { ...prev, images: updated };
    });
  };

  const addFeature = () => {
    if (newFeatureText.trim()) {
      setFormData(prev => ({ ...prev, features: [...prev.features, newFeatureText.trim()] }));
      setNewFeatureText('');
    }
  };

  const removeFeature = (index) => {
    setFormData(prev => ({ ...prev, features: prev.features.filter((_, idx) => idx !== index) }));
  };

  const addHighlightPill = () => {
    setFormData(prev => ({
      ...prev,
      highlightPills: [...(prev.highlightPills || []), { label: 'TOP SPEED', value: '330 km/h' }]
    }));
  };

  const updateHighlightPill = (index, key, val) => {
    setFormData(prev => {
      const updated = [...(prev.highlightPills || [])];
      updated[index] = { ...updated[index], [key]: val };
      return { ...prev, highlightPills: updated };
    });
  };

  const removeHighlightPill = (index) => {
    setFormData(prev => ({
      ...prev,
      highlightPills: (prev.highlightPills || []).filter((_, idx) => idx !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const enteredMake = (formData.make || '').trim();
      const enteredModel = (formData.model || '').trim();
      const enteredVariant = (formData.variant || '').trim();
      if (enteredMake && !brandsList.some(b => b.name.toLowerCase() === enteredMake.toLowerCase())) {
        try {
          const brandRes = await fetch(`${API_BASE_URL}/api/brands`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: enteredMake, logoUrl: '' })
          });
          const brandData = await brandRes.json();
          if (brandData.success) {
            fetchDropdownMaster();
            window.dispatchEvent(new CustomEvent('autovault:brands-updated'));
          }
        } catch (err) {
          console.warn('Could not auto-save custom brand to master list:', err);
        }
      }
      if (enteredMake && enteredModel) {
        const hasCatalogModel = currentModelList.some(m => m.toLowerCase() === enteredModel.toLowerCase());
        const hasCatalogVariant = !enteredVariant || currentVariantList.some(v => v.toLowerCase() === enteredVariant.toLowerCase());
        if (!hasCatalogModel || !hasCatalogVariant) {
          try {
            const raw = localStorage.getItem('autovault_local_car_catalog');
            const lc = raw ? JSON.parse(raw) : {};
            if (!lc[enteredMake]) lc[enteredMake] = {};
            if (!Array.isArray(lc[enteredMake][enteredModel])) lc[enteredMake][enteredModel] = [];
            if (enteredVariant && !lc[enteredMake][enteredModel].includes(enteredVariant)) {
              lc[enteredMake][enteredModel].push(enteredVariant);
            }
            localStorage.setItem('autovault_local_car_catalog', JSON.stringify(lc));
          } catch {}
          try {
            const catRes = await fetch(`${API_BASE_URL}/api/car-catalog/import`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ rows: [{ brand: enteredMake, model: enteredModel, variant: enteredVariant }] })
            });
            if (catRes.ok) {
              fetchDropdownMaster();
              window.dispatchEvent(new CustomEvent('autovault:car-catalog-updated'));
            }
          } catch {}
        }
      }

      const url = carToEdit ? `${API_BASE_URL}/api/cars/${carToEdit.id}` : `${API_BASE_URL}/api/cars`;
      const method = carToEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        if (carToEdit && onCarUpdated) {
          onCarUpdated(data.data);
        } else if (onCarCreated) {
          onCarCreated(data.data);
        }
        onClose();
      } else {
        alert(data.message || 'Error saving car details');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to connect to backend server');
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { num: 1, title: 'Identification & Reg.', shortTitle: 'Info', icon: Car },
    { num: 2, title: 'Performance Specs', shortTitle: 'Specs', icon: Gauge },
    { num: 3, title: '150-Point Inspection', shortTitle: 'Inspect', icon: ShieldCheck },
    { num: 4, title: 'Media & Walkaround', shortTitle: 'Media', icon: Video },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden">
      <div className="relative w-full h-full bg-white flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-4 sm:px-8 py-4 sm:py-5 border-b border-slate-100 flex items-start sm:items-center justify-between gap-3 bg-gradient-to-r from-amber-50/70 to-white shrink-0">
          <div className="flex items-start sm:items-center space-x-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center shadow-xs shrink-0 mt-0.5 sm:mt-0">
              <Sparkles className="w-5 h-5 text-amber-700" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 font-cinzel leading-snug">
                {carToEdit ? `Edit: ${getCarTitle(formData)}` : 'Upload Premium Vehicle'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed mt-0.5">
                {carToEdit ? 'Update all vehicle specs, owners, registration, inspection & media' : 'Add comprehensive showcase details for customer app display'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50/80 shrink-0">
          {steps.map((s) => {
            const Icon = s.icon;
            const isCompleted = activeStep > s.num;
            const isCurrent = activeStep === s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setActiveStep(s.num)}
                className={`py-3 px-1.5 sm:px-3 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 text-xs sm:text-sm font-bold transition-all border-b-2 cursor-pointer ${
                  isCurrent
                    ? 'border-amber-500 text-amber-800 bg-white shadow-xs'
                    : isCompleted
                    ? 'border-emerald-500 text-emerald-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="sm:hidden text-[11px] leading-tight">{s.shortTitle}</span>
                <span className="hidden sm:inline">{s.title}</span>
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 lg:p-8 space-y-6 flex-1 min-h-0 overflow-y-auto">
          {/* STEP 1: Identification & The 4 New Requested Registration Columns */}
          {activeStep === 1 && (
            <div className="space-y-6">
              {/* Top Row: Cascading Make -> Model -> Trim / Variant (with manual entry fallback) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Make / Brand Dropdown */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Make *
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const nextCustom = !customMode.make;
                        setCustomMode(prev => ({ ...prev, make: nextCustom, model: false, variant: false }));
                        if (nextCustom) {
                          setFormData(prev => ({ ...prev, make: '', model: '', variant: '' }));
                        }
                      }}
                      className="text-[10px] font-bold text-amber-600 hover:text-amber-700 cursor-pointer"
                    >
                      {customMode.make ? 'Select' : '+ New'}
                    </button>
                  </div>
                  {!customMode.make ? (
                    <select
                      required
                      value={formData.make}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__add_new__') {
                          setCustomMode(prev => ({ ...prev, make: true, model: false, variant: false }));
                          setFormData(prev => ({ ...prev, make: '', model: '', variant: '' }));
                        } else {
                          setCustomMode(prev => ({ ...prev, model: false, variant: false }));
                          setFormData(prev => ({ ...prev, make: val, model: '', variant: '' }));
                        }
                      }}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold cursor-pointer"
                    >
                      <option value="">-- Select Make --</option>
                      {brandsList.map((b) => (
                        <option key={b.id || b.name} value={b.name}>
                          {b.name}
                        </option>
                      ))}
                      {formData.make && !brandsList.some(b => b.name.toLowerCase() === formData.make.toLowerCase()) && (
                        <option value={formData.make}>{formData.make}</option>
                      )}
                      <option value="__add_new__">+ Add Custom Brand...</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={formData.make}
                      onChange={(e) => handleChange('make', e.target.value)}
                      placeholder="e.g. Bugatti"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
                    />
                  )}
                  {formData.make && (
                    <div className="mt-1 flex items-center space-x-1.5 text-[11px] text-slate-500">
                      {(() => {
                        const b = brandsList.find(x => x.name.toLowerCase() === formData.make.toLowerCase());
                        return b?.logoUrl ? (
                          <img src={b.logoUrl} alt={formData.make} className="w-4 h-4 object-contain inline-block" />
                        ) : null;
                      })()}
                      <span className="font-semibold text-slate-700">{formData.make}</span>
                    </div>
                  )}
                </div>

                {/* 2. Model Dropdown (filtered by selected Make, with manual entry fallback) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Model *
                    </label>
                    {(currentModelList.length > 0 || customMode.model) && (
                      <button
                        type="button"
                        onClick={() => toggleCustom('model')}
                        className="text-[10px] font-bold text-amber-600 hover:text-amber-700 cursor-pointer"
                      >
                        {customMode.model ? 'Select' : '+ New'}
                      </button>
                    )}
                  </div>
                  {!customMode.model && (currentModelList.length > 0 || !formData.make.trim()) ? (
                    <select
                      required
                      value={formData.model}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__add_new__') {
                          setCustomMode(prev => ({ ...prev, model: true, variant: false }));
                          setFormData(prev => ({ ...prev, model: '', variant: '' }));
                        } else {
                          setCustomMode(prev => ({ ...prev, variant: false }));
                          setFormData(prev => ({ ...prev, model: val, variant: '' }));
                        }
                      }}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold cursor-pointer"
                    >
                      <option value="">
                        {formData.make.trim() ? '-- Select Model --' : '-- Select Make First --'}
                      </option>
                      {currentModelList.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                      {formData.model && !currentModelList.includes(formData.model) && (
                        <option value={formData.model}>{formData.model}</option>
                      )}
                      <option value="__add_new__">+ Add Custom Model...</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={formData.model}
                      onChange={(e) => handleChange('model', e.target.value)}
                      placeholder="e.g. 911 GT3 RS"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
                    />
                  )}
                </div>

                {/* 3. Trim / Variant Dropdown (filtered by selected Model, with manual entry fallback) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Trim / Variant
                    </label>
                    {(currentVariantList.length > 0 || customMode.variant) && (
                      <button
                        type="button"
                        onClick={() => toggleCustom('variant')}
                        className="text-[10px] font-bold text-amber-600 hover:text-amber-700 cursor-pointer"
                      >
                        {customMode.variant ? 'Select' : '+ New'}
                      </button>
                    )}
                  </div>
                  {!customMode.variant && (currentVariantList.length > 0 || (!formData.model.trim() && !customMode.model && !customMode.make)) ? (
                    <select
                      value={formData.variant || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__add_new__') {
                          toggleCustom('variant');
                          handleChange('variant', '');
                        } else {
                          handleChange('variant', val);
                        }
                      }}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold cursor-pointer"
                    >
                      <option value="">
                        {formData.model.trim() ? '-- Select Trim / Variant --' : '-- Select Model First --'}
                      </option>
                      {currentVariantList.map((v) => (
                        <option key={v} value={v}>{v}</option>
                      ))}
                      {formData.variant && !currentVariantList.includes(formData.variant) && (
                        <option value={formData.variant}>{formData.variant}</option>
                      )}
                      <option value="__add_new__">+ Add Custom Trim / Variant...</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={formData.variant || ''}
                      onChange={(e) => handleChange('variant', e.target.value)}
                      placeholder="e.g. Heritage Design Edition"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
                    />
                  )}
                </div>
              </div>

              {/* Optional Listing Title (overrides default Year Make Model when provided) */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Listing Title <span className="text-slate-400 font-medium normal-case">(Optional)</span>
                  </label>
                  <span className="text-[11px] font-medium text-slate-500">
                    {formData.title?.trim()
                      ? 'Custom title will be displayed instead of default Year Make Model'
                      : `Default: ${[formData.year, formData.make, formData.model].filter(Boolean).join(' ') || 'Year Make Model'}`}
                  </span>
                </div>
                <input
                  type="text"
                  value={formData.title || ''}
                  onChange={(e) => handleChange('title', e.target.value)}
                  placeholder="Optional custom title (leave empty to use Year Make Model)"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-semibold"
                />
              </div>

              {/* Second Row: Body Style, Model Year, Price, Mileage */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {/* Body Style Dropdown with + New button */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Body Style *
                    </label>
                    <button
                      type="button"
                      onClick={() => toggleCustom('bodyType')}
                      className="text-[10px] font-bold text-amber-600 hover:text-amber-700 cursor-pointer"
                    >
                      {customMode.bodyType ? 'Select' : '+ New'}
                    </button>
                  </div>
                  {!customMode.bodyType ? (
                    <select
                      required
                      value={formData.bodyType || 'Coupe'}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__add_new__') {
                          toggleCustom('bodyType');
                          handleChange('bodyType', '');
                        } else {
                          handleChange('bodyType', val);
                        }
                      }}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold cursor-pointer"
                    >
                      {fleetAttributes.bodyTypes.map((bt) => (
                        <option key={bt.id || bt.name} value={bt.name}>
                          {bt.name}
                        </option>
                      ))}
                      <option value="__add_new__">+ Add Custom Body Style...</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={formData.bodyType || ''}
                      onChange={(e) => handleChange('bodyType', e.target.value)}
                      placeholder="e.g. Targa, Speedster"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
                    />
                  )}
                </div>

                {/* Model Year Dropdown with + New button */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Model Year *
                    </label>
                    <button
                      type="button"
                      onClick={() => toggleCustom('year')}
                      className="text-[10px] font-bold text-amber-600 hover:text-amber-700 cursor-pointer"
                    >
                      {customMode.year ? 'Select' : '+ New'}
                    </button>
                  </div>
                  {!customMode.year ? (
                    <select
                      required
                      value={formData.year || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__add_new__') {
                          toggleCustom('year');
                          handleChange('year', '');
                        } else {
                          handleChange('year', val === '' ? '' : Number(val));
                        }
                      }}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold cursor-pointer"
                    >
                      <option value="">-- Select Year --</option>
                      {YEAR_OPTIONS.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                      <option value="__add_new__">+ Custom Year...</option>
                    </select>
                  ) : (
                    <input
                      type="number"
                      required
                      value={formData.year || ''}
                      onChange={(e) => handleChange('year', e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="e.g. 2024"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
                    />
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Price (INR ₹) *
                    </label>
                    <span className="text-xs font-black text-amber-700 font-mono">
                      {formData.price ? formatINR(formData.price) : '₹0'}
                    </span>
                  </div>
                  <input
                    type="number"
                    required
                    value={formData.price || ''}
                    onChange={(e) => handleChange('price', e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="e.g. 25000000"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-amber-700 font-extrabold focus:outline-none focus:bg-white focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Mileage (KM)
                  </label>
                  <input
                    type="number"
                    value={formData.mileage || ''}
                    onChange={(e) => handleChange('mileage', e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="e.g. 4200"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
                  />
                </div>
              </div>

              {/* 4 NEW REQUESTED COLUMNS SECTION */}
              <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200/90 space-y-4">
                <div className="flex items-center space-x-2">
                  <UserCheck className="w-4 h-4 text-amber-700" />
                  <h4 className="text-xs font-extrabold text-amber-900 uppercase tracking-wider font-cinzel">
                    Ownership, Manufacturing & Registration Details
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                  {/* Column 1: No of Owners (DROPDOWN + + New) */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5 gap-1">
                      <label className="block text-[10px] sm:text-[11px] font-bold text-slate-700 uppercase tracking-tight whitespace-nowrap">
                        No of Owners *
                      </label>
                      <button
                        type="button"
                        onClick={() => toggleCustom('numberOfOwners')}
                        className="text-[10px] font-bold text-amber-600 hover:text-amber-700 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {customMode.numberOfOwners ? 'Select' : '+ New'}
                      </button>
                    </div>
                    {!customMode.numberOfOwners ? (
                      <select
                        required
                        value={formData.numberOfOwners || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '__add_new__') {
                            toggleCustom('numberOfOwners');
                            handleChange('numberOfOwners', '');
                          } else {
                            handleChange('numberOfOwners', val);
                          }
                        }}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500 shadow-2xs cursor-pointer"
                      >
                        <option value="">-- Select Ownership --</option>
                        {fleetAttributes.ownersList.map((o) => (
                          <option key={o} value={o}>{o}</option>
                        ))}
                        <option value="__add_new__">+ Custom Ownership...</option>
                      </select>
                    ) : (
                      <input
                        type="text"
                        required
                        value={formData.numberOfOwners || ''}
                        onChange={(e) => handleChange('numberOfOwners', e.target.value)}
                        placeholder="e.g. 1st Owner / Corporate"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500 shadow-2xs"
                      />
                    )}
                  </div>

                  {/* Column 2: Manufactured Month / Year (DROPDOWN + + New) */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5 gap-1">
                      <label className="block text-[10px] sm:text-[11px] font-bold text-slate-700 uppercase tracking-tight whitespace-nowrap">
                        Manufactured Mo / Yr *
                      </label>
                      <button
                        type="button"
                        onClick={() => toggleCustom('manufacturedMonthYear')}
                        className="text-[10px] font-bold text-amber-600 hover:text-amber-700 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {customMode.manufacturedMonthYear ? 'Select' : '+ New'}
                      </button>
                    </div>
                    {!customMode.manufacturedMonthYear ? (
                      <select
                        required
                        value={formData.manufacturedMonthYear || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '__add_new__') {
                            toggleCustom('manufacturedMonthYear');
                            handleChange('manufacturedMonthYear', '');
                          } else {
                            handleChange('manufacturedMonthYear', val);
                          }
                        }}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500 shadow-2xs cursor-pointer"
                      >
                        <option value="">-- Select Mo / Yr --</option>
                        {MONTH_YEAR_OPTIONS.map((my) => (
                          <option key={my} value={my}>{my}</option>
                        ))}
                        <option value="__add_new__">+ Custom Date...</option>
                      </select>
                    ) : (
                      <input
                        type="text"
                        required
                        value={formData.manufacturedMonthYear || ''}
                        onChange={(e) => handleChange('manufacturedMonthYear', e.target.value)}
                        placeholder="e.g. March 2024"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500 shadow-2xs"
                      />
                    )}
                  </div>

                  {/* Column 3: Registration State (DROPDOWN + + New) */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5 gap-1">
                      <label className="block text-[10px] sm:text-[11px] font-bold text-slate-700 uppercase tracking-tight whitespace-nowrap">
                        Registration State *
                      </label>
                      <button
                        type="button"
                        onClick={() => toggleCustom('registrationState')}
                        className="text-[10px] font-bold text-amber-600 hover:text-amber-700 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {customMode.registrationState ? 'Select' : '+ New'}
                      </button>
                    </div>
                    {!customMode.registrationState ? (
                      <select
                        required
                        value={formData.registrationState || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '__add_new__') {
                            toggleCustom('registrationState');
                            handleChange('registrationState', '');
                          } else {
                            handleChange('registrationState', val);
                          }
                        }}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500 shadow-2xs cursor-pointer"
                      >
                        <option value="">-- Select State --</option>
                        {fleetAttributes.registrationStates.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                        <option value="__add_new__">+ Custom State / RTO...</option>
                      </select>
                    ) : (
                      <input
                        type="text"
                        required
                        value={formData.registrationState || ''}
                        onChange={(e) => handleChange('registrationState', e.target.value)}
                        placeholder="e.g. Maharashtra (MH-02)"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500 shadow-2xs"
                      />
                    )}
                  </div>

                  {/* Column 4: Registration Month / Year (DROPDOWN + + New) */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5 gap-1">
                      <label className="block text-[10px] sm:text-[11px] font-bold text-slate-700 uppercase tracking-tight whitespace-nowrap">
                        Registration Mo / Yr *
                      </label>
                      <button
                        type="button"
                        onClick={() => toggleCustom('registrationMonthYear')}
                        className="text-[10px] font-bold text-amber-600 hover:text-amber-700 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {customMode.registrationMonthYear ? 'Select' : '+ New'}
                      </button>
                    </div>
                    {!customMode.registrationMonthYear ? (
                      <select
                        required
                        value={formData.registrationMonthYear || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '__add_new__') {
                            toggleCustom('registrationMonthYear');
                            handleChange('registrationMonthYear', '');
                          } else {
                            handleChange('registrationMonthYear', val);
                          }
                        }}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500 shadow-2xs cursor-pointer"
                      >
                        <option value="">-- Select Mo / Yr --</option>
                        {MONTH_YEAR_OPTIONS.map((my) => (
                          <option key={my} value={my}>{my}</option>
                        ))}
                        <option value="__add_new__">+ Custom Date...</option>
                      </select>
                    ) : (
                      <input
                        type="text"
                        required
                        value={formData.registrationMonthYear || ''}
                        onChange={(e) => handleChange('registrationMonthYear', e.target.value)}
                        placeholder="e.g. May 2024"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500 shadow-2xs"
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    VIN Number
                  </label>
                  <input
                    type="text"
                    value={formData.vin}
                    onChange={(e) => handleChange('vin', e.target.value)}
                    placeholder="17-character VIN"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 font-mono uppercase focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Inventory Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => handleChange('status', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold"
                  >
                    <option value="Available">Available for Delivery</option>
                    <option value="Reserved">Under Deposit / Reserved</option>
                    <option value="Sold">Sold & Delivered</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Showroom Location *
                  </label>
                  <select
                    value={formData.showroomId || ''}
                    onChange={(e) => {
                      const shId = e.target.value;
                      const sh = showrooms.find(s => s.id === shId);
                      setFormData(prev => ({
                        ...prev,
                        showroomId: shId,
                        showroomName: sh ? sh.name : prev.showroomName,
                        location: sh ? `${sh.name}, ${sh.city}` : prev.location
                      }));
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold"
                  >
                    {showrooms.length > 0 ? (
                      showrooms.map(sh => (
                        <option key={sh.id} value={sh.id}>
                          {sh.city}: {sh.name}
                        </option>
                      ))
                    ) : (
                      <option value="">No Showroom Hubs Available</option>
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="flex items-center space-x-3 p-4 rounded-xl bg-amber-50/80 border border-amber-200">
                  <input
                    type="checkbox"
                    id="featuredCar"
                    checked={formData.featured}
                    onChange={(e) => handleChange('featured', e.target.checked)}
                    className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 border-slate-300"
                  />
                  <label htmlFor="featuredCar" className="text-xs font-bold text-slate-900 cursor-pointer">
                    ⭐ Spotlight Drop (Featured on Hero Banner)
                  </label>
                </div>

                <div className="flex items-center space-x-3 p-4 rounded-xl bg-purple-50/80 border border-purple-200">
                  <input
                    type="checkbox"
                    id="enableVideoCalling"
                    checked={formData.enableVideoCalling}
                    onChange={(e) => handleChange('enableVideoCalling', e.target.checked)}
                    className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 border-slate-300"
                  />
                  <label htmlFor="enableVideoCalling" className="text-xs font-bold text-purple-950 cursor-pointer">
                    📹 Enable 1-on-1 Video Calling for this Car
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Performance Specs & Powertrain */}
          {activeStep === 2 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Engine
                  </label>
                  <input
                    type="text"
                    value={formData.engine}
                    onChange={(e) => handleChange('engine', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Horsepower (HP)
                  </label>
                  <input
                    type="number"
                    value={formData.horsepower}
                    onChange={(e) => handleChange('horsepower', Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    0-100 km/h Acceleration
                  </label>
                  <input
                    type="text"
                    value={formData.acceleration}
                    onChange={(e) => handleChange('acceleration', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Top Speed
                  </label>
                  <input
                    type="text"
                    value={formData.topSpeed}
                    onChange={(e) => handleChange('topSpeed', e.target.value)}
                    placeholder="e.g. 318 km/h"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Transmission *
                    </label>
                    <button
                      type="button"
                      onClick={() => toggleCustom('transmission')}
                      className="text-[10px] font-bold text-amber-600 hover:text-amber-700 cursor-pointer"
                    >
                      {customMode.transmission ? 'Select' : '+ New'}
                    </button>
                  </div>
                  {!customMode.transmission ? (
                    <select
                      value={formData.transmission}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__add_new__') {
                          toggleCustom('transmission');
                          handleChange('transmission', '');
                        } else {
                          handleChange('transmission', val);
                        }
                      }}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold cursor-pointer"
                    >
                      <option value="">-- Select Transmission --</option>
                      {fleetAttributes.transmissions.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                      <option value="__add_new__">+ Custom Transmission...</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={formData.transmission}
                      onChange={(e) => handleChange('transmission', e.target.value)}
                      placeholder="e.g. 7-Speed PDK Dual-Clutch"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
                    />
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Drivetrain *
                    </label>
                    <button
                      type="button"
                      onClick={() => toggleCustom('drivetrain')}
                      className="text-[10px] font-bold text-amber-600 hover:text-amber-700 cursor-pointer"
                    >
                      {customMode.drivetrain ? 'Select' : '+ New'}
                    </button>
                  </div>
                  {!customMode.drivetrain ? (
                    <select
                      value={formData.drivetrain}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__add_new__') {
                          toggleCustom('drivetrain');
                          handleChange('drivetrain', '');
                        } else {
                          handleChange('drivetrain', val);
                        }
                      }}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold cursor-pointer"
                    >
                      <option value="">-- Select Drivetrain --</option>
                      {fleetAttributes.drivetrains.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                      <option value="__add_new__">+ Custom Drivetrain...</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={formData.drivetrain}
                      onChange={(e) => handleChange('drivetrain', e.target.value)}
                      placeholder="e.g. Rear-Wheel Drive (RWD)"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
                    />
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Fuel Type *
                    </label>
                    <button
                      type="button"
                      onClick={() => toggleCustom('fuelType')}
                      className="text-[10px] font-bold text-amber-600 hover:text-amber-700 cursor-pointer"
                    >
                      {customMode.fuelType ? 'Select' : '+ New'}
                    </button>
                  </div>
                  {!customMode.fuelType ? (
                    <select
                      value={formData.fuelType || 'Petrol'}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__add_new__') {
                          toggleCustom('fuelType');
                          handleChange('fuelType', '');
                        } else {
                          handleChange('fuelType', val);
                        }
                      }}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold cursor-pointer"
                    >
                      {fleetAttributes.fuelTypes.map((f) => (
                        <option key={f.id || f.name} value={f.name}>{f.name}</option>
                      ))}
                      <option value="__add_new__">+ Custom Fuel Type...</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={formData.fuelType}
                      onChange={(e) => handleChange('fuelType', e.target.value)}
                      placeholder="e.g. Mild Hybrid / Petrol"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Exterior Paint Color
                  </label>
                  <input
                    type="text"
                    value={formData.exteriorColor}
                    onChange={(e) => handleChange('exteriorColor', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Interior Trim & Upholstery
                  </label>
                  <input
                    type="text"
                    value={formData.interiorColor}
                    onChange={(e) => handleChange('interiorColor', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center space-x-1">
                  <Flame className="w-4 h-4 text-amber-500" />
                  <span>Exhaust Sound Note & Acoustic Profile</span>
                </label>
                <input
                  type="text"
                  value={formData.exhaustAudioNote}
                  onChange={(e) => handleChange('exhaustAudioNote', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
                />
              </div>

              {/* DYNAMIC HIGHLIGHT PILLS (Not fixed, customizable for each car!) */}
              <div className="p-5 rounded-2xl bg-amber-50/80 border border-amber-300 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-extrabold text-amber-900 uppercase tracking-wider font-cinzel">
                      Customizable Showcase Telemetry Pills (Customer App Badges)
                    </h4>
                    <p className="text-[11px] text-slate-600 font-medium">
                      Configure the 3 key highlight metrics shown on this vehicle's mobile card (e.g. POWER, 0-100, SCORE, RANGE, TOP SPEED, TORQUE, V12, WEIGHT)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addHighlightPill}
                    className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1 shadow-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Metric Pill</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {formData.highlightPills?.map((pill, idx) => (
                    <div key={idx} className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs space-y-2 relative">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-amber-700 uppercase">Pill #{idx + 1}</span>
                        {formData.highlightPills.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeHighlightPill(idx)}
                            className="text-slate-400 hover:text-red-600 p-0.5 cursor-pointer"
                            title="Remove Pill"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Label (e.g. POWER, RANGE)</label>
                        <input
                          type="text"
                          value={pill.label}
                          onChange={(e) => updateHighlightPill(idx, 'label', e.target.value)}
                          placeholder="e.g. POWER, 0-100"
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-700 focus:outline-none focus:bg-white focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Value (e.g. 502 HP, 3.2s)</label>
                        <input
                          type="text"
                          value={pill.value}
                          onChange={(e) => updateHighlightPill(idx, 'value', e.target.value)}
                          placeholder="e.g. 640 HP, 99/100"
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-black text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: 150-Point Inspection */}
          {activeStep === 3 && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    <span>AutoVault 150-Point Pre-Purchase Certification</span>
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 font-medium">
                    Every luxury vehicle undergoes OEM electronic scans, chassis laser alignment, and road dyno checks.
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-black text-emerald-700">{formData.inspectionScore}</span>
                  <span className="text-xs text-slate-500 font-bold">/100</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Engine & Transmission Condition
                  </label>
                  <input
                    type="text"
                    value={formData.inspectionDetails.engineAndTransmission}
                    onChange={(e) => handleInspectionChange('engineAndTransmission', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Brakes & Suspension Condition
                  </label>
                  <input
                    type="text"
                    value={formData.inspectionDetails.brakesAndSuspension}
                    onChange={(e) => handleInspectionChange('brakesAndSuspension', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Interior & Digital Electronics
                  </label>
                  <input
                    type="text"
                    value={formData.inspectionDetails.interiorElectronics}
                    onChange={(e) => handleInspectionChange('interiorElectronics', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Bodywork & Paint Integrity
                  </label>
                  <input
                    type="text"
                    value={formData.inspectionDetails.bodyAndChassis}
                    onChange={(e) => handleInspectionChange('bodyAndChassis', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Warranty & Guarantee Terms
                </label>
                <input
                  type="text"
                  value={formData.warranty}
                  onChange={(e) => handleChange('warranty', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Inspection Summary Notes
                </label>
                <textarea
                  rows="2"
                  value={formData.inspectionSummary}
                  onChange={(e) => handleChange('inspectionSummary', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
                />
              </div>
            </div>
          )}

          {/* STEP 4: Media, Walkaround Video Direct Recording & Upload */}
          {activeStep === 4 && (
            <div className="space-y-6">
              {/* VIDEO WALKAROUND: DIRECT RECORDING & DEVICE UPLOAD */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <label className="text-sm font-extrabold text-slate-800 uppercase tracking-wider flex items-center space-x-2 font-cinzel">
                    <Video className="w-5 h-5 text-amber-600 shrink-0" />
                    <span>HD Walkaround Video</span>
                  </label>
                  <span className="text-xs text-amber-800 font-bold bg-amber-100 px-2.5 py-1 rounded-full self-start sm:self-auto">
                    Direct Device & Vault
                  </span>
                </div>

                {/* Hidden File Inputs */}
                <input
                  ref={videoFileInputRef}
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={handleVideoFileChange}
                />
                <input
                  ref={videoCameraInputRef}
                  type="file"
                  accept="video/*"
                  capture="environment"
                  className="hidden"
                  onChange={handleVideoFileChange}
                />

                {/* Direct Action Buttons for Phone / Device */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Option A: Direct Camera Studio (Sound Toggle + Video Filters) */}
                  <button
                    type="button"
                    onClick={() => setIsVideoStudioOpen(true)}
                    disabled={isVideoStudioOpen}
                    className="w-full py-3.5 px-4 rounded-xl bg-white border border-slate-300 hover:border-amber-400 flex items-center justify-center space-x-2.5 text-sm font-bold text-slate-800 shadow-2xs transition-all cursor-pointer hover:bg-amber-50 disabled:opacity-50"
                  >
                    <Camera className="w-5 h-5 text-red-600 shrink-0" />
                    <span className="whitespace-nowrap">Record with Camera</span>
                  </button>

                  {/* Option B: Upload from Device/Phone Storage */}
                  <button
                    type="button"
                    onClick={() => {
                      if (videoFileInputRef.current) {
                        videoFileInputRef.current.click();
                      }
                    }}
                    className="w-full py-3.5 px-4 rounded-xl bg-white border border-slate-300 hover:border-amber-400 flex items-center justify-center space-x-2.5 text-sm font-bold text-slate-800 shadow-2xs transition-all cursor-pointer hover:bg-amber-50"
                  >
                    <Upload className="w-5 h-5 text-blue-600 shrink-0" />
                    <span className="whitespace-nowrap">Upload Video from Device</span>
                  </button>
                </div>

                {/* Showroom Camera Studio (Sound / Mute Toggle + Brightness, Contrast & Presets) */}
                <CarVideoRecorderModal
                  isOpen={isVideoStudioOpen}
                  onClose={() => setIsVideoStudioOpen(false)}
                  onVideoCaptured={handleStudioVideoCaptured}
                  onFallbackFileCapture={() => {
                    if (videoCameraInputRef.current) videoCameraInputRef.current.click();
                  }}
                />

                {isUploadingVideo && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-center text-sm font-bold text-amber-800">
                    Uploading recorded video to AutoVault Vault...
                  </div>
                )}

                {/* Video Preview Player */}
                {formData.videoUrl ? (
                  <div className="relative rounded-2xl overflow-hidden bg-black aspect-[4/3] sm:aspect-video border border-slate-300 shadow-md">
                    <video
                      src={formData.videoUrl}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, videoUrl: '' }))}
                      className="absolute top-2.5 right-2.5 bg-black/75 hover:bg-red-600 text-white p-2 rounded-xl text-sm font-bold transition-colors cursor-pointer"
                      title="Remove video"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="p-5 rounded-xl border border-dashed border-slate-300 text-center text-sm text-slate-600 font-medium leading-relaxed">
                    No video selected yet. Tap above to record directly using your phone camera or upload from files.
                  </div>
                )}
              </div>

              {/* PHOTOS: DIRECT CAMERA CAPTURE & DEVICE UPLOAD */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                  <label className="text-sm font-extrabold text-slate-800 uppercase tracking-wider font-cinzel">
                    Showroom High-Resolution Photos ({formData.images.length})
                  </label>
                  <span className="text-xs text-slate-500 font-semibold">
                    Direct Camera Capture & Gallery
                  </span>
                </div>

                {/* Hidden Photo Inputs */}
                <input
                  ref={photoFileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handlePhotoFilesChange}
                />
                <input
                  ref={photoCameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={handlePhotoFilesChange}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (photoCameraInputRef.current) {
                        photoCameraInputRef.current.click();
                      }
                    }}
                    className="w-full py-3.5 px-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 font-bold text-sm flex items-center justify-center space-x-2.5 shadow-2xs hover:bg-amber-100 cursor-pointer"
                  >
                    <Camera className="w-5 h-5 text-amber-700 shrink-0" />
                    <span className="whitespace-nowrap">Take Photo with Camera</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (photoFileInputRef.current) {
                        photoFileInputRef.current.click();
                      }
                    }}
                    className="w-full py-3.5 px-4 rounded-xl bg-slate-100 border border-slate-300 text-slate-800 font-bold text-sm flex items-center justify-center space-x-2.5 shadow-2xs hover:bg-slate-200 cursor-pointer"
                  >
                    <Upload className="w-5 h-5 text-blue-600 shrink-0" />
                    <span className="whitespace-nowrap">Upload Photos from Device</span>
                  </button>
                </div>

                {/* Photo Previews Grid (Drag or click arrows to reorder) */}
                {formData.images.length > 0 && (
                  <p className="text-[11px] text-slate-500 font-semibold">
                    Drag photos or use ← → arrows to change order • Photo #1 is displayed as the main Cover image.
                  </p>
                )}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                  {formData.images.map((img, idx) => (
                    <div
                      key={`${idx}-${img.slice(-24)}`}
                      draggable
                      onDragStart={() => setDraggedImageIndex(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggedImageIndex !== null) {
                          moveImage(draggedImageIndex, idx);
                        }
                        setDraggedImageIndex(null);
                      }}
                      onDragEnd={() => setDraggedImageIndex(null)}
                      className={`relative group rounded-xl overflow-hidden border aspect-video bg-slate-100 shadow-2xs cursor-move transition-all ${
                        draggedImageIndex === idx
                          ? 'opacity-50 ring-2 ring-amber-500 border-amber-500'
                          : idx === 0
                          ? 'border-amber-400 ring-1 ring-amber-400/50'
                          : 'border-slate-200'
                      }`}
                    >
                      <img src={img} alt={`Vehicle view ${idx + 1}`} className="w-full h-full object-cover" />

                      {/* Position / Cover Badge */}
                      <span
                        className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-extrabold shadow-xs ${
                          idx === 0
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-black/75 text-white'
                        }`}
                      >
                        {idx === 0 ? '#1 Cover' : `#${idx + 1}`}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/75 hover:bg-red-600 text-red-300 hover:text-white transition-colors cursor-pointer"
                        title="Remove photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      {/* Reorder Controls */}
                      {formData.images.length > 1 && (
                        <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1 bg-black/75 backdrop-blur-xs rounded-lg px-1.5 py-1">
                          <button
                            type="button"
                            onClick={() => moveImage(idx, idx - 1)}
                            disabled={idx === 0}
                            className="p-1 rounded text-white hover:bg-white/20 disabled:opacity-30 cursor-pointer"
                            title="Move Left / Earlier"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>

                          {idx > 0 ? (
                            <button
                              type="button"
                              onClick={() => moveImage(idx, 0)}
                              className="px-2 py-0.5 rounded bg-amber-500/90 hover:bg-amber-400 text-slate-950 text-[10px] font-extrabold flex items-center space-x-1 cursor-pointer"
                              title="Set as #1 Cover Photo"
                            >
                              <Star className="w-2.5 h-2.5 fill-current" />
                              <span>Set Cover</span>
                            </button>
                          ) : (
                            <span className="text-[10px] font-bold text-amber-300 px-1">
                              Primary
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => moveImage(idx, idx + 1)}
                            disabled={idx === formData.images.length - 1}
                            className="p-1 rounded text-white hover:bg-white/20 disabled:opacity-30 cursor-pointer"
                            title="Move Right / Later"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Bespoke Features & Packages */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <label className="block text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Key Luxury Options & Packages
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newFeatureText}
                    onChange={(e) => setNewFeatureText(e.target.value)}
                    placeholder="e.g. Carbon Ceramic Brakes, Burmester 3D Sound"
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-base sm:text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={addFeature}
                    className="w-full sm:w-auto bg-slate-800 hover:bg-slate-700 text-white px-5 py-3 rounded-xl text-sm font-bold whitespace-nowrap cursor-pointer"
                  >
                    Add Tag
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {formData.features.map((feat, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs sm:text-sm text-slate-700 font-medium"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>{feat}</span>
                      <button
                        type="button"
                        onClick={() => removeFeature(idx)}
                        className="text-slate-400 hover:text-red-600 ml-1 font-bold"
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Modal Footer Controls */}
          <div className="pt-5 border-t border-slate-200 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={activeStep === 1}
              onClick={() => setActiveStep(prev => prev - 1)}
              className="px-4 sm:px-5 py-3 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            >
              Back
            </button>

            <div className="flex space-x-3">
              {activeStep < 4 ? (
                <button
                  type="button"
                  onClick={() => setActiveStep(prev => prev + 1)}
                  className="bg-amber-500 hover:bg-amber-600 text-white px-5 sm:px-6 py-3 rounded-xl text-sm font-bold uppercase tracking-wider transition-all shadow-sm cursor-pointer whitespace-nowrap"
                >
                  Continue
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting || isUploadingVideo}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 sm:px-8 py-3 rounded-xl text-sm font-bold uppercase tracking-wider transition-all shadow-md shadow-emerald-600/20 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {submitting ? 'Saving Vehicle...' : (carToEdit ? 'Save Updates' : 'Publish Vehicle')}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
