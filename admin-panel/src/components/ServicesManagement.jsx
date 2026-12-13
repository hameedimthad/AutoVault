import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Sparkles, 
  Droplets, 
  Plus, 
  Clock, 
  Calendar, 
  CheckCircle2, 
  Trash2, 
  Edit3, 
  Video, 
  Image, 
  Check, 
  X, 
  AlertCircle,
  Phone,
  CarFront,
  Building2,
  ExternalLink,
  Play,
  Upload,
  MapPin,
  Film,
  RotateCcw,
  Power,
  SlidersHorizontal,
  Layers,
  Settings,
  UserCheck,
  CalendarCheck,
  Search,
  Truck
} from 'lucide-react';
import { formatINR, API_BASE_URL } from '../utils/format';
import { getISTUpcomingDates } from '../utils/istDate';
import AdminCalendarPicker from './AdminCalendarPicker';

const VAULT_SERVICE_PHOTOS = [
  {
    name: 'HyperFoam Snow Touchless Wash',
    category: 'car-wash',
    url: 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=1200&q=80',
    tag: 'Foam Cannon'
  },
  {
    name: 'Ceramic 9H Coating & Infrared Bake',
    category: 'detailing',
    url: 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?auto=format&fit=crop&w=1200&q=80',
    tag: 'Rotary Buffer'
  },
  {
    name: 'Self-Healing PPF Film Armor',
    category: 'detailing',
    url: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80',
    tag: 'XPEL PPF Wrap'
  },
  {
    name: 'Bespoke Leather Spa & Ozone Purification',
    category: 'detailing',
    url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
    tag: 'Interior Leather'
  },
  {
    name: 'Underbody Anti-Corrosion Hydro-Shield',
    category: 'car-wash',
    url: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=1200&q=80',
    tag: 'Underchassis Blast'
  },
  {
    name: 'Graphene Matrix Extreme Mirror Gloss',
    category: 'detailing',
    url: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80',
    tag: 'Graphene Matrix'
  }
];

const VAULT_SERVICE_VIDEOS = [
  {
    name: 'Ceramic Pro Curing Walkthrough',
    url: 'https://assets.mixkit.co/videos/preview/mixkit-car-washing-in-a-mechanic-shop-40173-large.mp4',
    duration: '0:35 HD'
  },
  {
    name: 'HyperFoam Decontamination Process',
    url: 'https://assets.mixkit.co/videos/preview/mixkit-polishing-a-car-in-a-garage-40172-large.mp4',
    duration: '0:42 HD'
  },
  {
    name: 'Paint Correction & Optical Leveling',
    url: 'https://www.w3schools.com/html/mov_bbb.mp4',
    duration: '0:10 HD'
  }
];

export default function ServicesManagement({ showrooms = [], settings, onSettingsUpdated, socket }) {
const isDoorstepEnabled = settings?.enableDoorstepService !== false;
  const [services, setServices] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'car-wash', 'detailing', 'bookings'
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [activeVideoModal, setActiveVideoModal] = useState(null);

  const handleToggleDoorstepService = async () => {
    const nextState = !isDoorstepEnabled;
    try {
      const res = await fetch(`${API_BASE_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enableDoorstepService: nextState })
      });
      const data = await res.json();
      if (data.success && onSettingsUpdated) {
        onSettingsUpdated(data.data);
      }
    } catch (err) {
      console.error('Failed to toggle doorstep mobile van service:', err);
    }
  };

  // Facility Bay Capacity & Slot Scheduling State
  const [bays, setBays] = useState(() => {
    try {
      const cached = localStorage.getItem('av_bays_cache');
      if (cached) return JSON.parse(cached);
    } catch {}
    return [];
  });
  const [slotConfig, setSlotConfig] = useState({
    operatingStartTime: '09:00 AM',
    operatingEndTime: '08:00 PM',
    lunchBreakEnabled: true,
    lunchStartTime: '01:00 PM',
    lunchEndTime: '02:00 PM',
    washSlotDuration: '45 Mins',
    detailSlotDuration: 'Daily / Multi-Day',
    washStartTime: '09:00 AM',
    washEndTime: '08:00 PM',
    detailStartTime: '09:00 AM',
    detailEndTime: '08:00 PM'
  });
  const [isSlotConfigModalOpen, setIsSlotConfigModalOpen] = useState(false);
  const [isAddBayModalOpen, setIsAddBayModalOpen] = useState(false);
  const [newBayName, setNewBayName] = useState('');
  const [newBayCategory, setNewBayCategory] = useState('car-wash');
  const [newBayType, setNewBayType] = useState('');
  const [newBayAssignedServiceId, setNewBayAssignedServiceId] = useState('all');
  const [newBayShowroomId, setNewBayShowroomId] = useState('showroom-001');
  const [selectedBayHubFilter, setSelectedBayHubFilter] = useState('all');

  const dynamicHubs = useMemo(() => {
    const list = [{ 
      id: 'all', 
      label: 'All Hubs', 
      name: isDoorstepEnabled ? 'All Hubs / Mobile Van' : 'All AutoVault Hubs' 
    }];
    (showrooms || []).forEach(s => {
      let label = s.name.replace(/^AutoVault\s*/i, '').split('-')[0]?.trim() || s.city || s.name;
      list.push({ id: s.id, label, name: s.name });
    });
    return list;
  }, [showrooms, isDoorstepEnabled]);

  const SHOWROOM_OPTIONS = dynamicHubs;

  useEffect(() => {
    if (selectedBayHubFilter !== 'all' && !showrooms.some(s => s.id === selectedBayHubFilter)) {
      setSelectedBayHubFilter('all');
    }
  }, [showrooms, selectedBayHubFilter]);

  // Capture Customer Service State (Provision to capture customer name, phone, service opted, service completed)
  const istUpcomingDates = getISTUpcomingDates(6);
  const [isCaptureModalOpen, setIsCaptureModalOpen] = useState(false);
  const [captureClientName, setCaptureClientName] = useState('');
  const [captureClientPhone, setCaptureClientPhone] = useState('');
  const [captureServiceId, setCaptureServiceId] = useState('');
  const [captureVehicle, setCaptureVehicle] = useState('Porsche 911 GT3 (Shark Blue)');
  const [captureLocation, setCaptureLocation] = useState('AutoVault Mumbai - BKC Flagship Pavilion');
  const [captureDate, setCaptureDate] = useState(istUpcomingDates[1]?.value || 'Tomorrow, Nov 17');
  const [captureTime, setCaptureTime] = useState('11:00 AM');
  const [captureIsCompleted, setCaptureIsCompleted] = useState(false);
  const [captureNotes, setCaptureNotes] = useState('');
  const [captureSubmitting, setCaptureSubmitting] = useState(false);
  const [captureSearchTerm, setCaptureSearchTerm] = useState('');
  const [captureStatusFilter, setCaptureStatusFilter] = useState('all');

  // Customer Database Autocomplete State
  const [customersList, setCustomersList] = useState([]);
  const [isPhoneDropdownOpen, setIsPhoneDropdownOpen] = useState(false);
  const [isNameDropdownOpen, setIsNameDropdownOpen] = useState(false);
  const [selectedCustomerBadge, setSelectedCustomerBadge] = useState('');
  const phoneDropdownRef = useRef(null);
  const nameDropdownRef = useRef(null);

  // Fallback default showrooms if none passed
  const DEFAULT_SHOWROOMS = [
    { id: 'showroom-001', name: 'AutoVault Mumbai - BKC Flagship Pavilion', city: 'Mumbai' },
    { id: 'showroom-002', name: 'AutoVault Delhi NCR - The Aerocity Grand Vault', city: 'Delhi NCR' },
    { id: 'showroom-003', name: 'AutoVault Bengaluru - UB City Heritage Lounge', city: 'Bengaluru' },
    { id: 'showroom-004', name: 'AutoVault Hyderabad - Jubilee Hills Bespoke Gallery', city: 'Hyderabad' }
  ];
  const allShowrooms = (showrooms && showrooms.length > 0) ? showrooms : DEFAULT_SHOWROOMS;

  const getShowroomLabel = (sId) => {
    if (!sId || sId === 'all') return 'All AutoVault Hubs & Concierge';
    const match = allShowrooms.find(s => s.id === sId);
    return match ? `${match.city} • ${match.name}` : 'All AutoVault Hubs';
  };

  // Category Banner Headings Customization
  const [categories, setCategories] = useState({
    'car-wash': { name: 'Car Wash', title: 'Touchless Foam & Pressure Washes', subtitle: 'pH-neutral chemicals, deionized pure water & scratch-free drying' },
    'detailing': { name: 'Detailing', title: '9H Ceramic, PPF & Leather Spas', subtitle: 'Paint correction, infrared curing & certified laboratory clean bays' }
  });
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editWashTitle, setEditWashTitle] = useState('');
  const [editWashSubtitle, setEditWashSubtitle] = useState('');
  const [editDetailingTitle, setEditDetailingTitle] = useState('');
  const [editDetailingSubtitle, setEditDetailingSubtitle] = useState('');

  // Form State
  const [category, setCategory] = useState('car-wash');
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [photo, setPhoto] = useState('');
  const [video, setVideo] = useState('');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('45 Mins');
  const [availableAt, setAvailableAt] = useState('All AutoVault Hubs & Doorstep Concierge');
  const [showroomId, setShowroomId] = useState('all');
  const [selectedShowroomIds, setSelectedShowroomIds] = useState(['all']);
  const [keyHighlights, setKeyHighlights] = useState(['']);

  const handleToggleShowroom = (id) => {
    if (id === 'all') {
      if (selectedShowroomIds.includes('all')) {
        setSelectedShowroomIds([]);
      } else {
        setSelectedShowroomIds(['all']);
      }
      return;
    }

    let next = selectedShowroomIds.filter(x => x !== 'all');
    if (next.includes(id)) {
      next = next.filter(x => x !== id);
    } else {
      next.push(id);
    }

    if (next.length === 0 || next.length === allShowrooms.length) {
      setSelectedShowroomIds(['all']);
    } else {
      setSelectedShowroomIds(next);
    }
  };

  // Vault Drawers
  const [isVaultPhotoOpen, setIsVaultPhotoOpen] = useState(false);
  const [isVaultVideoOpen, setIsVaultVideoOpen] = useState(false);

  useEffect(() => {
    fetchServices();
    fetchBookings();
    fetchCategories();
    fetchBays();
    fetchCustomers();
  }, []);

  useEffect(() => {
    if (isCaptureModalOpen) {
      fetchCustomers();
    }
  }, [isCaptureModalOpen]);

  // Click outside listener for autocomplete dropdowns
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (phoneDropdownRef.current && !phoneDropdownRef.current.contains(e.target)) {
        setIsPhoneDropdownOpen(false);
      }
      if (nameDropdownRef.current && !nameDropdownRef.current.contains(e.target)) {
        setIsNameDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchCustomers = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/customers`);
      const data = await res.json();
      if (data.success && data.data) {
        setCustomersList(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch customers for autocomplete:', err);
    }
  };

  // Unified directory of all known customers across VIP database and past bookings
  const unifiedCustomerDirectory = useMemo(() => {
    const map = new Map();

    // 1. VIP Customer database records
    (customersList || []).forEach(c => {
      const cleanPhone = (c.phone || '').trim();
      const digits = cleanPhone.replace(/\D/g, '');
      if (digits) {
        map.set(digits, {
          id: c.id,
          name: c.name || '',
          phone: c.phone || '',
          email: c.email || '',
          tier: c.tier || 'VIP Black Card Tier',
          vehicle: c.vehicle || c.notes?.match(/Vehicle:\s*([^,]+)/i)?.[1] || '',
          source: 'VIP Database'
        });
      }
    });

    // 2. Client records from service bookings
    (bookings || []).forEach(b => {
      const cleanPhone = (b.clientPhone || '').trim();
      const digits = cleanPhone.replace(/\D/g, '');
      if (digits) {
        if (!map.has(digits)) {
          map.set(digits, {
            id: b.id,
            name: b.clientName || '',
            phone: b.clientPhone || '',
            email: b.clientEmail || '',
            tier: 'Service Client',
            vehicle: b.clientVehicle || '',
            source: 'Past Service Log'
          });
        } else {
          const existing = map.get(digits);
          if (!existing.vehicle && b.clientVehicle) {
            existing.vehicle = b.clientVehicle;
          }
          if (!existing.name && b.clientName) {
            existing.name = b.clientName;
          }
        }
      }
    });

    return Array.from(map.values());
  }, [customersList, bookings]);

  // Autocomplete search matching by phone number
  const matchingPhoneCustomers = useMemo(() => {
    const q = (captureClientPhone || '').trim();
    if (!q) return [];
    const qDigits = q.replace(/\D/g, '');
    const qLower = q.toLowerCase();

    return unifiedCustomerDirectory.filter(c => {
      const cDigits = (c.phone || '').replace(/\D/g, '');
      const cPhone = (c.phone || '').toLowerCase();
      const cName = (c.name || '').toLowerCase();

      // Check if digits match
      if (qDigits && cDigits.includes(qDigits)) return true;
      // Check if raw phone string matches
      if (cPhone.includes(qLower)) return true;
      // Check if name matches
      if (cName.includes(qLower)) return true;

      return false;
    }).slice(0, 8);
  }, [unifiedCustomerDirectory, captureClientPhone]);

  // Autocomplete search matching by customer name
  const matchingNameCustomers = useMemo(() => {
    const q = (captureClientName || '').trim();
    if (!q || q.length < 2) return [];
    const qDigits = q.replace(/\D/g, '');
    const qLower = q.toLowerCase();

    return unifiedCustomerDirectory.filter(c => {
      const cName = (c.name || '').toLowerCase();
      const cDigits = (c.phone || '').replace(/\D/g, '');
      if (cName.includes(qLower)) return true;
      if (qDigits.length >= 3 && cDigits.includes(qDigits)) return true;
      return false;
    }).slice(0, 8);
  }, [unifiedCustomerDirectory, captureClientName]);

  const handleSelectCustomer = (cust) => {
    setCaptureClientName(cust.name || '');
    setCaptureClientPhone(cust.phone || '');
    if (cust.vehicle) {
      setCaptureVehicle(cust.vehicle);
    }
    setSelectedCustomerBadge(cust.name || cust.phone);
    setIsPhoneDropdownOpen(false);
    setIsNameDropdownOpen(false);
  };

  const fetchBays = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/services/bays`);
      const data = await res.json();
      if (data.success && data.data) {
        setBays(data.data);
        try { localStorage.setItem('av_bays_cache', JSON.stringify(data.data)); } catch {}
        if (data.slotConfig) setSlotConfig(data.slotConfig);
      }
    } catch (err) {
      console.error('Failed to fetch facility bays:', err);
    }
  };

  const handleToggleBay = async (bayId, currentEnabled, e) => {
    if (e) e.stopPropagation();
    const nextEnabled = !currentEnabled;
    const nextStatus = nextEnabled ? 'Operational' : 'Offline';
    const updated = bays.map(b => b.id === bayId ? { ...b, enabled: nextEnabled, status: nextStatus } : b);
    setBays(updated);
    try { localStorage.setItem('av_bays_cache', JSON.stringify(updated)); } catch {}

    try {
      await fetch(`${API_BASE_URL}/api/services/bays/${bayId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: nextEnabled, status: nextStatus })
      });
    } catch (err) {
      console.error('Failed to toggle bay status:', err);
      fetchBays();
    }
  };

  const handleDeleteBay = async (bayId, bayName, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete ${bayName || bayId.toUpperCase()}? This will remove this bay from simultaneous booking capacity.`)) {
      return;
    }

    const updated = bays.filter(b => b.id !== bayId);
    setBays(updated);
    try { localStorage.setItem('av_bays_cache', JSON.stringify(updated)); } catch {}

    try {
      const res = await fetch(`${API_BASE_URL}/api/services/bays/${bayId}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success && data.allBays) {
        setBays(data.allBays);
        try { localStorage.setItem('av_bays_cache', JSON.stringify(data.allBays)); } catch {}
      }
    } catch (err) {
      console.error('Failed to delete bay:', err);
      fetchBays();
    }
  };

  const handleUpdateBayService = async (bayId, serviceId) => {
    const targetBay = bays.find(b => b.id === bayId);
    const srv = services.find(s => s.id === serviceId);
    const assignedServiceTitle = serviceId === 'all' 
      ? (targetBay?.category === 'car-wash' ? 'All Car Wash Services' : 'All Detailing Services') 
      : (srv?.title || 'Assigned Service');
    
    const updated = bays.map(b => b.id === bayId ? { ...b, assignedServiceId: serviceId, assignedServiceTitle } : b);
    setBays(updated);
    try { localStorage.setItem('av_bays_cache', JSON.stringify(updated)); } catch {}

    try {
      await fetch(`${API_BASE_URL}/api/services/bays/${bayId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignedServiceId: serviceId, assignedServiceTitle })
      });
    } catch (err) {
      console.error('Failed to update bay service assignment:', err);
    }
  };

  const handleUpdateBayShowroom = async (bayId, showroomId) => {
    const hub = SHOWROOM_OPTIONS.find(s => s.id === showroomId);
    const showroomName = hub?.name || 'AutoVault Showroom';
    const updated = bays.map(b => b.id === bayId ? { ...b, showroomId, showroomName } : b);
    setBays(updated);
    try { localStorage.setItem('av_bays_cache', JSON.stringify(updated)); } catch {}

    try {
      await fetch(`${API_BASE_URL}/api/services/bays/${bayId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ showroomId, showroomName })
      });
    } catch (err) {
      console.error('Failed to update bay showroom location:', err);
    }
  };

  const handleSaveSlotConfig = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE_URL}/api/services/slot-config`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(slotConfig)
      });
      const data = await res.json();
      if (data.success) {
        setIsSlotConfigModalOpen(false);
      }
    } catch (err) {
      console.error('Failed to update slot config:', err);
    }
  };

  const handleAddBay = async (e) => {
    e.preventDefault();
    if (!newBayName.trim()) return;
    const srv = services.find(s => s.id === newBayAssignedServiceId);
    const assignedServiceTitle = newBayAssignedServiceId === 'all' 
      ? (newBayCategory === 'car-wash' ? 'All Car Wash Services' : 'All Detailing Services')
      : (srv?.title || 'Assigned Service');
    const matchedHub = SHOWROOM_OPTIONS.find(s => s.id === newBayShowroomId);
    const showroomName = matchedHub?.name || 'AutoVault Mumbai - BKC Flagship Pavilion';

    try {
      const res = await fetch(`${API_BASE_URL}/api/services/bays`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newBayName.trim(),
          category: newBayCategory,
          type: newBayType.trim(),
          assignedServiceId: newBayAssignedServiceId,
          assignedServiceTitle,
          showroomId: newBayShowroomId,
          showroomName
        })
      });
      const data = await res.json();
      if (data.success && data.allBays) {
        setBays(data.allBays);
        try { localStorage.setItem('av_bays_cache', JSON.stringify(data.allBays)); } catch {}
        setIsAddBayModalOpen(false);
        setNewBayName('');
        setNewBayType('');
        setNewBayAssignedServiceId('all');
      }
    } catch (err) {
      console.error('Failed to add bay:', err);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/services/categories`);
      const data = await res.json();
      if (data.success && data.data) {
        setCategories(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch categories:', err);
    }
  };

  const handleOpenCategoryModal = () => {
    setEditWashTitle(categories['car-wash']?.title || 'Touchless Foam & Pressure Washes');
    setEditWashSubtitle(categories['car-wash']?.subtitle || 'pH-neutral chemicals, deionized pure water & scratch-free drying');
    setEditDetailingTitle(categories['detailing']?.title || '9H Ceramic, PPF & Leather Spas');
    setEditDetailingSubtitle(categories['detailing']?.subtitle || 'Paint correction, infrared curing & certified laboratory clean bays');
    setIsCategoryModalOpen(true);
  };

  const handleSaveCategories = async (e) => {
    e.preventDefault();
    try {
      await fetch(`${API_BASE_URL}/api/services/categories`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'car-wash',
          title: editWashTitle,
          subtitle: editWashSubtitle
        })
      });
      await fetch(`${API_BASE_URL}/api/services/categories`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'detailing',
          title: editDetailingTitle,
          subtitle: editDetailingSubtitle
        })
      });
      await fetchCategories();
      setIsCategoryModalOpen(false);
    } catch (err) {
      console.error('Failed to update categories:', err);
    }
  };

  const fetchServices = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/services`);
      const data = await res.json();
      if (data.success && data.data) {
        setServices(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch services:', err);
    }
  };

  const fetchBookings = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/service-bookings`);
      const data = await res.json();
      if (data.success && data.data) {
        setBookings(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch bookings:', err);
    }
  };

  const handleOpenCreateModal = () => {
    setEditingService(null);
    setCategory('car-wash');
    setTitle('');
    setTagline('');
    setPhoto('https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=1200&q=80');
    setVideo('https://www.w3schools.com/html/mov_bbb.mp4');
    setPrice(3500);
    setDuration('45 Mins');
    setAvailableAt('All AutoVault Hubs & Doorstep Concierge');
    setSelectedShowroomIds(['all']);
    setShowroomId('all');
    setKeyHighlights([
      'Touchless high-pressure chassis & underbody blast',
      'High-density pH-neutral German snow foam pre-soak',
      'Twin-bucket grit-guard microfiber hand contact wash',
      'Acid-free forged wheel rim and brake caliper decontamination',
      'Deionized 0-TDS spotless filtered water final rinse'
    ]);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (service) => {
    setEditingService(service);
    setCategory(service.category);
    setTitle(service.title);
    setTagline(service.tagline || '');
    setPhoto(service.photo || '');
    setVideo(service.video || '');
    setPrice(service.price);
    setDuration(service.duration || '60 Mins');
    setAvailableAt(service.availableAt || 'All AutoVault Hubs');
    setShowroomId(service.showroomId || 'all');
    setSelectedShowroomIds(service.showroomIds && service.showroomIds.length > 0 ? service.showroomIds : [service.showroomId || 'all']);
    setKeyHighlights(service.keyHighlights && service.keyHighlights.length > 0 ? service.keyHighlights : ['']);
    setIsModalOpen(true);
  };

  const handlePhotoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setPhoto(ev.target.result);
    };
    reader.readAsDataURL(file);
  };

  const handleVideoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setVideo(ev.target.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAddHighlight = () => {
    setKeyHighlights([...keyHighlights, '']);
  };

  const handleRemoveHighlight = (index) => {
    setKeyHighlights(keyHighlights.filter((_, idx) => idx !== index));
  };

  const handleHighlightChange = (index, value) => {
    const updated = [...keyHighlights];
    updated[index] = value;
    setKeyHighlights(updated);
  };

  const handleSubmitService = async (e) => {
    e.preventDefault();
    const cleanHighlights = keyHighlights.filter(h => h.trim() !== '');
    const targetShowroomId = selectedShowroomIds.includes('all') ? 'all' : (selectedShowroomIds[0] || 'all');

    const payload = {
      category,
      title,
      tagline,
      photo,
      video,
      price: Number(price),
      duration,
      availableAt: getShowroomLabel(targetShowroomId),
      showroomId: targetShowroomId,
      showroomIds: selectedShowroomIds,
      keyHighlights: cleanHighlights.length > 0 ? cleanHighlights : ['VIP Standard Inspection & Service']
    };

    try {
      if (editingService) {
        const res = await fetch(`${API_BASE_URL}/api/services/${editingService.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (data.success) {
          fetchServices();
          setIsModalOpen(false);
        }
      } else {
        const res = await fetch(`${API_BASE_URL}/api/services`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (data.success) {
          fetchServices();
          setIsModalOpen(false);
        }
      }
    } catch (err) {
      console.error('Error saving service:', err);
    }
  };

  const handleDeleteService = async (id) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/services/${id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        fetchServices();
        setDeleteConfirmId(null);
      }
    } catch (err) {
      console.error('Error deleting service:', err);
    }
  };

  const handleUpdateBookingStatus = async (bookingId, newStatus) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/service-bookings/${bookingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (data.success) {
        fetchBookings();
      }
    } catch (err) {
      console.error('Error updating booking status:', err);
    }
  };

  const handleDeleteBooking = async (bookingId) => {
    if (!confirm('Are you sure you want to permanently delete this service booking appointment?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/service-bookings/${bookingId}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        setBookings(prev => prev.filter(b => b.id !== bookingId));
      }
    } catch (err) {
      console.error('Error deleting service booking:', err);
    }
  };

  const handleCaptureServiceSubmit = async (e) => {
    e.preventDefault();
    if (!captureClientName || !captureClientPhone) return;
    setCaptureSubmitting(true);

    const chosenService = services.find(s => s.id === captureServiceId) || services[0] || {
      id: 'custom-service',
      title: 'AutoVault Luxury Car Care',
      category: 'car-wash',
      price: 3500
    };

    const payload = {
      serviceId: chosenService.id,
      serviceTitle: chosenService.title,
      serviceCategory: chosenService.category,
      price: chosenService.price,
      clientName: captureClientName,
      clientPhone: captureClientPhone,
      clientVehicle: captureVehicle || 'Luxury Automobile',
      date: captureDate,
      time: captureTime,
      location: captureLocation,
      notes: captureNotes,
      status: captureIsCompleted ? 'Completed' : 'Confirmed'
    };

    try {
      const res = await fetch(`${API_BASE_URL}/api/service-bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        fetchBookings();
        setIsCaptureModalOpen(false);
        setCaptureClientName('');
        setCaptureClientPhone('');
        setCaptureNotes('');
        setCaptureIsCompleted(false);
      }
    } catch (err) {
      console.error('Failed to capture customer service:', err);
    } finally {
      setCaptureSubmitting(false);
    }
  };

  const carWashCount = services.filter(s => s.category === 'car-wash').length;
  const detailingCount = services.filter(s => s.category === 'detailing').length;

  const filteredServices = services.filter(s => {
    if (activeTab === 'car-wash') return s.category === 'car-wash';
    if (activeTab === 'detailing') return s.category === 'detailing';
    return true;
  });

  return (
    <div className="p-2 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6 w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-cinzel">Service & Detailing Suite</h2>
          <p className="text-xs text-slate-500 font-medium">Configure luxury car wash & detailing packages, pricing, durations and client appointments</p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => setIsCaptureModalOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center space-x-2 shadow-md hover:shadow-lg transition-all cursor-pointer"
          >
            <UserCheck className="w-4 h-4" />
            <span>Capture Customer Service</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCategoryModal}
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center space-x-2 shadow-2xs hover:border-amber-400 transition-all cursor-pointer"
          >
            <Edit3 className="w-4 h-4 text-amber-600" />
            <span>Edit Category Headings & Text</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center space-x-2 shadow-md hover:shadow-lg transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Service</span>
          </button>
        </div>
      </div>

      {/* FACILITY BAY CAPACITY & SIMULTANEOUS SLOTS MANAGER (Requested by User) */}
      <div className="bg-slate-900 rounded-3xl p-5 border border-slate-800 text-white shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2.5">
            <Layers className="w-4 h-4 text-amber-400" />
            <div>
              <h3 className="text-xs font-bold tracking-wider text-amber-400 uppercase font-cinzel">
                Facility Bay Capacity & Simultaneous Slot Availability
              </h3>
              <p className="text-[11px] text-slate-400">
                Define simultaneous cleaning & detailing slots available for each time window • Click power icon to toggle bay availability
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleDoorstepService}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center space-x-1.5 cursor-pointer shadow-2xs transition-all ${
                isDoorstepEnabled
                  ? 'bg-emerald-950/60 border-emerald-500/80 text-emerald-300 hover:bg-emerald-900/60'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700 hover:text-white'
              }`}
              title="Click to enable or disable VIP Doorstep Mobile Van service across the platform"
            >
              <Truck className="w-3.5 h-3.5 text-amber-400" />
              <span>Doorstep Van: {isDoorstepEnabled ? 'Enabled' : 'Disabled'}</span>
              <span className={`w-2 h-2 rounded-full ${isDoorstepEnabled ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`}></span>
            </button>

            <button
              type="button"
              onClick={() => setIsSlotConfigModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 text-xs font-bold flex items-center space-x-1.5 cursor-pointer shadow-2xs"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Configure Slot Durations</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddBayModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center space-x-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Facility Bay</span>
            </button>
          </div>
        </div>

        {/* Location Hub Filter for Bays (Dynamic) */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1 flex items-center space-x-1">
            <Building2 className="w-3 h-3 text-amber-500" />
            <span>Facility Hub:</span>
          </span>
          {dynamicHubs.map(hub => {
            const hubLabel = hub.label?.toLowerCase() || '';
            const count = hub.id === 'all'
              ? bays.length
              : bays.filter(b => b.showroomId === hub.id || (hubLabel && b.showroomName && b.showroomName.toLowerCase().includes(hubLabel))).length;
            const isFilterActive = selectedBayHubFilter === hub.id;
            return (
              <button
                key={hub.id}
                type="button"
                onClick={() => setSelectedBayHubFilter(hub.id)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                  isFilterActive
                    ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                    : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
                }`}
              >
                <span>{hub.label}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[9px] ${isFilterActive ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-900 text-slate-400'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* 2 Capacity Sections: 1. Cleaning / Wash Bays, 2. Detailing Bays */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Cleaning / Wash Bays */}
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
              <div className="flex items-center space-x-2">
                <Droplets className="w-4 h-4 text-blue-400" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Car Wash & Cleaning Bays ({bays.filter(b => {
                    if (b.category !== 'car-wash') return false;
                    if (selectedBayHubFilter === 'all') return b.enabled !== false;
                    const activeHub = dynamicHubs.find(h => h.id === selectedBayHubFilter);
                    const hubLabel = activeHub?.label?.toLowerCase() || '';
                    return (b.showroomId === selectedBayHubFilter || (hubLabel && b.showroomName && b.showroomName.toLowerCase().includes(hubLabel))) && b.enabled !== false;
                  }).length}/{bays.filter(b => {
                    if (b.category !== 'car-wash') return false;
                    if (selectedBayHubFilter === 'all') return true;
                    const activeHub = dynamicHubs.find(h => h.id === selectedBayHubFilter);
                    const hubLabel = activeHub?.label?.toLowerCase() || '';
                    return b.showroomId === selectedBayHubFilter || (hubLabel && b.showroomName && b.showroomName.toLowerCase().includes(hubLabel));
                  }).length} Active)
                </span>
              </div>
              <span className="text-[10px] font-mono text-blue-300 font-bold bg-blue-950/80 border border-blue-800/50 px-2 py-0.5 rounded-md">
                {slotConfig.washSlotDuration} / Slot
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {bays.filter(b => {
                if (b.category !== 'car-wash') return false;
                if (selectedBayHubFilter === 'all') return true;
                const activeHub = dynamicHubs.find(h => h.id === selectedBayHubFilter);
                const hubLabel = activeHub?.label?.toLowerCase() || '';
                return b.showroomId === selectedBayHubFilter || (hubLabel && b.showroomName && b.showroomName.toLowerCase().includes(hubLabel));
              }).map((bay) => {
                const isEnabled = bay.enabled !== false;
                return (
                  <div
                    key={bay.id}
                    className={`p-3 rounded-xl border transition-all flex flex-col justify-between ${
                      isEnabled
                        ? 'bg-blue-950/30 border-blue-500/40 text-white ring-1 ring-blue-500/20'
                        : 'bg-slate-900/60 border-slate-800 opacity-60 text-slate-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10px] font-black uppercase text-blue-400">
                          {bay.id.toUpperCase()}
                        </span>
                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={(e) => handleDeleteBay(bay.id, bay.name, e)}
                            className="p-1 rounded-md bg-slate-800 text-slate-400 hover:text-red-400 hover:bg-red-950/60 border border-slate-700 hover:border-red-500/50 transition-all cursor-pointer"
                            title="Delete Facility Bay"
                          >
                            <Trash2 className="w-3 h-3 text-red-400" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleToggleBay(bay.id, isEnabled, e)}
                            className={`p-1 rounded-md transition-all cursor-pointer ${
                              isEnabled
                                ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-500/50 hover:bg-emerald-900'
                                : 'bg-slate-800 text-slate-500 border border-slate-700 hover:bg-slate-700'
                            }`}
                            title={isEnabled ? 'Bay is Active. Click to turn off.' : 'Bay is Disabled. Click to turn on.'}
                          >
                            <Power className={`w-3 h-3 ${isEnabled ? 'text-emerald-400' : 'text-slate-500'}`} />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs font-bold text-white truncate">{bay.name}</p>
                      <div className="mt-1 flex items-center text-[9px] font-bold">
                        <span className={isEnabled ? 'text-emerald-400' : 'text-slate-500'}>
                          ● {isEnabled ? 'Operational' : 'Offline'}
                        </span>
                      </div>
                    </div>

                    {/* Assigned Service Dropdown */}
                    <div className="mt-2.5 pt-2 border-t border-slate-800/80 space-y-2">
                      <div>
                        <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                          Assigned Service:
                        </label>
                        <select
                          value={bay.assignedServiceId || 'all'}
                          onChange={(e) => handleUpdateBayService(bay.id, e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 hover:border-blue-500/50 rounded-lg px-2 py-1.5 text-xs font-semibold text-blue-300 focus:outline-none cursor-pointer"
                        >
                          <option value="all">⚡ All Car Wash Services</option>
                          {services
                            .filter(s => s.category === 'car-wash')
                            .map(s => (
                              <option key={s.id} value={s.id}>
                                {s.title} ({s.duration})
                              </option>
                            ))}
                        </select>
                      </div>

                      {/* Showroom Location Hub Dropdown */}
                      <div>
                        <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                          Showroom Hub:
                        </label>
                        <select
                          value={bay.showroomId || 'showroom-001'}
                          onChange={(e) => handleUpdateBayShowroom(bay.id, e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 hover:border-amber-500/50 rounded-lg px-2 py-1.5 text-xs font-semibold text-amber-300 focus:outline-none cursor-pointer"
                        >
                          {SHOWROOM_OPTIONS.map(opt => (
                            <option key={opt.id} value={opt.id}>{opt.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Detailing & Ceramic Bays */}
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Detailing & PPF Bays ({bays.filter(b => {
                    if (b.category !== 'detailing') return false;
                    if (selectedBayHubFilter === 'all') return b.enabled !== false;
                    const activeHub = dynamicHubs.find(h => h.id === selectedBayHubFilter);
                    const hubLabel = activeHub?.label?.toLowerCase() || '';
                    return (b.showroomId === selectedBayHubFilter || (hubLabel && b.showroomName && b.showroomName.toLowerCase().includes(hubLabel))) && b.enabled !== false;
                  }).length}/{bays.filter(b => {
                    if (b.category !== 'detailing') return false;
                    if (selectedBayHubFilter === 'all') return true;
                    const activeHub = dynamicHubs.find(h => h.id === selectedBayHubFilter);
                    const hubLabel = activeHub?.label?.toLowerCase() || '';
                    return b.showroomId === selectedBayHubFilter || (hubLabel && b.showroomName && b.showroomName.toLowerCase().includes(hubLabel));
                  }).length} Active)
                </span>
              </div>
              <span className="text-[10px] font-mono text-amber-300 font-bold bg-amber-950/80 border border-amber-800/50 px-2 py-0.5 rounded-md">
                {slotConfig.detailSlotDuration} / Slot
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {bays.filter(b => {
                if (b.category !== 'detailing') return false;
                if (selectedBayHubFilter === 'all') return true;
                const activeHub = dynamicHubs.find(h => h.id === selectedBayHubFilter);
                const hubLabel = activeHub?.label?.toLowerCase() || '';
                return b.showroomId === selectedBayHubFilter || (hubLabel && b.showroomName && b.showroomName.toLowerCase().includes(hubLabel));
              }).map((bay) => {
                const isEnabled = bay.enabled !== false;
                return (
                  <div
                    key={bay.id}
                    className={`p-3 rounded-xl border transition-all flex flex-col justify-between ${
                      isEnabled
                        ? 'bg-amber-950/30 border-amber-500/40 text-white ring-1 ring-amber-500/20'
                        : 'bg-slate-900/60 border-slate-800 opacity-60 text-slate-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10px] font-black uppercase text-amber-400">
                          {bay.id.toUpperCase()}
                        </span>
                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={(e) => handleDeleteBay(bay.id, bay.name, e)}
                            className="p-1 rounded-md bg-slate-800 text-slate-400 hover:text-red-400 hover:bg-red-950/60 border border-slate-700 hover:border-red-500/50 transition-all cursor-pointer"
                            title="Delete Facility Bay"
                          >
                            <Trash2 className="w-3 h-3 text-red-400" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleToggleBay(bay.id, isEnabled, e)}
                            className={`p-1 rounded-md transition-all cursor-pointer ${
                              isEnabled
                                ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-500/50 hover:bg-emerald-900'
                                : 'bg-slate-800 text-slate-500 border border-slate-700 hover:bg-slate-700'
                            }`}
                            title={isEnabled ? 'Bay is Active. Click to turn off.' : 'Bay is Disabled. Click to turn on.'}
                          >
                            <Power className={`w-3 h-3 ${isEnabled ? 'text-emerald-400' : 'text-slate-500'}`} />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs font-bold text-white truncate">{bay.name}</p>
                      <div className="mt-1 flex items-center text-[9px] font-bold">
                        <span className={isEnabled ? 'text-emerald-400' : 'text-slate-500'}>
                          ● {isEnabled ? 'Operational' : 'Offline'}
                        </span>
                      </div>
                    </div>

                    {/* Assigned Service Dropdown */}
                    <div className="mt-2.5 pt-2 border-t border-slate-800/80 space-y-2">
                      <div>
                        <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                          Assigned Service:
                        </label>
                        <select
                          value={bay.assignedServiceId || 'all'}
                          onChange={(e) => handleUpdateBayService(bay.id, e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 hover:border-amber-500/50 rounded-lg px-2 py-1.5 text-xs font-semibold text-amber-300 focus:outline-none cursor-pointer"
                        >
                          <option value="all">⚡ All Detailing Services</option>
                          {services
                            .filter(s => s.category === 'detailing')
                            .map(s => (
                              <option key={s.id} value={s.id}>
                                {s.title} ({s.duration})
                              </option>
                            ))}
                        </select>
                      </div>

                      {/* Showroom Location Hub Dropdown */}
                      <div>
                        <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                          Showroom Hub:
                        </label>
                        <select
                          value={bay.showroomId || 'showroom-001'}
                          onChange={(e) => handleUpdateBayShowroom(bay.id, e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 hover:border-amber-500/50 rounded-lg px-2 py-1.5 text-xs font-semibold text-amber-300 focus:outline-none cursor-pointer"
                        >
                          {SHOWROOM_OPTIONS.map(opt => (
                            <option key={opt.id} value={opt.id}>{opt.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center space-x-2 transition-all cursor-pointer ${
            activeTab === 'all'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <span>All Services</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${activeTab === 'all' ? 'bg-amber-700 text-white' : 'bg-slate-100 text-slate-600'}`}>
            {services.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('car-wash')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center space-x-2 transition-all cursor-pointer ${
            activeTab === 'car-wash'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <Droplets className="w-3.5 h-3.5" />
          <span>Car Wash</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${activeTab === 'car-wash' ? 'bg-amber-700 text-white' : 'bg-blue-50 text-blue-700'}`}>
            {carWashCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('detailing')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center space-x-2 transition-all cursor-pointer ${
            activeTab === 'detailing'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Detailing</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${activeTab === 'detailing' ? 'bg-amber-700 text-white' : 'bg-amber-50 text-amber-700'}`}>
            {detailingCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('bookings')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center space-x-2 transition-all cursor-pointer ${
            activeTab === 'bookings'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <CalendarCheck className="w-3.5 h-3.5" />
          <span>Client Bookings & Status</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${activeTab === 'bookings' ? 'bg-amber-700 text-white' : 'bg-emerald-50 text-emerald-800'}`}>
            {bookings.length}
          </span>
        </button>
      </div>

      {/* VIEW: CLIENT BOOKINGS & SERVICE STATUS LOG (Provision to capture customer name, phone, service opted, service completed) */}
      {activeTab === 'bookings' ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-slate-500 uppercase">Filter Status:</span>
              {['all', 'Confirmed', 'Completed', 'Did Not Happen'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setCaptureStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    captureStatusFilter === st
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st === 'all' ? 'All Records' : st}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={captureSearchTerm}
                onChange={(e) => setCaptureSearchTerm(e.target.value)}
                placeholder="Search client, phone, vehicle..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {bookings.filter(b => {
            if (captureStatusFilter !== 'all' && b.status !== captureStatusFilter) return false;
            if (captureSearchTerm) {
              const q = captureSearchTerm.toLowerCase();
              return (
                b.clientName?.toLowerCase().includes(q) ||
                b.clientPhone?.toLowerCase().includes(q) ||
                b.clientVehicle?.toLowerCase().includes(q) ||
                b.serviceTitle?.toLowerCase().includes(q)
              );
            }
            return true;
          }).length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-200 p-8 space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <h4 className="text-sm font-bold text-slate-800">No client service bookings found</h4>
              <p className="text-xs text-slate-500">Capture new client appointments directly using the button above.</p>
              <button
                type="button"
                onClick={() => setIsCaptureModalOpen(true)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold uppercase cursor-pointer"
              >
                + Log Customer Service
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {bookings.filter(b => {
                if (captureStatusFilter !== 'all' && b.status !== captureStatusFilter) return false;
                if (captureSearchTerm) {
                  const q = captureSearchTerm.toLowerCase();
                  return (
                    b.clientName?.toLowerCase().includes(q) ||
                    b.clientPhone?.toLowerCase().includes(q) ||
                    b.clientVehicle?.toLowerCase().includes(q) ||
                    b.serviceTitle?.toLowerCase().includes(q)
                  );
                }
                return true;
              }).map((booking) => {
                const isCompleted = booking.status === 'Completed';
                const isDidNotHappen = booking.status === 'Did Not Happen';

                return (
                  <div
                    key={booking.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-amber-300 transition-all flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded border ${
                          booking.serviceCategory === 'car-wash'
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}>
                          {booking.serviceCategory === 'car-wash' ? '🚿 Car Wash' : '✨ Detailing'}
                        </span>

                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg border ${
                          isCompleted
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300 font-extrabold'
                            : isDidNotHappen
                            ? 'bg-red-50 text-red-800 border-red-200'
                            : 'bg-blue-50 text-blue-800 border-blue-200'
                        }`}>
                          ● {isCompleted ? 'Service Completed' : (booking.status || 'Confirmed')}
                        </span>
                      </div>

                      <div>
                        <h4 className="text-base font-extrabold text-slate-900">{booking.clientName}</h4>
                        <p className="text-xs font-bold text-amber-700 mt-0.5">{booking.serviceTitle}</p>
                        <p className="text-xs font-semibold text-slate-600 mt-1">
                          Vehicle: <strong className="text-slate-900 font-bold">{booking.clientVehicle}</strong>
                        </p>
                      </div>

                      <div className="space-y-1.5 text-xs text-slate-600 font-medium bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                        <div className="flex items-center space-x-2">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <a href={`tel:${booking.clientPhone}`} className="hover:text-amber-700 font-mono font-bold">
                            {booking.clientPhone}
                          </a>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                          <span className="font-bold text-slate-900">{booking.date} at {booking.time}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Building2 className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span className="truncate">{booking.location}</span>
                        </div>
                        {booking.notes && (
                          <p className="text-[11px] text-slate-500 italic pt-1 border-t border-slate-200">
                            Notes: "{booking.notes}"
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-amber-700">
                        {formatINR(booking.price)}
                      </span>

                      <div className="flex items-center space-x-1.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteBooking(booking.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 border border-slate-200 cursor-pointer"
                          title="Delete appointment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                        {!isCompleted ? (
                          <button
                            type="button"
                            onClick={() => handleUpdateBookingStatus(booking.id, 'Completed')}
                            className="py-1.5 px-3 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center space-x-1 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Completed</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleUpdateBookingStatus(booking.id, 'Confirmed')}
                            className="py-1.5 px-3 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center space-x-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3 text-slate-600" />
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
      ) : (
        /* VIEW: SERVICES CARDS */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map((service) => (
            <div
              key={service.id}
              className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:border-amber-300 transition-all flex flex-col justify-between"
            >
              <div>
                {/* Photo & Top Tags */}
                <div className="relative aspect-[16/9] bg-slate-900 overflow-hidden">
                  <img
                    src={service.photo}
                    alt={service.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>

                  <div className="absolute top-3 left-3 flex items-center space-x-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-[10px] font-bold text-white uppercase tracking-wider border border-white/20">
                      {service.category === 'car-wash' ? '🚿 Car Wash' : '✨ Detailing'}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center space-x-1 shadow-xs">
                      <Clock className="w-3 h-3" />
                      <span>{service.duration}</span>
                    </span>
                  </div>

                  {service.video && (
                    <button
                      type="button"
                      onClick={() => setActiveVideoModal(service)}
                      className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-white/90 hover:bg-white text-slate-900 text-[10px] font-black uppercase tracking-wider flex items-center space-x-1 shadow-sm backdrop-blur-xs cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-amber-600 text-amber-600" />
                      <span>Preview Video</span>
                    </button>
                  )}
                </div>

                {/* Details */}
                <div className="p-5 space-y-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 font-cinzel leading-snug">
                      {service.title}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-1">
                      {service.tagline}
                    </p>

                    {/* Showroom Hub Mapping Badge */}
                    <div className="flex items-center space-x-1.5 mt-2">
                      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        <MapPin className="w-2.5 h-2.5 text-amber-600" />
                        <span>{getShowroomLabel(service.showroomId)}</span>
                      </span>
                    </div>
                  </div>

                  {/* Highlights */}
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400">Key Highlights ({service.keyHighlights?.length || 0}):</p>
                    <div className="space-y-1 text-xs text-slate-700">
                      {service.keyHighlights?.slice(0, 3).map((h, i) => (
                        <div key={i} className="flex items-start space-x-1.5">
                          <Check className="w-3 h-3 text-emerald-600 mt-0.5 flex-shrink-0" />
                          <span className="text-[11px] truncate">{h}</span>
                        </div>
                      ))}
                      {(service.keyHighlights?.length || 0) > 3 && (
                        <p className="text-[10px] text-amber-700 font-bold pl-4">
                          +{service.keyHighlights.length - 3} more steps
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Price & Actions */}
              <div className="p-5 pt-0 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Package Price</span>
                  <span className="text-lg font-black text-amber-600">
                    {formatINR(service.price)}
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(service)}
                    className="p-2 rounded-xl text-slate-600 hover:text-amber-700 hover:bg-amber-50 border border-slate-200 transition-colors cursor-pointer"
                    title="Edit Service"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmId(service.id)}
                    className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 border border-slate-200 transition-colors cursor-pointer"
                    title="Delete Service"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL: CAPTURE CUSTOMER SERVICE (Customer Name, Phone, Service Opted, Vehicle, Completed Status) */}
      {isCaptureModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-xl bg-white rounded-3xl p-6 border border-slate-200 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 font-cinzel">
                  Capture Customer Service Appointment
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Record client name, phone number, vehicle, service opted & completion status
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCaptureModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCaptureServiceSubmit} className="space-y-4">
              {/* Selected Customer Verified Status Badge */}
              {selectedCustomerBadge && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-3.5 py-2 rounded-2xl text-xs flex items-center justify-between shadow-2xs animate-fadeIn">
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Database client selected: <strong>{selectedCustomerBadge}</strong> (Name & Phone populated)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCustomerBadge('');
                      setCaptureClientName('');
                      setCaptureClientPhone('');
                    }}
                    className="text-emerald-700 hover:text-emerald-900 text-[11px] font-bold underline cursor-pointer"
                  >
                    Clear / New
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Customer Full Name Field */}
                <div className="relative" ref={nameDropdownRef}>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700">
                      Customer Full Name <span className="text-red-500">*</span>
                    </label>
                    {captureClientName && matchingNameCustomers.length > 0 && isNameDropdownOpen && (
                      <span className="text-[10px] text-amber-600 font-bold flex items-center space-x-1">
                        <Search className="w-3 h-3 animate-pulse" />
                        <span>{matchingNameCustomers.length} match</span>
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={captureClientName}
                      onFocus={() => {
                        setIsNameDropdownOpen(true);
                        setIsPhoneDropdownOpen(false);
                      }}
                      onChange={(e) => {
                        setCaptureClientName(e.target.value);
                        setSelectedCustomerBadge('');
                        setIsNameDropdownOpen(true);
                      }}
                      placeholder="e.g. Vikramaditya Singhania"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-amber-500"
                    />
                    {captureClientName && (
                      <button
                        type="button"
                        onClick={() => {
                          setCaptureClientName('');
                          setIsNameDropdownOpen(false);
                          setSelectedCustomerBadge('');
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Name Match Dropdown */}
                  {isNameDropdownOpen && captureClientName.trim().length >= 2 && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden max-h-56 overflow-y-auto divide-y divide-slate-100 animate-fadeIn">
                      <div className="px-3 py-1.5 bg-amber-50/70 border-b border-amber-200/60 flex items-center justify-between text-[10px] font-bold text-amber-900 uppercase tracking-wider">
                        <span className="flex items-center space-x-1">
                          <Search className="w-3 h-3 text-amber-600" />
                          <span>Matching Clients ({matchingNameCustomers.length})</span>
                        </span>
                        <span className="text-[9px] text-slate-500 font-normal">Click to auto-fill</span>
                      </div>
                      {matchingNameCustomers.length > 0 ? (
                        matchingNameCustomers.map((cust, idx) => (
                          <div
                            key={cust.id || idx}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelectCustomer(cust);
                            }}
                            className="px-3.5 py-2 hover:bg-amber-50/80 cursor-pointer transition-colors flex items-center justify-between group"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 group-hover:text-amber-900 truncate">
                                {cust.name}
                              </p>
                              <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                                {cust.phone} {cust.vehicle && `• 🚗 ${cust.vehicle}`}
                              </p>
                            </div>
                            <span className="text-[10px] font-bold text-amber-700 bg-amber-100 group-hover:bg-amber-600 group-hover:text-white px-2 py-0.5 rounded-lg shrink-0 ml-2 transition-colors">
                              Select
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="p-2.5 text-center text-xs text-slate-500">
                          <p className="font-medium text-[11px]">No client found with this name</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Phone Number Field with Database Search Dropdown */}
                <div className="relative" ref={phoneDropdownRef}>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700">
                      Phone Number <span className="text-red-500">*</span>
                    </label>
                    {captureClientPhone && matchingPhoneCustomers.length > 0 && isPhoneDropdownOpen && (
                      <span className="text-[10px] text-amber-600 font-bold flex items-center space-x-1">
                        <Search className="w-3 h-3 animate-pulse" />
                        <span>{matchingPhoneCustomers.length} in database</span>
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type="tel"
                      required
                      value={captureClientPhone}
                      onFocus={() => {
                        setIsPhoneDropdownOpen(true);
                        setIsNameDropdownOpen(false);
                      }}
                      onChange={(e) => {
                        setCaptureClientPhone(e.target.value);
                        setSelectedCustomerBadge('');
                        setIsPhoneDropdownOpen(true);
                      }}
                      placeholder="+91 98201 44820"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-amber-500 font-mono"
                    />
                    {captureClientPhone && (
                      <button
                        type="button"
                        onClick={() => {
                          setCaptureClientPhone('');
                          setIsPhoneDropdownOpen(false);
                          setSelectedCustomerBadge('');
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Phone Match Dropdown List */}
                  {isPhoneDropdownOpen && captureClientPhone.trim().length >= 1 && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden max-h-56 overflow-y-auto divide-y divide-slate-100 animate-fadeIn">
                      <div className="px-3 py-1.5 bg-amber-50/70 border-b border-amber-200/60 flex items-center justify-between text-[10px] font-bold text-amber-900 uppercase tracking-wider">
                        <span className="flex items-center space-x-1">
                          <Search className="w-3 h-3 text-amber-600" />
                          <span>Matching Database ({matchingPhoneCustomers.length})</span>
                        </span>
                        <span className="text-[9px] text-slate-500 font-normal">Tap to auto-fill</span>
                      </div>

                      {matchingPhoneCustomers.length > 0 ? (
                        matchingPhoneCustomers.map((cust, idx) => (
                          <div
                            key={cust.id || idx}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelectCustomer(cust);
                            }}
                            className="px-3.5 py-2 hover:bg-amber-50/80 cursor-pointer transition-colors flex items-center justify-between group"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 group-hover:text-amber-900 truncate">
                                {cust.name || 'Unnamed VIP Client'}
                              </p>
                              <div className="flex items-center space-x-2 text-[11px] text-slate-500 font-mono mt-0.5">
                                <span className="font-extrabold text-slate-800 group-hover:text-amber-800">
                                  {cust.phone}
                                </span>
                                {cust.email && (
                                  <span className="text-slate-400 truncate text-[10px] font-sans">
                                    • {cust.email}
                                  </span>
                                )}
                                {cust.vehicle && (
                                  <span className="text-amber-700 font-medium truncate text-[10px] font-sans">
                                    • 🚗 {cust.vehicle}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="text-[10px] font-bold text-amber-700 bg-amber-100 group-hover:bg-amber-600 group-hover:text-white px-2.5 py-1 rounded-lg shrink-0 ml-2 transition-colors">
                              Select
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="p-3 text-center text-xs text-slate-500">
                          <p className="font-medium">No record matching "{captureClientPhone}"</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">New client profile will be created upon recording.</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Service Opted <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={captureServiceId || (services[0]?.id || '')}
                    onChange={(e) => setCaptureServiceId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({s.category === 'car-wash' ? 'Car Wash' : 'Detailing'} • {formatINR(s.price)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Vehicle (Make & Model)
                  </label>
                  <input
                    type="text"
                    value={captureVehicle}
                    onChange={(e) => setCaptureVehicle(e.target.value)}
                    placeholder="e.g. Porsche 911 GT3 (Shark Blue)"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Facility Hub / Showroom
                </label>
                <select
                  value={captureLocation}
                  onChange={(e) => setCaptureLocation(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  {allShowrooms.map((sh) => (
                    <option key={sh.id} value={sh.name}>
                      {sh.name} ({sh.city})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AdminCalendarPicker
                  value={captureDate}
                  onChange={setCaptureDate}
                  label="Appointment Date (IST)"
                />

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Time Slot
                  </label>
                  <select
                    value={captureTime}
                    onChange={(e) => setCaptureTime(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    {['09:30 AM', '11:00 AM', '01:30 PM', '03:30 PM', '05:00 PM'].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Service Completed Checkbox Status */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                <div className="space-y-0.5">
                  <p className="text-xs font-extrabold text-slate-900 flex items-center space-x-1.5">
                    <CheckCircle2 className={`w-4 h-4 ${captureIsCompleted ? 'text-emerald-600' : 'text-slate-400'}`} />
                    <span>Service Completed</span>
                  </p>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Check if the customer vehicle has already undergone service & inspection
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={captureIsCompleted}
                    onChange={(e) => setCaptureIsCompleted(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                </label>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Specific Requests / Condition Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={captureNotes}
                  onChange={(e) => setCaptureNotes(e.target.value)}
                  placeholder="e.g. Prioritize water spot removal, leather conditioning..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsCaptureModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={captureSubmitting}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center space-x-1.5 shadow-md transition-all cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{captureSubmitting ? 'Saving...' : 'Save Service Record'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-2xl bg-white rounded-3xl p-6 border border-slate-200 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 font-cinzel">
                  {editingService ? 'Edit AutoVault Luxury Service' : 'Create New Luxury Service'}
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Assign to Car Wash or Detailing with photos, process video & key highlights
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitService} className="space-y-4">
              {/* Category Assignment: Car Wash vs Detailing */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Assign Category *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCategory('car-wash')}
                    className={`py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 border transition-all cursor-pointer ${
                      category === 'car-wash'
                        ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <Droplets className="w-4 h-4" />
                    <span>Car Wash</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCategory('detailing')}
                    className={`py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 border transition-all cursor-pointer ${
                      category === 'detailing'
                        ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Detailing</span>
                  </button>
                </div>
              </div>

              {/* Title & Tagline */}
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                    Service Name / Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Ceramic Pro 9H Multi-Layer Shield / HyperFoam Touchless Wash"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                    Brief Tagline / Value Proposition
                  </label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="e.g. Permanent 9H ceramic glass matrix coating with 5-year warranty"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
                  />
                </div>
              </div>

              {/* Price & Duration */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                    Package Price (₹ INR) *
                  </label>
                  <input
                    type="number"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="e.g. 48000"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                    Estimated Duration *
                  </label>
                  <input
                    type="text"
                    required
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="e.g. 45 Mins, 4 Hours, 2 Days"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
                  />
                </div>
              </div>

              {/* Showroom Hub Mapping as Checkboxes */}
              <div className="space-y-2 p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                    Showroom Hub Mapping *
                  </label>
                  <span className="text-[10px] text-slate-500 font-semibold">Select showroom hubs (multi-select)</span>
                </div>

                <div className="space-y-1.5 pt-1">
                  {/* All Hubs Checkbox Option */}
                  <label
                    onClick={(e) => {
                      e.preventDefault();
                      handleToggleShowroom('all');
                    }}
                    className={`flex items-center space-x-3 p-2.5 rounded-xl border transition-all cursor-pointer ${
                      selectedShowroomIds.includes('all')
                        ? 'bg-amber-50/90 border-amber-500 text-slate-900 shadow-2xs ring-1 ring-amber-400/30'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      name="showroomMappingAll"
                      value="all"
                      checked={selectedShowroomIds.includes('all')}
                      onChange={() => handleToggleShowroom('all')}
                      className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 border-slate-300 cursor-pointer"
                    />
                    <div className="flex items-center space-x-1.5 flex-1 text-xs font-bold">
                      <span className="text-amber-600">📍</span>
                      <span>All AutoVault Hubs & Doorstep Concierge</span>
                    </div>
                  </label>

                  {/* Individual Showrooms Checkbox Options */}
                  {allShowrooms.map((s) => {
                    const isChecked = selectedShowroomIds.includes('all') || selectedShowroomIds.includes(s.id);
                    return (
                      <label
                        key={s.id}
                        onClick={(e) => {
                          e.preventDefault();
                          handleToggleShowroom(s.id);
                        }}
                        className={`flex items-center space-x-3 p-2.5 rounded-xl border transition-all cursor-pointer ${
                          isChecked
                            ? 'bg-amber-50/90 border-amber-500 text-slate-900 shadow-2xs ring-1 ring-amber-400/30'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          name={`showroomMapping_${s.id}`}
                          value={s.id}
                          checked={isChecked}
                          onChange={() => handleToggleShowroom(s.id)}
                          className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 border-slate-300 cursor-pointer"
                        />
                        <div className="flex items-center justify-between flex-1 text-xs font-medium">
                          <span className="font-bold text-slate-900">📍 {s.city} • {s.name}</span>
                          <span className="text-[10px] text-amber-800 font-extrabold uppercase bg-white px-2 py-0.5 rounded border border-amber-200 ml-2">
                            {s.city} Vault
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>

                <p className="text-[10px] text-slate-400 pt-1">
                  Select one or more showroom hubs where this package is offered, or select All AutoVault Hubs.
                </p>
              </div>

              {/* Media: Photo Upload from Device or Vault */}
              <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                    Service Cover Photo *
                  </label>
                  <span className="text-[10px] text-amber-800 font-bold">Upload from Device or Vault</span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <div className="w-full sm:w-28 h-18 rounded-xl overflow-hidden bg-slate-200 border border-slate-300 relative flex-shrink-0">
                    {photo ? (
                      <img src={photo} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                        No Photo
                      </div>
                    )}
                  </div>

                  <div className="flex-1 w-full space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <label className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center space-x-1.5 cursor-pointer shadow-xs transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload from Device</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoFileChange}
                          className="hidden"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => setIsVaultPhotoOpen(!isVaultPhotoOpen)}
                        className="px-3.5 py-2 rounded-xl bg-white hover:bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold flex items-center space-x-1.5 cursor-pointer shadow-2xs transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                        <span>Choose from Vault</span>
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-500">
                      Upload from Mac/device or choose high-res detailing photography from Vault.
                    </p>
                  </div>
                </div>

                {/* Vault Photo Drawer */}
                {isVaultPhotoOpen && (
                  <div className="p-3 bg-white rounded-xl border border-amber-200 space-y-2">
                    <p className="text-[10px] font-bold text-amber-950 uppercase tracking-wider">
                      AutoVault Curated Detailing & Wash Photography:
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {VAULT_SERVICE_PHOTOS.map((vp) => (
                        <div
                          key={vp.name}
                          onClick={() => {
                            setPhoto(vp.url);
                            setIsVaultPhotoOpen(false);
                          }}
                          className="group relative aspect-video rounded-xl overflow-hidden border border-slate-200 hover:border-amber-500 cursor-pointer transition-all shadow-2xs"
                        >
                          <img src={vp.url} alt={vp.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                          <div className="absolute bottom-1.5 left-1.5 right-1.5">
                            <p className="text-[9px] font-bold text-white truncate">{vp.name}</p>
                            <span className="text-[8px] font-extrabold text-amber-400 uppercase">{vp.tag}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Media: Video Walkthrough Upload from Device or Vault */}
              <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                    Process Video Walkthrough
                  </label>
                  <span className="text-[10px] text-amber-800 font-bold">Upload from Device or Vault</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {video ? (
                    <div className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-emerald-400 text-xs font-bold flex items-center space-x-1.5 shadow-xs flex-shrink-0">
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Video Attached</span>
                    </div>
                  ) : (
                    <div className="px-3.5 py-2 rounded-xl bg-slate-200 border border-slate-300 text-slate-500 text-xs font-bold flex items-center space-x-1.5 flex-shrink-0">
                      <Film className="w-3.5 h-3.5 text-slate-400" />
                      <span>No Video</span>
                    </div>
                  )}

                  <label className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center space-x-1.5 cursor-pointer shadow-xs transition-colors flex-shrink-0">
                    <Upload className="w-3.5 h-3.5 text-amber-400" />
                    <span>Upload Video from Device</span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleVideoFileChange}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setIsVaultVideoOpen(!isVaultVideoOpen)}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold flex items-center space-x-1.5 cursor-pointer shadow-2xs transition-colors flex-shrink-0"
                  >
                    <Film className="w-3.5 h-3.5 text-amber-600" />
                    <span>Choose Video from Vault</span>
                  </button>
                </div>

                <p className="text-[10px] text-slate-500">
                  Upload walkthrough video file from device or choose process video from Vault.
                </p>

                {/* Vault Video Drawer */}
                {isVaultVideoOpen && (
                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                    <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">
                      AutoVault Curated Process Walkthrough Videos:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {VAULT_SERVICE_VIDEOS.map((vv) => (
                        <button
                          key={vv.name}
                          type="button"
                          onClick={() => {
                            setVideo(vv.url);
                            setIsVaultVideoOpen(false);
                          }}
                          className="p-2.5 rounded-xl border border-slate-200 hover:border-amber-500 bg-slate-50 text-left cursor-pointer transition-all flex flex-col justify-between"
                        >
                          <div className="flex items-center space-x-1.5">
                            <Play className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                            <span className="text-xs font-bold text-slate-900 truncate">{vv.name}</span>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400 mt-1">{vv.duration}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Key Highlights: What Will Be Done */}
              <div className="space-y-2 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-bold text-slate-900 uppercase tracking-wider block">
                      Key Highlights • What Will Be Done
                    </label>
                    <p className="text-[10px] text-slate-500">
                      Step-by-step procedures shown to clients before booking
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddHighlight}
                    className="text-xs font-bold text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1 rounded-lg flex items-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Step</span>
                  </button>
                </div>

                <div className="space-y-2 pt-1">
                  {keyHighlights.map((highlight, idx) => (
                    <div key={idx} className="flex items-center space-x-2">
                      <span className="w-5 h-5 rounded-full bg-white border border-slate-300 text-[10px] font-bold text-slate-500 flex items-center justify-center flex-shrink-0">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        value={highlight}
                        onChange={(e) => handleHighlightChange(idx, e.target.value)}
                        placeholder={`e.g. Step ${idx + 1} detail...`}
                        className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-amber-500 font-medium"
                      />
                      {keyHighlights.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveHighlight(idx)}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-md transition-all cursor-pointer"
                >
                  {editingService ? 'Update Service' : 'Save & Publish Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 border border-slate-200 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900 font-cinzel">Delete Service Package?</h4>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to remove this service? It will no longer appear on customer mobile apps.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteService(deleteConfirmId)}
                className="py-2.5 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-700 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIDEO PREVIEW MODAL */}
      {activeVideoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-800 space-y-3 p-4">
            <div className="flex items-center justify-between text-white pb-2 border-b border-slate-800">
              <h4 className="text-xs font-bold font-cinzel">{activeVideoModal.title}</h4>
              <button
                type="button"
                onClick={() => setActiveVideoModal(null)}
                className="p-1 rounded-full text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-video bg-black rounded-2xl overflow-hidden">
              <video
                src={activeVideoModal.video}
                controls
                autoPlay
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      )}

      {/* CATEGORY HEADINGS EDIT MODAL */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-cinzel">Customize Category Headings & Subtitles</h3>
                <p className="text-xs text-slate-500 font-medium">Modify the banners displayed at the top of Car Wash and Detailing tabs</p>
              </div>
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-200/50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategories} className="p-6 space-y-6 overflow-y-auto">
              {/* Car Wash Category Text */}
              <div className="p-4 bg-amber-50/40 border border-amber-200 rounded-2xl space-y-3">
                <div className="flex items-center space-x-2 text-amber-800 font-bold text-xs">
                  <Droplets className="w-4 h-4 text-amber-600" />
                  <span>Car Wash Category Banner</span>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Banner Title</label>
                  <input
                    type="text"
                    value={editWashTitle}
                    onChange={(e) => setEditWashTitle(e.target.value)}
                    required
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Banner Subtitle / Description</label>
                  <textarea
                    rows={2}
                    value={editWashSubtitle}
                    onChange={(e) => setEditWashSubtitle(e.target.value)}
                    required
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-500 resize-none"
                  />
                </div>
              </div>

              {/* Detailing Category Text */}
              <div className="p-4 bg-blue-50/40 border border-blue-200 rounded-2xl space-y-3">
                <div className="flex items-center space-x-2 text-blue-900 font-bold text-xs">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span>Detailing Category Banner</span>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Banner Title</label>
                  <input
                    type="text"
                    value={editDetailingTitle}
                    onChange={(e) => setEditDetailingTitle(e.target.value)}
                    required
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Banner Subtitle / Description</label>
                  <textarea
                    rows={2}
                    value={editDetailingSubtitle}
                    onChange={(e) => setEditDetailingSubtitle(e.target.value)}
                    required
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-500 resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIGURE SLOT DURATIONS MODAL */}
      {isSlotConfigModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-xl bg-white rounded-3xl p-6 border border-slate-200 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center space-x-2.5">
                <SlidersHorizontal className="w-5 h-5 text-amber-600" />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 font-cinzel">
                    Configure Bay Slot Schedules & Operating Window
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Set facility hours & staff lunch break • Slots split per service package duration
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSlotConfigModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSlotConfig} className="space-y-4">
              {/* 1. FACILITY OPERATING HOURS */}
              <div className="p-4 bg-blue-50/60 rounded-2xl border border-blue-200 space-y-3">
                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-blue-700" />
                  <h4 className="text-xs font-extrabold text-blue-900 uppercase tracking-wider">
                    1. Facility Operating Window (Start & End Time)
                  </h4>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                      Facility Start Time
                    </label>
                    <select
                      value={slotConfig.operatingStartTime || slotConfig.washStartTime || '09:00 AM'}
                      onChange={(e) => setSlotConfig({ ...slotConfig, operatingStartTime: e.target.value, washStartTime: e.target.value })}
                      className="w-full bg-white border border-blue-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500 cursor-pointer"
                    >
                      {['07:00 AM', '08:00 AM', '08:30 AM', '09:00 AM', '09:30 AM', '10:00 AM'].map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                      Facility End Time
                    </label>
                    <select
                      value={slotConfig.operatingEndTime || slotConfig.washEndTime || '08:00 PM'}
                      onChange={(e) => setSlotConfig({ ...slotConfig, operatingEndTime: e.target.value, washEndTime: e.target.value })}
                      className="w-full bg-white border border-blue-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500 cursor-pointer"
                    >
                      {['05:00 PM', '06:00 PM', '06:30 PM', '07:00 PM', '07:30 PM', '08:00 PM', '08:30 PM', '09:00 PM', '10:00 PM'].map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* 2. STAFF LUNCH BREAK / PAUSE WINDOW */}
              <div className="p-4 bg-amber-50/70 rounded-2xl border border-amber-300 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center space-x-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={slotConfig.lunchBreakEnabled !== false}
                      onChange={(e) => setSlotConfig({ ...slotConfig, lunchBreakEnabled: e.target.checked })}
                      className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 cursor-pointer"
                    />
                    <span className="text-xs font-extrabold text-slate-900">
                      🍽️ Exclude Staff Lunch Break (Omit slots during this window)
                    </span>
                  </label>
                  {slotConfig.lunchBreakEnabled !== false && (
                    <span className="text-[10px] font-black uppercase text-amber-900 bg-amber-200/80 border border-amber-300 px-2 py-0.5 rounded-md">
                      {slotConfig.lunchStartTime || '01:00 PM'} - {slotConfig.lunchEndTime || '02:00 PM'}
                    </span>
                  )}
                </div>

                {slotConfig.lunchBreakEnabled !== false && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                        Lunch Break Start
                      </label>
                      <select
                        value={slotConfig.lunchStartTime || '01:00 PM'}
                        onChange={(e) => setSlotConfig({ ...slotConfig, lunchStartTime: e.target.value })}
                        className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 cursor-pointer"
                      >
                        {['12:00 PM', '12:30 PM', '01:00 PM', '01:30 PM', '02:00 PM'].map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                        Lunch Break End
                      </label>
                      <select
                        value={slotConfig.lunchEndTime || '02:00 PM'}
                        onChange={(e) => setSlotConfig({ ...slotConfig, lunchEndTime: e.target.value })}
                        className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 cursor-pointer"
                      >
                        {['01:00 PM', '01:30 PM', '02:00 PM', '02:30 PM', '03:00 PM'].map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
                <p className="text-[11px] text-amber-800 font-medium">
                  Slots falling within lunch hours are automatically removed from customer booking availability.
                </p>
              </div>

              {/* 3. DYNAMIC SERVICE DURATION BREAKDOWN */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                    3. Dynamic Slot Calculation (Per Service Duration)
                  </h4>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                  Each service calculates slots dynamically based on its configured duration. During customer booking, slots are sliced in that exact time step:
                </p>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 no-scrollbar">
                  {services.map(s => (
                    <div key={s.id} className="p-2 bg-white rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                      <div className="min-w-0 pr-2">
                        <p className="font-bold text-slate-900 truncate">{s.title}</p>
                        <p className="text-[10px] text-slate-500 font-mono">{s.category === 'car-wash' ? 'Car Wash' : 'Detailing'}</p>
                      </div>
                      <span className="text-[11px] font-extrabold font-mono text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg whitespace-nowrap">
                        {s.duration} / Slot
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsSlotConfigModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                >
                  Save Schedule & Lunch Break
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD FACILITY BAY MODAL */}
      {isAddBayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-extrabold text-slate-900 font-cinzel">
                Add New Facility Bay
              </h3>
              <button
                type="button"
                onClick={() => setIsAddBayModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddBay} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Bay Category</label>
                <select
                  value={newBayCategory}
                  onChange={(e) => {
                    setNewBayCategory(e.target.value);
                    setNewBayAssignedServiceId('all');
                  }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                >
                  <option value="car-wash">Car Wash & Cleaning Bay</option>
                  <option value="detailing">Detailing, PPF & Ceramic Bay</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Bay Name / Number</label>
                <input
                  type="text"
                  value={newBayName}
                  onChange={(e) => setNewBayName(e.target.value)}
                  placeholder="e.g. Wash Bay 5 or Detailing Studio 4"
                  required
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800"
                />
              </div>

              {/* Assigned Service Dropdown in Add Bay */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Assigned Service</label>
                <select
                  value={newBayAssignedServiceId}
                  onChange={(e) => setNewBayAssignedServiceId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                >
                  <option value="all">⚡ All {newBayCategory === 'car-wash' ? 'Car Wash' : 'Detailing'} Services</option>
                  {services
                    .filter(s => s.category === newBayCategory)
                    .map(s => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({s.duration})
                      </option>
                    ))}
                </select>
              </div>

              {/* Showroom Location Hub in Add Bay */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Assigned Showroom Hub Location</label>
                <select
                  value={newBayShowroomId}
                  onChange={(e) => setNewBayShowroomId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                >
                  {SHOWROOM_OPTIONS.map(opt => (
                    <option key={opt.id} value={opt.id}>{opt.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddBayModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                >
                  Add Bay
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
