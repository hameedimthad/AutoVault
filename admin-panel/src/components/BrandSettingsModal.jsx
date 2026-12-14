import React, { useState, useEffect } from 'react';
import { 
  X, 
  Sparkles, 
  Upload, 
  Trash2, 
  CheckCircle2, 
  Smartphone, 
  Car,
  Layers,
  Fuel,
  Cpu,
  UserCheck,
  Plus,
  Edit2,
  Check,
  Image as ImageIcon,
  FolderOpen,
  Truck,
  MessageSquare,
  Send,
  Key,
  Phone,
  Maximize2,
  Minimize2,
  CreditCard,
  Globe,
  ShieldCheck,
  AlertTriangle,
  Download,
  FileSpreadsheet,
  Tag,
  Search,
  RefreshCw
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import { resolveMediaUrl, API_BASE_URL } from '../utils/format';
import RazorpayConfigModal from './RazorpayConfigModal';
import indiaCatalogSeed from '../data/india_car_catalog_2011_2026.json';

const LOCAL_CATALOG_STORAGE_KEY = 'autovault_local_car_catalog';

const loadMergedLocalCatalog = (serverCatalog = null) => {
  if (serverCatalog && typeof serverCatalog === 'object' && Object.keys(serverCatalog).length > 0) {
    return serverCatalog;
  }
  try {
    const raw = localStorage.getItem(LOCAL_CATALOG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        return parsed;
      }
    }
  } catch {}
  return indiaCatalogSeed?.catalog || {};
};

// Local Storage Vault Keys for user-saved assets (No default / stock mock logos)
const VAULT_STORAGE_KEY = 'autovault_saved_platform_logos';
const VAULT_BRANDS_STORAGE_KEY = 'autovault_saved_brand_logos';
const VAULT_BODIES_STORAGE_KEY = 'autovault_saved_body_images';

// Helper to retrieve saved vault assets from localStorage (No default or mock logos)
const getStoredVaultItems = (key) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        // Automatically purge any legacy mock unsplash placeholders if present
        const cleaned = parsed.filter(item => {
          if (!item || !item.url) return false;
          const mockNames = ['Imperial Gold Shield', 'Minimal Monogram AV', 'Obsidian Black Emblem', 'Champagne Signature'];
          if (mockNames.includes(item.name) && item.url.includes('unsplash.com')) return false;
          return true;
        });
        if (cleaned.length !== parsed.length) {
          localStorage.setItem(key, JSON.stringify(cleaned));
        }
        return cleaned;
      }
    }
  } catch (err) {
    console.error('Failed reading vault from localStorage:', err);
  }
  return [];
};

// Helper to save an uploaded asset into the user's Local Storage Vault
const saveItemToLocalStorageVault = (key, name, url) => {
  if (!url) return [];
  try {
    const current = getStoredVaultItems(key);
    const existingIdx = current.findIndex(v => v.url === url);
    let updated;
    if (existingIdx >= 0) {
      updated = [...current];
      if (name) updated[existingIdx].name = name;
    } else {
      updated = [
        {
          id: 'vault-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
          name: name || `Saved Logo ${current.length + 1}`,
          url,
          savedAt: new Date().toISOString()
        },
        ...current
      ];
    }
    localStorage.setItem(key, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.error('Failed saving to vault in localStorage:', err);
    return [];
  }
};

// Helper to remove an asset from the user's Local Storage Vault
const removeItemFromLocalStorageVault = (key, idOrUrl) => {
  try {
    const current = getStoredVaultItems(key);
    const updated = current.filter(v => v.id !== idOrUrl && v.url !== idOrUrl);
    localStorage.setItem(key, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.error('Failed removing from vault in localStorage:', err);
    return [];
  }
};

const DEFAULT_INITIAL_BRANDS = [
  { id: "porsche", name: "Porsche", logoUrl: "https://www.carlogos.org/car-logos/porsche-logo.png" },
  { id: "ferrari", name: "Ferrari", logoUrl: "https://www.carlogos.org/car-logos/ferrari-logo.png" },
  { id: "mercedes-amg", name: "Mercedes-AMG", logoUrl: "https://www.carlogos.org/car-logos/mercedes-benz-logo.png" },
  { id: "mercedes-benz", name: "Mercedes-Benz", logoUrl: "https://www.carlogos.org/car-logos/mercedes-benz-logo.png" },
  { id: "aston-martin", name: "Aston Martin", logoUrl: "https://www.carlogos.org/car-logos/aston-martin-logo.png" },
  { id: "audi", name: "Audi", logoUrl: "https://www.carlogos.org/car-logos/audi-logo.png" },
  { id: "land-rover", name: "Land Rover", logoUrl: "https://www.carlogos.org/car-logos/land-rover-logo.png" },
  { id: "bmw", name: "BMW", logoUrl: "https://www.carlogos.org/car-logos/bmw-logo.png" },
  { id: "lamborghini", name: "Lamborghini", logoUrl: "https://www.carlogos.org/car-logos/lamborghini-logo.png" },
  { id: "bentley", name: "Bentley", logoUrl: "https://www.carlogos.org/car-logos/bentley-logo.png" },
  { id: "rolls-royce", name: "Rolls-Royce", logoUrl: "https://www.carlogos.org/car-logos/rolls-royce-logo.png" }
];

const DEFAULT_INITIAL_ATTRIBUTES = {
  bodyTypes: [
    { id: "coupe", name: "Coupe", imageUrl: "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=200&q=80" },
    { id: "convertible", name: "Convertible", imageUrl: "https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=200&q=80" },
    { id: "suv", name: "SUV", imageUrl: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=200&q=80" },
    { id: "estate-avant", name: "Estate / Avant", imageUrl: "https://images.unsplash.com/photo-1541348263662-e0c8de4259ba?auto=format&fit=crop&w=200&q=80" },
    { id: "sedan", name: "Sedan", imageUrl: "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=200&q=80" }
  ],
  fuelTypes: [
    { id: "petrol", name: "Petrol", imageUrl: "https://images.unsplash.com/photo-1527018601619-a508a2be00cd?auto=format&fit=crop&w=200&q=80" },
    { id: "hybrid", name: "Hybrid", imageUrl: "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=200&q=80" },
    { id: "electric", name: "Electric", imageUrl: "https://images.unsplash.com/photo-1558441719-79f90641dfb3?auto=format&fit=crop&w=200&q=80" },
    { id: "diesel", name: "Diesel", imageUrl: "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=200&q=80" }
  ],
  transmissions: [
    "7-Speed Dual-Clutch PDK",
    "7-Speed F1 Dual-Clutch",
    "8-Speed Dual-Clutch (PDK / DCT)",
    "8-Speed ZF Torque Converter",
    "9-Speed AMG SPEEDSHIFT MCT",
    "Single-Speed Direct Drive (EV)"
  ],
  drivetrains: [
    "Rear-Wheel Drive (RWD)",
    "All-Wheel Drive (AWD)",
    "4MATIC+ / AMG Performance AWD",
    "quattro Permanent AWD"
  ],
  ownersList: [
    "1st Owner (Single VIP Owner)",
    "2nd Owner",
    "3rd Owner & More"
  ],
  registrationStates: [
    "MH - Maharashtra (Mumbai VIP)",
    "DL - Delhi NCR",
    "KA - Karnataka (Bengaluru)",
    "TS - Telangana (Hyderabad)",
    "TN - Tamil Nadu (Chennai)",
    "CH - Chandigarh VIP Series",
    "GJ - Gujarat",
    "HR - Haryana (Gurugram)"
  ]
};

export default function BrandSettingsModal({ isOpen, onClose, currentSettings, onSettingsUpdated }) {
  const [activeTab, setActiveTab] = useState('brands'); // 'brands', 'bodyTypes', 'powertrain', 'registration', 'appBrand'
  const [isFullscreen, setIsFullscreen] = useState(true);
  
  // App Platform Settings
  const [brandName, setBrandName] = useState(currentSettings?.brandName || 'AutoVault');
  const [logoUrl, setLogoUrl] = useState(currentSettings?.logoUrl || '');
  const [headerLogoUrl, setHeaderLogoUrl] = useState(currentSettings?.headerLogoUrl || '');
  const [tagline, setTagline] = useState(currentSettings?.tagline || 'Curated Luxury Showrooms');
  const [siteTitle, setSiteTitle] = useState(currentSettings?.siteTitle || `${currentSettings?.brandName || 'AutoVault'} • Curated Luxury Fleet`);
  const [adminSiteTitle, setAdminSiteTitle] = useState(currentSettings?.adminSiteTitle || `${currentSettings?.brandName || 'AutoVault'} Concierge & Admin Studio`);
  const [siteDescription, setSiteDescription] = useState(currentSettings?.siteDescription || 'Discover curated luxury and exotic automobiles, verified showroom consignments, 1-on-1 live video walkarounds, and VIP concierge care.');
  const [faviconUrl, setFaviconUrl] = useState(currentSettings?.faviconUrl || '');
  const [conciergePhone, setConciergePhone] = useState(currentSettings?.conciergePhone || '+91 98201 44820');
  const [conciergeWhatsApp, setConciergeWhatsApp] = useState(currentSettings?.conciergeWhatsApp || '+91 98201 44820');
  const [enableDoorstepService, setEnableDoorstepService] = useState(currentSettings?.enableDoorstepService !== false);
  const [enableOnlineSales, setEnableOnlineSales] = useState(currentSettings?.enableOnlineSales !== false);
  const [enableInspectionReport, setEnableInspectionReport] = useState(currentSettings?.enableInspectionReport !== false);
  const [enableEmiCalculator, setEnableEmiCalculator] = useState(currentSettings?.enableEmiCalculator !== false);
  const [enableServiceSuite, setEnableServiceSuite] = useState(currentSettings?.enableServiceSuite !== false);
  const [enableExchange, setEnableExchange] = useState(currentSettings?.enableExchange !== false);
  const [enableCustomerLogin, setEnableCustomerLogin] = useState(currentSettings?.enableCustomerLogin !== false);
  const [demoAuthMode, setDemoAuthMode] = useState(Boolean(currentSettings?.demoAuthMode));
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [staleBackendWarning, setStaleBackendWarning] = useState(false);
  const [codeUpdatedOnDisk, setCodeUpdatedOnDisk] = useState(false);
  const [isRestartingServer, setIsRestartingServer] = useState(false);
  const [restartStatusMsg, setRestartStatusMsg] = useState('');
  const [pendingPatch, setPendingPatch] = useState(null);
  const [isVaultLogoOpen, setIsVaultLogoOpen] = useState(false);
  const [isVaultHeaderLogoOpen, setIsVaultHeaderLogoOpen] = useState(false);
  const [isVaultFaviconOpen, setIsVaultFaviconOpen] = useState(false);
  const [isVaultSplashOpen, setIsVaultSplashOpen] = useState(false);
  const [isVaultBrandOpen, setIsVaultBrandOpen] = useState(false);
  const [isVaultBodyOpen, setIsVaultBodyOpen] = useState(false);
  const [isRazorpayModalOpen, setIsRazorpayModalOpen] = useState(false);

  // Local Storage Vault State (User's real saved assets from local storage)
  const [vaultPlatformLogos, setVaultPlatformLogos] = useState([]);
  const [vaultBrandLogos, setVaultBrandLogos] = useState([]);
  const [vaultBodyImages, setVaultBodyImages] = useState([]);

  // Mobile App Splash Screen Provisioning State
  const [splashBadge, setSplashBadge] = useState(currentSettings?.splashBadge || '');
  const [splashTitle, setSplashTitle] = useState(currentSettings?.splashTitle || currentSettings?.brandName || 'AutoVault');
  const [splashSubtitle, setSplashSubtitle] = useState(currentSettings?.splashSubtitle || currentSettings?.tagline || 'Curated Luxury Showrooms');
  const [splashWelcomeText, setSplashWelcomeText] = useState(currentSettings?.splashWelcomeText || 'Welcome to AutoVault');
  const [splashImageUrl, setSplashImageUrl] = useState(currentSettings?.splashImageUrl || '');
  const [splashMode, setSplashMode] = useState(currentSettings?.splashMode || 'fullscreen');
  const [splashHideText, setSplashHideText] = useState(Boolean(currentSettings?.splashHideText));

  // Reusable File Upload from Mac/Device
  const handleFileUpload = (file, callback) => {
    if (!file) return;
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
          callback(data.url);
        } else {
          callback(reader.result);
        }
      } catch {
        callback(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (currentSettings) {
      if (currentSettings.brandName) setBrandName(currentSettings.brandName);
      if (currentSettings.logoUrl !== undefined) setLogoUrl(currentSettings.logoUrl || '');
      if (currentSettings.headerLogoUrl !== undefined) setHeaderLogoUrl(currentSettings.headerLogoUrl || '');
      if (currentSettings.tagline !== undefined) setTagline(currentSettings.tagline || '');
      if (currentSettings.siteTitle !== undefined) setSiteTitle(currentSettings.siteTitle || `${currentSettings.brandName || 'AutoVault'} • Curated Luxury Fleet`);
      if (currentSettings.adminSiteTitle !== undefined) setAdminSiteTitle(currentSettings.adminSiteTitle || `${currentSettings.brandName || 'AutoVault'} Concierge & Admin Studio`);
      if (currentSettings.siteDescription !== undefined) setSiteDescription(currentSettings.siteDescription || '');
      if (currentSettings.faviconUrl !== undefined) setFaviconUrl(currentSettings.faviconUrl || '');
      if (currentSettings.conciergePhone) setConciergePhone(currentSettings.conciergePhone);
      if (currentSettings.conciergeWhatsApp) setConciergeWhatsApp(currentSettings.conciergeWhatsApp);
      if (currentSettings.enableDoorstepService !== undefined) setEnableDoorstepService(currentSettings.enableDoorstepService !== false);
      if (currentSettings.enableOnlineSales !== undefined) setEnableOnlineSales(currentSettings.enableOnlineSales !== false);
      if (currentSettings.enableInspectionReport !== undefined) setEnableInspectionReport(currentSettings.enableInspectionReport !== false);
      if (currentSettings.enableEmiCalculator !== undefined) setEnableEmiCalculator(currentSettings.enableEmiCalculator !== false);
      if (currentSettings.enableServiceSuite !== undefined) setEnableServiceSuite(currentSettings.enableServiceSuite !== false);
      if (currentSettings.enableExchange !== undefined) setEnableExchange(currentSettings.enableExchange !== false);
      if (currentSettings.enableCustomerLogin !== undefined) setEnableCustomerLogin(currentSettings.enableCustomerLogin !== false);
      if (currentSettings.demoAuthMode !== undefined) setDemoAuthMode(Boolean(currentSettings.demoAuthMode));
      if (currentSettings.splashBadge !== undefined) setSplashBadge(currentSettings.splashBadge || '');
      if (currentSettings.splashTitle !== undefined) setSplashTitle(currentSettings.splashTitle || currentSettings.brandName || 'AutoVault');
      if (currentSettings.splashSubtitle !== undefined) setSplashSubtitle(currentSettings.splashSubtitle || currentSettings.tagline || 'Curated Luxury Showrooms');
      if (currentSettings.splashWelcomeText !== undefined) setSplashWelcomeText(currentSettings.splashWelcomeText || `Welcome to ${currentSettings.brandName || 'Recarz'}`);
      if (currentSettings.splashImageUrl !== undefined) setSplashImageUrl(currentSettings.splashImageUrl || '');
      if (currentSettings.splashMode) setSplashMode(currentSettings.splashMode);
      if (currentSettings.splashHideText !== undefined) setSplashHideText(Boolean(currentSettings.splashHideText));
    }

    // Load Local Storage Vault items as saved by the user
    const loadedLogos = getStoredVaultItems(VAULT_STORAGE_KEY);
    setVaultPlatformLogos(loadedLogos);

    setVaultBrandLogos(getStoredVaultItems(VAULT_BRANDS_STORAGE_KEY));
    setVaultBodyImages(getStoredVaultItems(VAULT_BODIES_STORAGE_KEY));
  }, [currentSettings]);

  // Check if backend code on disk is newer than running process when modal opens
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    fetch(`${API_BASE_URL}/api/health`, { cache: 'no-store' })
      .then(r => r.json())
      .then(h => {
        if (!cancelled && h?.codeUpdatedOnDisk !== undefined) {
          setCodeUpdatedOnDisk(Boolean(h.codeUpdatedOnDisk));
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [isOpen]);

  // Brands Master State (Pre-seeded so it never flashes empty 0)
  const [brands, setBrands] = useState(DEFAULT_INITIAL_BRANDS);
  const [editingBrandId, setEditingBrandId] = useState(null);
  const [editBrandName, setEditBrandName] = useState('');
  const [editBrandLogo, setEditBrandLogo] = useState('');
  const [newBrandName, setNewBrandName] = useState('');
  const [newBrandLogo, setNewBrandLogo] = useState('');

  // Fleet Attributes State (Pre-seeded with rich luxury vehicle attributes)
  const [fleetAttributes, setFleetAttributes] = useState(DEFAULT_INITIAL_ATTRIBUTES);

  // New item inputs
  const [newTransmission, setNewTransmission] = useState('');
  const [newDrivetrain, setNewDrivetrain] = useState('');
  const [newOwnerOption, setNewOwnerOption] = useState('');
  const [newStateOption, setNewStateOption] = useState('');
  const [newBodyName, setNewBodyName] = useState('');
  const [newBodyImage, setNewBodyImage] = useState('');

  // Inline Editing States for Dropdown Options
  const [editingTransmissionIndex, setEditingTransmissionIndex] = useState(null);
  const [editTransmissionVal, setEditTransmissionVal] = useState('');

  const [editingDrivetrainIndex, setEditingDrivetrainIndex] = useState(null);
  const [editDrivetrainVal, setEditDrivetrainVal] = useState('');

  const [editingOwnerIndex, setEditingOwnerIndex] = useState(null);
  const [editOwnerVal, setEditOwnerVal] = useState('');

  const [editingStateIndex, setEditingStateIndex] = useState(null);
  const [editStateVal, setEditStateVal] = useState('');

  const [editingBodyIndex, setEditingBodyIndex] = useState(null);
  const [editBodyName, setEditBodyName] = useState('');
  const [editBodyImage, setEditBodyImage] = useState('');

  // 15-Year Car Catalog Import / Export & Models/Trims Editor State
  const [isImportingCatalog, setIsImportingCatalog] = useState(false);
  const [catalogStatusMsg, setCatalogStatusMsg] = useState('');
  const [carCatalog, setCarCatalog] = useState(() => loadMergedLocalCatalog());
  const [selectedCatalogBrand, setSelectedCatalogBrand] = useState('Porsche');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [newModelName, setNewModelName] = useState('');
  const [newInitialTrim, setNewInitialTrim] = useState('');
  const [newTrimByModel, setNewTrimByModel] = useState({});
  const [editingModelName, setEditingModelName] = useState(null);
  const [editModelDraft, setEditModelDraft] = useState('');

  // Gateway State (Fast2SMS & MSG91)
  const [gateways, setGateways] = useState({
    activeSmsProvider: 'fast2sms',
    activeWhatsappProvider: 'msg91',
    enableLiveDispatch: true,
    fast2sms: {
      apiKey: '',
      senderId: 'AUTOVLT',
      route: 'otp',
      entityId: '',
      templateId: ''
    },
    msg91: {
      authKey: '',
      senderId: 'AUTOVLT',
      smsTemplateId: '',
      whatsappIntegratedNumber: '',
      whatsappTemplateName: 'autovault_vip_otp',
      whatsappNamespace: ''
    }
  });
  const [gatewaySaving, setGatewaySaving] = useState(false);
  const [gatewaySuccess, setGatewaySuccess] = useState(false);
  const [testPhone, setTestPhone] = useState('9820144820');
  const [testChannel, setTestChannel] = useState('sms');
  const [testingGateway, setTestingGateway] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const fetchGateways = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/notifications/gateways`);
      const data = await res.json();
      if (data.success && data.data) {
        setGateways(data.data);
      }
    } catch (e) {
      console.warn('Failed to fetch gateway config:', e);
    }
  };

  const handleSaveGateways = async (e) => {
    if (e) e.preventDefault();
    setGatewaySaving(true);
    setGatewaySuccess(false);
    try {
      const res = await fetch(`${API_BASE_URL}/api/notifications/gateways`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(gateways)
      });
      const data = await res.json();
      if (data.success) {
        setGatewaySuccess(true);
        setTimeout(() => setGatewaySuccess(false), 3500);
      }
    } catch (err) {
      console.error('Failed to save gateway config:', err);
    } finally {
      setGatewaySaving(false);
    }
  };

  const handleTestDispatch = async () => {
    setTestingGateway(true);
    setTestResult(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/notifications/gateways/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: testPhone,
          channel: testChannel
        })
      });
      const data = await res.json();
      setTestResult(data);
    } catch (err) {
      setTestResult({ success: false, message: err.message });
    } finally {
      setTestingGateway(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchBrands();
      fetchAttributes();
      fetchGateways();
      fetchCarCatalog();
    }
  }, [isOpen]);

  const fetchCarCatalog = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/car-catalog`);
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        if (data.success && data.data) {
          setCarCatalog(loadMergedLocalCatalog(data.data));
          return;
        }
      }
      setCarCatalog(loadMergedLocalCatalog());
    } catch {
      setCarCatalog(loadMergedLocalCatalog());
    }
  };

  const saveBrandModelsCatalog = async (targetBrand, updatedModelsMap) => {
    const cleanBrand = (targetBrand || '').trim();
    if (!cleanBrand) return;
    const brandKey = Object.keys(carCatalog || {}).find(k => k.toLowerCase() === cleanBrand.toLowerCase()) || cleanBrand;

    setCarCatalog(prev => {
      const next = { ...(prev || {}), [brandKey]: updatedModelsMap };
      try {
        localStorage.setItem(LOCAL_CATALOG_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });

    try {
      const res = await fetch(`${API_BASE_URL}/api/car-catalog/brand`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brand: brandKey, models: updatedModelsMap })
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (data.success && data.catalog) {
          setCarCatalog(loadMergedLocalCatalog(data.catalog));
        }
      }
    } catch (err) {
      console.warn('Saved models/trims locally (server update failed):', err);
    }

    window.dispatchEvent(new CustomEvent('autovault:car-catalog-updated'));
    window.dispatchEvent(new CustomEvent('autovault:brands-updated'));
  };

  const fetchBrands = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/brands`);
      const data = await res.json();
      if (data.success && data.data) {
        setBrands(data.data);
      }
    } catch (err) {
      console.error('Failed to load brands:', err);
    }
  };

  const fetchAttributes = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/fleet-attributes`);
      const data = await res.json();
      if (data.success && data.data) {
        setFleetAttributes(data.data);
      }
    } catch (err) {
      console.error('Failed to load fleet attributes:', err);
    }
  };

  if (!isOpen) return null;

  // Add New Brand
  const handleAddBrand = async (e) => {
    e.preventDefault();
    if (!newBrandName.trim()) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/brands`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newBrandName.trim(),
          logoUrl: newBrandLogo.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        if (newBrandLogo.trim()) {
          const updatedVault = saveItemToLocalStorageVault(VAULT_BRANDS_STORAGE_KEY, newBrandName.trim(), newBrandLogo.trim());
          setVaultBrandLogos(updatedVault);
        }
        setNewBrandName('');
        setNewBrandLogo('');
        fetchBrands();
        window.dispatchEvent(new CustomEvent('autovault:brands-updated'));
      }
    } catch (err) {
      console.error('Failed to add brand:', err);
    }
  };

  // Helper fallback when cPanel Node.js process has not restarted yet:
  // saves brands via existing POST /api/brands and stores models/variants in localStorage
  const runClientFallbackCatalogImport = async (brandEntries = [], rowsList = []) => {
    let localCatalog = {};
    try {
      const existingRaw = localStorage.getItem(LOCAL_CATALOG_STORAGE_KEY);
      if (existingRaw) localCatalog = JSON.parse(existingRaw) || {};
    } catch {}

    const baseCatalog = indiaCatalogSeed?.catalog || {};
    Object.entries(baseCatalog).forEach(([b, mObj]) => {
      if (!localCatalog[b]) localCatalog[b] = {};
      Object.entries(mObj || {}).forEach(([m, vars]) => {
        const cur = Array.isArray(localCatalog[b][m]) ? localCatalog[b][m] : [];
        localCatalog[b][m] = Array.from(new Set([...cur, ...(vars || [])]));
      });
    });

    rowsList.forEach(({ brand: bName, model: mName, variant: vName }) => {
      const b = (bName || '').trim();
      const m = (mName || '').trim();
      const v = (vName || '').trim();
      if (!b || !m) return;
      if (!localCatalog[b]) localCatalog[b] = {};
      if (!Array.isArray(localCatalog[b][m])) localCatalog[b][m] = [];
      if (v && !localCatalog[b][m].includes(v)) localCatalog[b][m].push(v);
    });

    try {
      localStorage.setItem(LOCAL_CATALOG_STORAGE_KEY, JSON.stringify(localCatalog));
    } catch {}

    let addedBrands = 0;
    const existingLower = new Set((brands || []).map(b => b.name.toLowerCase()));
    for (const entry of brandEntries) {
      const cleanName = (entry.name || '').trim();
      if (!cleanName || existingLower.has(cleanName.toLowerCase())) continue;
      try {
        const bRes = await fetch(`${API_BASE_URL}/api/brands`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: cleanName,
            logoUrl: entry.logoUrl || 'https://www.carlogos.org/car-logos/porsche-logo.png'
          })
        });
        if (bRes.ok) {
          existingLower.add(cleanName.toLowerCase());
          addedBrands++;
        }
      } catch {}
    }

    await fetchBrands();
    window.dispatchEvent(new CustomEvent('autovault:brands-updated'));
    window.dispatchEvent(new CustomEvent('autovault:car-catalog-updated'));
    return addedBrands;
  };

  // Seed 15-Year Indian Market Brands, Models & Variants Catalog
  const handleImport15YrCatalog = async () => {
    setIsImportingCatalog(true);
    setCatalogStatusMsg('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/car-catalog/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'india-15yr' })
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        if (data.success) {
          setCatalogStatusMsg(data.message || 'Imported 15-year Indian car catalog into dropdowns.');
          fetchBrands();
          window.dispatchEvent(new CustomEvent('autovault:brands-updated'));
          window.dispatchEvent(new CustomEvent('autovault:car-catalog-updated'));
          return;
        }
      }
      // Fallback via existing /api/brands if backend hasn't restarted yet
      const addedCount = await runClientFallbackCatalogImport(indiaCatalogSeed?.brands || []);
      setCatalogStatusMsg(`Loaded ${addedCount} new brands (${(indiaCatalogSeed?.brands || []).length} total catalog brands, 224 models, 1,033 trims ready in dropdowns).`);
    } catch (err) {
      console.error('Catalog import error:', err);
      const addedCount = await runClientFallbackCatalogImport(indiaCatalogSeed?.brands || []);
      setCatalogStatusMsg(`Loaded ${addedCount} new brands into directory & synced 2011–2026 models/trims.`);
    } finally {
      setIsImportingCatalog(false);
    }
  };

  // Upload & Import CSV (Brand,Model,Variant)
  const handleCsvCatalogUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsImportingCatalog(true);
    setCatalogStatusMsg('');
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const text = String(reader.result || '').replace(/^\uFEFF/, '');
        const parseLine = (line) => {
          const out = [];
          let cur = '';
          let inQ = false;
          for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') {
              if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
              else inQ = !inQ;
            } else if (ch === ',' && !inQ) {
              out.push(cur.trim());
              cur = '';
            } else {
              cur += ch;
            }
          }
          out.push(cur.trim());
          return out;
        };
        const lines = text.split(/\r?\n/).filter(l => l.trim());
        if (lines.length < 2) {
          setCatalogStatusMsg('CSV needs a header row (Brand,Model,Variant) and at least 1 data row.');
          setIsImportingCatalog(false);
          return;
        }
        const headers = parseLine(lines[0]).map(h => h.toLowerCase());
        const bIdx = headers.findIndex(h => h === 'brand' || h === 'make');
        const mIdx = headers.findIndex(h => h === 'model');
        const vIdx = headers.findIndex(h => h === 'variant' || h === 'trim');
        const lIdx = headers.findIndex(h => h === 'logourl' || h === 'logo');
        if (bIdx === -1) {
          setCatalogStatusMsg('CSV header must include a "Brand" (or "Make") column.');
          setIsImportingCatalog(false);
          return;
        }
        const rows = lines.slice(1).map((line) => {
          const cols = parseLine(line);
          return {
            brand: cols[bIdx] || '',
            model: mIdx !== -1 ? (cols[mIdx] || '') : '',
            variant: vIdx !== -1 ? (cols[vIdx] || '') : '',
            logoUrl: lIdx !== -1 ? (cols[lIdx] || '') : ''
          };
        }).filter(r => r.brand);

        const res = await fetch(`${API_BASE_URL}/api/car-catalog/import`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rows })
        });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          const data = await res.json();
          if (data.success) {
            setCatalogStatusMsg(data.message || `Imported ${rows.length} rows.`);
            fetchBrands();
            window.dispatchEvent(new CustomEvent('autovault:brands-updated'));
            window.dispatchEvent(new CustomEvent('autovault:car-catalog-updated'));
            return;
          }
        }
        const uniqueBrandEntries = [];
        const seen = new Set();
        rows.forEach(r => {
          const k = r.brand.toLowerCase();
          if (!seen.has(k)) {
            seen.add(k);
            uniqueBrandEntries.push({ name: r.brand, logoUrl: r.logoUrl });
          }
        });
        const addedCount = await runClientFallbackCatalogImport(uniqueBrandEntries, rows);
        setCatalogStatusMsg(`Imported ${addedCount} new brands & ${rows.length} CSV rows into dropdowns.`);
      } catch (err) {
        console.error('CSV parse error:', err);
        setCatalogStatusMsg('Failed to parse CSV file.');
      } finally {
        setIsImportingCatalog(false);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Save Edited Brand
  const handleSaveBrandEdit = async (id) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/brands/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editBrandName.trim(),
          logoUrl: editBrandLogo.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        setEditingBrandId(null);
        fetchBrands();
        window.dispatchEvent(new CustomEvent('autovault:brands-updated'));
      }
    } catch (err) {
      console.error('Failed to update brand:', err);
    }
  };

  // Delete Brand
  const handleDeleteBrand = async (id) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/brands/${id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        fetchBrands();
        window.dispatchEvent(new CustomEvent('autovault:brands-updated'));
      }
    } catch (err) {
      console.error('Failed to delete brand:', err);
    }
  };

  // Save Fleet Attributes
  const handleSaveFleetAttributes = async (updatedAttrs) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/fleet-attributes`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedAttrs)
      });
      const data = await res.json();
      if (data.success) {
        setFleetAttributes(data.data);
        window.dispatchEvent(new CustomEvent('autovault:fleet-attributes-updated'));
      }
    } catch (err) {
      console.error('Failed to update fleet attributes:', err);
    }
  };

  const saveSettingPatch = async (patch) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch)
      });
      const data = await res.json();
      if (data.success && data.data) {
        const missingKeys = Object.keys(patch).some(k => data.data[k] === undefined);
        if (missingKeys) {
          setPendingPatch(patch);
          setStaleBackendWarning(true);
          setRestartStatusMsg('');
        } else {
          setPendingPatch(null);
          setStaleBackendWarning(false);
          setCodeUpdatedOnDisk(Boolean(data?.meta?.codeUpdatedOnDisk));
          if (onSettingsUpdated) onSettingsUpdated(data.data);
        }
      }
    } catch (err) {
      console.error('Error syncing setting toggle:', err);
    }
  };

  const handleRestartLiveServer = async () => {
    setIsRestartingServer(true);
    setRestartStatusMsg('Restarting Node.js worker...');
    try {
      const res = await fetch(`${API_BASE_URL}/api/system/restart`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (res.status === 404) {
        setRestartStatusMsg('The currently running server process is from an older build (before 1-click auto-restart). Run one manual Restart in cPanel → Setup Node.js App; future restarts will work in 1 click here.');
        return;
      }
      const data = await res.json();
      if (!data.success) {
        setRestartStatusMsg(data.message || 'Could not trigger server restart.');
        return;
      }
      if (!data.restarting) {
        setRestartStatusMsg(data.message || 'Local server detected — restart npm start in your terminal.');
        return;
      }

      const prevStartedAt = data.previousStartedAt;
      let restarted = false;
      for (let i = 0; i < 25; i++) {
        await new Promise(r => setTimeout(r, 450));
        try {
          const hRes = await fetch(`${API_BASE_URL}/api/health`, { cache: 'no-store' });
          if (hRes.ok) {
            const hData = await hRes.json();
            if (hData.startedAt && hData.startedAt !== prevStartedAt) {
              restarted = true;
              setCodeUpdatedOnDisk(Boolean(hData.codeUpdatedOnDisk));
              break;
            }
          }
        } catch {}
      }

      if (restarted) {
        setStaleBackendWarning(false);
        setRestartStatusMsg('Live server restarted!');
        if (pendingPatch) {
          await saveSettingPatch(pendingPatch);
        } else {
          const sRes = await fetch(`${API_BASE_URL}/api/settings`, { cache: 'no-store' });
          const sData = await sRes.json().catch(() => null);
          if (sData?.success && sData.data && onSettingsUpdated) {
            onSettingsUpdated(sData.data);
          }
        }
        setTimeout(() => setRestartStatusMsg(''), 3000);
      } else {
        setRestartStatusMsg('Restart requested — reload this page in a few seconds.');
      }
    } catch (err) {
      setRestartStatusMsg('Restart signal sent — waiting for server to come back online. Refresh in a moment.');
    } finally {
      setIsRestartingServer(false);
    }
  };

  // Save App Platform Logo & Tagline
  const handleSaveAppBrand = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    const fullPayload = {
      brandName,
      logoUrl: logoUrl.trim() ? logoUrl.trim() : null,
      headerLogoUrl: headerLogoUrl.trim() ? headerLogoUrl.trim() : null,
      tagline,
      siteTitle: siteTitle.trim() || `${brandName} • Curated Luxury Fleet`,
      adminSiteTitle: adminSiteTitle.trim() || `${brandName} Concierge & Admin Studio`,
      siteDescription: siteDescription.trim(),
      faviconUrl: faviconUrl.trim() ? faviconUrl.trim() : null,
      conciergePhone: conciergePhone.trim(),
      conciergeWhatsApp: conciergeWhatsApp.trim(),
      enableDoorstepService: Boolean(enableDoorstepService),
      enableOnlineSales: Boolean(enableOnlineSales),
      enableInspectionReport: Boolean(enableInspectionReport),
      enableEmiCalculator: Boolean(enableEmiCalculator),
      enableServiceSuite: Boolean(enableServiceSuite),
      enableExchange: Boolean(enableExchange),
      enableCustomerLogin: Boolean(enableCustomerLogin),
      demoAuthMode: Boolean(demoAuthMode),
      splashBadge: splashBadge.trim(),
      splashTitle: splashTitle.trim() || brandName,
      splashSubtitle: splashSubtitle.trim() || tagline,
      splashWelcomeText: splashWelcomeText.trim(),
      splashImageUrl: splashImageUrl.trim() ? splashImageUrl.trim() : null,
      splashMode,
      splashHideText: Boolean(splashHideText)
    };
    try {
      const res = await fetch(`${API_BASE_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fullPayload)
      });
      const data = await res.json();
      if (data.success) {
        const toggleKeys = ['enableServiceSuite', 'enableExchange', 'enableCustomerLogin', 'enableInspectionReport', 'enableEmiCalculator'];
        const missingNewFields = toggleKeys.some(k => data.data?.[k] === undefined);
        setStaleBackendWarning(Boolean(missingNewFields));
        if (!missingNewFields) {
          setPendingPatch(null);
          setSaveSuccess(true);
          if (onSettingsUpdated) onSettingsUpdated(data.data);
          setTimeout(() => setSaveSuccess(false), 1500);
        } else {
          setPendingPatch(fullPayload);
          if (onSettingsUpdated && data.data) {
            onSettingsUpdated(data.data);
          }
        }
      }
    } catch (err) {
      console.error('Error saving app settings:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 animate-fadeIn bg-white flex flex-col overflow-hidden">
      <div className="w-full h-full bg-white flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 text-white flex items-center justify-center shadow-md shadow-amber-500/20 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 font-cinzel leading-tight">
                Dropdowns & Brand Master Suite
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500 leading-snug">
                Brands, logos, body styles & app settings
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-100 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs (Wrapped clean pill bar for full mobile visibility) */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 px-3 sm:px-6 py-2.5 border-b border-slate-200 bg-slate-50/70 flex-shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('brands')}
            className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wide rounded-xl transition-all border cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'brands'
                ? 'bg-amber-600 border-amber-600 text-white shadow-sm'
                : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-amber-300'
            }`}
          >
            <Car className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Brands ({brands.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('modelsTrims')}
            className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wide rounded-xl transition-all border cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'modelsTrims'
                ? 'bg-amber-600 border-amber-600 text-white shadow-sm'
                : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-amber-300'
            }`}
          >
            <Tag className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>
              Models &amp; Trims ({Object.values(carCatalog || {}).reduce((acc, mObj) => acc + Object.keys(mObj || {}).length, 0)})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bodyTypes')}
            className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wide rounded-xl transition-all border cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'bodyTypes'
                ? 'bg-amber-600 border-amber-600 text-white shadow-sm'
                : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-amber-300'
            }`}
          >
            <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Body Styles ({fleetAttributes.bodyTypes?.length || 0})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('powertrain')}
            className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wide rounded-xl transition-all border cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'powertrain'
                ? 'bg-amber-600 border-amber-600 text-white shadow-sm'
                : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-amber-300'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Drivetrains</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('registration')}
            className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wide rounded-xl transition-all border cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'registration'
                ? 'bg-amber-600 border-amber-600 text-white shadow-sm'
                : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-amber-300'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Owners & States</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('appBrand')}
            className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wide rounded-xl transition-all border cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'appBrand'
                ? 'bg-amber-600 border-amber-600 text-white shadow-sm'
                : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-amber-300'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>App Branding</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="px-3.5 sm:px-6 md:px-8 py-4 sm:py-6 overflow-y-auto space-y-4 sm:space-y-6 flex-1 w-full">
          {/* TAB 1: BRANDS & LOGOS */}
          {activeTab === 'brands' && (
            <div className="space-y-6">
              {/* Add Brand Bar */}
              <form onSubmit={handleAddBrand} className="p-4 bg-amber-50/60 border border-amber-200 rounded-2xl space-y-3">
                <span className="text-xs font-extrabold text-amber-900 uppercase tracking-wider block">
                  + Add New Luxury Brand with Logo
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <input
                    type="text"
                    required
                    value={newBrandName}
                    onChange={(e) => setNewBrandName(e.target.value)}
                    placeholder="Brand Name (e.g. Maserati, Bugatti)"
                    className="bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500 shadow-2xs"
                  />

                  {/* Brand Logo Upload from Device or Vault */}
                  <div className="flex items-center space-x-2">
                    {newBrandLogo && (
                      <div className="w-9 h-9 rounded-xl bg-white border border-slate-300 p-1 flex-shrink-0 flex items-center justify-center overflow-hidden">
                        <img src={newBrandLogo} alt="Preview" className="w-full h-full object-contain" />
                      </div>
                    )}
                    <label className="flex-1 px-3 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-bold flex items-center justify-center space-x-1.5 cursor-pointer shadow-2xs">
                      <Upload className="w-3.5 h-3.5 text-amber-600" />
                      <span className="truncate">Upload from Device</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files?.[0]) {
                            const file = e.target.files[0];
                            handleFileUpload(file, (url) => {
                              setNewBrandLogo(url);
                              const cleanName = newBrandName.trim() || (file.name ? file.name.replace(/\.[^/.]+$/, '') : 'Brand Logo');
                              const updated = saveItemToLocalStorageVault(VAULT_BRANDS_STORAGE_KEY, cleanName, url);
                              setVaultBrandLogos(updated);
                            });
                          }
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => setIsVaultBrandOpen(!isVaultBrandOpen)}
                      className="px-3 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold flex items-center space-x-1 cursor-pointer transition-colors"
                      title="Choose from saved local storage brand logos"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                      <span>Vault</span>
                      {vaultBrandLogos.length > 0 && (
                        <span className="ml-1 px-1.5 py-0.2 rounded-full text-[9px] bg-amber-200 text-amber-900 font-bold">
                          {vaultBrandLogos.length}
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {isVaultBrandOpen && (
                  <div className="pt-3 border-t border-amber-200/80 space-y-2.5 animate-fadeIn">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                        <p className="text-[11px] font-extrabold text-amber-900 uppercase tracking-wider font-cinzel">
                          Saved Vault Brand Logos (Local Storage)
                        </p>
                        <span className="text-[10px] text-amber-800 font-bold bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">
                          {vaultBrandLogos.length} {vaultBrandLogos.length === 1 ? 'Logo' : 'Logos'}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500 font-medium">
                        Click to select logo
                      </span>
                    </div>

                    {vaultBrandLogos.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {vaultBrandLogos.map((vb) => {
                          const isSelected = newBrandLogo === vb.url;
                          return (
                            <div
                              key={vb.id || vb.url}
                              onClick={() => {
                                if (!newBrandName.trim() && vb.name) {
                                  setNewBrandName(vb.name);
                                }
                                setNewBrandLogo(vb.url);
                                setIsVaultBrandOpen(false);
                              }}
                              className={`flex items-center space-x-2 pl-2.5 pr-1.5 py-1.5 rounded-xl border transition-all cursor-pointer shadow-2xs group ${
                                isSelected
                                  ? 'bg-amber-100 border-amber-500 ring-2 ring-amber-500/20 text-amber-950 font-bold'
                                  : 'bg-white hover:bg-amber-50 border-amber-200 text-slate-800'
                              }`}
                            >
                              <div className="w-5 h-5 rounded-md bg-white border border-slate-200 flex items-center justify-center p-0.5 overflow-hidden flex-shrink-0">
                                <img src={vb.url} alt={vb.name} className="w-full h-full object-contain" />
                              </div>
                              <span className="text-xs font-bold truncate max-w-[120px]">{vb.name}</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const updated = removeItemFromLocalStorageVault(VAULT_BRANDS_STORAGE_KEY, vb.id || vb.url);
                                  setVaultBrandLogos(updated);
                                }}
                                className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                title="Delete from Vault"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-xl bg-amber-50 border border-dashed border-amber-300 text-center space-y-1">
                        <p className="text-xs font-bold text-amber-900">Your Brand Logo Vault is Empty</p>
                        <p className="text-[11px] text-slate-600">
                          Upload any brand logo using &quot;Upload from Device&quot; above, and it will be saved directly into your local storage Vault for reuse anytime.
                        </p>
                      </div>
                    )}
                  </div>
                )}
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="w-full sm:w-auto justify-center bg-amber-600 hover:bg-amber-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm cursor-pointer flex items-center space-x-1.5"
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                    <span>Add Brand to Directory</span>
                  </button>
                </div>
              </form>

              {/* 15-Year Brands, Models & Variants Catalog Bar (Excel / CSV + Dropdown Import) */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-start space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                      15-Year Car Catalog (2011–2026) • Brands, Models &amp; Variants
                    </h4>
                    <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                      Download the full Indian Market catalog (32 Brands, 224 Models, 1,033 Variants) or import it straight into upload dropdowns.
                    </p>
                    {catalogStatusMsg && (
                      <p className="text-[11px] font-bold text-emerald-700 mt-1">{catalogStatusMsg}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={`${import.meta.env.BASE_URL}catalog/india-cars-2011-2026.xlsx`}
                    download="AutoVault-India-Cars-2011-2026.xlsx"
                    className="px-3 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 text-[11px] font-bold flex items-center space-x-1.5 shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Excel (.xlsx)</span>
                  </a>

                  <a
                    href={`${import.meta.env.BASE_URL}catalog/india-cars-2011-2026.csv`}
                    download="AutoVault-India-Cars-2011-2026.csv"
                    className="px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-[11px] font-bold flex items-center space-x-1.5 shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>CSV</span>
                  </a>

                  <label className="px-3 py-2 rounded-xl bg-white hover:bg-amber-50 text-amber-800 border border-amber-300 text-[11px] font-bold flex items-center space-x-1.5 shadow-2xs cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import CSV</span>
                    <input type="file" accept=".csv,text/csv" onChange={handleCsvCatalogUpload} className="hidden" />
                  </label>

                  <button
                    type="button"
                    onClick={handleImport15YrCatalog}
                    disabled={isImportingCatalog}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-black text-amber-400 text-[11px] font-extrabold uppercase tracking-wider flex items-center space-x-1.5 cursor-pointer disabled:opacity-50 shadow-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isImportingCatalog ? 'Importing...' : 'Load All 32 Brands into Dropdowns'}</span>
                  </button>
                </div>
              </div>

              {/* Brands Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {brands.map((b) => (
                  <div
                    key={b.id || b.name}
                    className="p-3 bg-white border border-slate-200 rounded-2xl flex items-center justify-between hover:border-amber-300 shadow-2xs space-x-3"
                  >
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center p-1 overflow-hidden flex-shrink-0">
                        {b.logoUrl ? (
                          <img src={b.logoUrl} alt={b.name} className="w-full h-full object-contain" />
                        ) : (
                          <span className="font-extrabold text-amber-700 text-xs">{b.name.slice(0, 2)}</span>
                        )}
                      </div>

                      {editingBrandId === b.id ? (
                        <div className="flex-1 space-y-1">
                          <input
                            type="text"
                            value={editBrandName}
                            onChange={(e) => setEditBrandName(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold"
                          />
                          <input
                            type="text"
                            value={editBrandLogo}
                            onChange={(e) => setEditBrandLogo(e.target.value)}
                            placeholder="Logo URL"
                            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-[11px] font-mono"
                          />
                        </div>
                      ) : (
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-bold text-slate-900 truncate">{b.name}</h4>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-1.5 flex-shrink-0">
                      {editingBrandId === b.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSaveBrandEdit(b.id)}
                            className="p-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer"
                            title="Save Brand Changes"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingBrandId(null)}
                            className="p-1.5 bg-slate-200 text-slate-600 rounded-lg hover:bg-slate-300 cursor-pointer"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBrandId(b.id);
                              setEditBrandName(b.name);
                              setEditBrandLogo(b.logoUrl || '');
                            }}
                            className="p-1.5 text-slate-400 hover:text-amber-700 hover:bg-amber-50 rounded-lg cursor-pointer"
                            title="Edit Brand Text & Logo"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBrand(b.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                            title="Delete Brand"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 1B: MODELS & TRIMS MASTER EDITOR */}
          {activeTab === 'modelsTrims' && (() => {
            const allCatalogBrandNames = Array.from(new Set([
              ...brands.map(b => b.name),
              ...Object.keys(carCatalog || {})
            ])).filter(Boolean);
            const activeBrandKey = allCatalogBrandNames.find(
              b => b.toLowerCase() === (selectedCatalogBrand || '').toLowerCase()
            ) || allCatalogBrandNames[0] || 'Porsche';
            const catalogKeyForBrand = Object.keys(carCatalog || {}).find(
              k => k.toLowerCase() === activeBrandKey.toLowerCase()
            );
            const brandModelsMap = catalogKeyForBrand ? (carCatalog[catalogKeyForBrand] || {}) : {};
            const searchLower = catalogSearch.trim().toLowerCase();
            const filteredModelEntries = Object.entries(brandModelsMap).filter(([mName, vars]) => {
              if (!searchLower) return true;
              return mName.toLowerCase().includes(searchLower) || (vars || []).some(v => v.toLowerCase().includes(searchLower));
            });
            const totalTrimsForBrand = Object.values(brandModelsMap).reduce((s, arr) => s + (Array.isArray(arr) ? arr.length : 0), 0);

            const handleAddModel = (e) => {
              e.preventDefault();
              const cleanModel = newModelName.trim();
              if (!cleanModel) return;
              const existingKey = Object.keys(brandModelsMap).find(k => k.toLowerCase() === cleanModel.toLowerCase()) || cleanModel;
              const existingVars = Array.isArray(brandModelsMap[existingKey]) ? brandModelsMap[existingKey] : [];
              const cleanTrim = newInitialTrim.trim();
              const nextVars = cleanTrim && !existingVars.includes(cleanTrim) ? [...existingVars, cleanTrim] : existingVars;
              saveBrandModelsCatalog(activeBrandKey, { ...brandModelsMap, [existingKey]: nextVars });
              setNewModelName('');
              setNewInitialTrim('');
            };

            const handleRenameModel = (oldName) => {
              const nextName = editModelDraft.trim();
              if (!nextName || nextName === oldName) {
                setEditingModelName(null);
                return;
              }
              const nextMap = {};
              Object.entries(brandModelsMap).forEach(([k, v]) => {
                if (k === oldName) {
                  const merged = Array.from(new Set([...(nextMap[nextName] || []), ...(v || [])]));
                  nextMap[nextName] = merged;
                } else {
                  nextMap[k] = v;
                }
              });
              setEditingModelName(null);
              saveBrandModelsCatalog(activeBrandKey, nextMap);
            };

            const handleDeleteModel = (modelName) => {
              const nextMap = { ...brandModelsMap };
              delete nextMap[modelName];
              saveBrandModelsCatalog(activeBrandKey, nextMap);
            };

            const handleAddTrim = (modelName) => {
              const trimVal = (newTrimByModel[modelName] || '').trim();
              if (!trimVal) return;
              const existingVars = Array.isArray(brandModelsMap[modelName]) ? brandModelsMap[modelName] : [];
              if (existingVars.some(v => v.toLowerCase() === trimVal.toLowerCase())) {
                setNewTrimByModel(prev => ({ ...prev, [modelName]: '' }));
                return;
              }
              saveBrandModelsCatalog(activeBrandKey, {
                ...brandModelsMap,
                [modelName]: [...existingVars, trimVal]
              });
              setNewTrimByModel(prev => ({ ...prev, [modelName]: '' }));
            };

            const handleDeleteTrim = (modelName, trimName) => {
              const existingVars = Array.isArray(brandModelsMap[modelName]) ? brandModelsMap[modelName] : [];
              saveBrandModelsCatalog(activeBrandKey, {
                ...brandModelsMap,
                [modelName]: existingVars.filter(v => v !== trimName)
              });
            };

            return (
              <div className="space-y-5">
                {/* Brand Selector + Search Header */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                      Select Brand ({allCatalogBrandNames.length})
                    </label>
                    <select
                      value={activeBrandKey}
                      onChange={(e) => {
                        setSelectedCatalogBrand(e.target.value);
                        setEditingModelName(null);
                      }}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-extrabold text-slate-900 focus:outline-none focus:border-amber-500 cursor-pointer"
                    >
                      {allCatalogBrandNames.map((bName) => {
                        const mk = Object.keys(carCatalog || {}).find(k => k.toLowerCase() === bName.toLowerCase());
                        const mCount = mk ? Object.keys(carCatalog[mk] || {}).length : 0;
                        return (
                          <option key={bName} value={bName}>
                            {bName} ({mCount} Models)
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                      Filter Models or Trims
                    </label>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={catalogSearch}
                        onChange={(e) => setCatalogSearch(e.target.value)}
                        placeholder={`Search ${activeBrandKey} models or trims...`}
                        className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-amber-500 font-medium"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200">
                    <span className="text-xs font-bold text-slate-700">{activeBrandKey}:</span>
                    <span className="text-[11px] font-extrabold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full">
                      {Object.keys(brandModelsMap).length} Models • {totalTrimsForBrand} Trims
                    </span>
                  </div>
                </div>

                {/* Add New Model + Optional Trim Form */}
                <form onSubmit={handleAddModel} className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-3">
                  <span className="text-xs font-extrabold text-amber-900 uppercase tracking-wider block">
                    + Add Model &amp; Trim to {activeBrandKey}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      required
                      value={newModelName}
                      onChange={(e) => setNewModelName(e.target.value)}
                      placeholder={`New Model Name (e.g. for ${activeBrandKey})`}
                      className="bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500"
                    />
                    <input
                      type="text"
                      value={newInitialTrim}
                      onChange={(e) => setNewInitialTrim(e.target.value)}
                      placeholder="Optional Initial Trim / Variant (e.g. GT3 RS)"
                      className="bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="submit"
                      className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-xs cursor-pointer flex items-center justify-center space-x-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Model to {activeBrandKey}</span>
                    </button>
                  </div>
                </form>

                {/* Models & Trims List */}
                {filteredModelEntries.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {filteredModelEntries.map(([modelName, trims]) => (
                      <div key={modelName} className="p-4 bg-white border border-slate-200 rounded-2xl shadow-2xs space-y-3">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                          {editingModelName === modelName ? (
                            <div className="flex items-center space-x-1.5 flex-1">
                              <input
                                type="text"
                                value={editModelDraft}
                                onChange={(e) => setEditModelDraft(e.target.value)}
                                className="flex-1 bg-slate-50 border border-amber-400 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900"
                              />
                              <button
                                type="button"
                                onClick={() => handleRenameModel(modelName)}
                                className="p-1.5 bg-emerald-600 text-white rounded-lg cursor-pointer"
                                title="Save"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingModelName(null)}
                                className="p-1.5 bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
                                title="Cancel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center space-x-2 min-w-0">
                                <h4 className="text-sm font-extrabold text-slate-900 truncate">{modelName}</h4>
                                <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full shrink-0">
                                  {(trims || []).length} Trims
                                </span>
                              </div>
                              <div className="flex items-center space-x-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingModelName(modelName);
                                    setEditModelDraft(modelName);
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-amber-700 hover:bg-amber-50 rounded-lg cursor-pointer"
                                  title="Rename Model"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteModel(modelName)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                                  title="Delete Model"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>

                        {/* Trims Pills */}
                        <div className="flex flex-wrap gap-1.5">
                          {(trims || []).map((t) => (
                            <span
                              key={t}
                              className="inline-flex items-center space-x-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-800"
                            >
                              <span>{t}</span>
                              <button
                                type="button"
                                onClick={() => handleDeleteTrim(modelName, t)}
                                className="p-0.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                                title={`Remove ${t}`}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                          {(!trims || trims.length === 0) && (
                            <span className="text-[11px] text-slate-400 italic">No trims added yet for {modelName}</span>
                          )}
                        </div>

                        {/* Inline Add Trim */}
                        <div className="flex items-center space-x-1.5 pt-1">
                          <input
                            type="text"
                            value={newTrimByModel[modelName] || ''}
                            onChange={(e) => setNewTrimByModel(prev => ({ ...prev, [modelName]: e.target.value }))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddTrim(modelName);
                              }
                            }}
                            placeholder={`+ Add Trim to ${modelName}...`}
                            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddTrim(modelName)}
                            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-black text-amber-400 text-[11px] font-bold cursor-pointer shrink-0"
                          >
                            + Add Trim
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 rounded-2xl border border-dashed border-slate-300 text-center space-y-1.5">
                    <p className="text-sm font-bold text-slate-700">
                      No models found for {activeBrandKey}{catalogSearch ? ` matching "${catalogSearch}"` : ''}
                    </p>
                    <p className="text-xs text-slate-500">
                      Use the &quot;+ Add Model &amp; Trim to {activeBrandKey}&quot; form above to add models &amp; variants right away.
                    </p>
                  </div>
                )}
              </div>
            );
          })()}

          {/* TAB 2: BODY STYLES & IMAGES */}
          {activeTab === 'bodyTypes' && (
            <div className="space-y-6">
              {/* Add Body Style */}
              <div className="p-4 bg-amber-50/60 border border-amber-200 rounded-2xl space-y-3">
                <span className="text-xs font-extrabold text-amber-900 uppercase tracking-wider block">
                  + Add or Update Body Style Image
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <input
                    type="text"
                    value={newBodyName}
                    onChange={(e) => setNewBodyName(e.target.value)}
                    placeholder="Body Style Name (e.g. Shooting Brake, Targa)"
                    className="bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500 shadow-2xs"
                  />

                  {/* Body Style Image Upload from Device or Vault */}
                  <div className="flex items-center space-x-2">
                    {newBodyImage && (
                      <div className="w-9 h-9 rounded-xl bg-white border border-slate-300 p-0.5 flex-shrink-0 flex items-center justify-center overflow-hidden">
                        <img src={newBodyImage} alt="Preview" className="w-full h-full object-cover rounded-lg" />
                      </div>
                    )}
                    <label className="flex-1 px-3 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-bold flex items-center justify-center space-x-1.5 cursor-pointer shadow-2xs">
                      <Upload className="w-3.5 h-3.5 text-amber-600" />
                      <span className="truncate">Upload from Device</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files?.[0]) {
                            const file = e.target.files[0];
                            handleFileUpload(file, (url) => {
                              setNewBodyImage(url);
                              const cleanName = newBodyName.trim() || (file.name ? file.name.replace(/\.[^/.]+$/, '') : 'Body Silhouette');
                              const updated = saveItemToLocalStorageVault(VAULT_BODIES_STORAGE_KEY, cleanName, url);
                              setVaultBodyImages(updated);
                            });
                          }
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => setIsVaultBodyOpen(!isVaultBodyOpen)}
                      className="px-3 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold flex items-center space-x-1 cursor-pointer transition-colors"
                      title="Choose from saved local storage body silhouettes"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                      <span>Vault</span>
                      {vaultBodyImages.length > 0 && (
                        <span className="ml-1 px-1.5 py-0.2 rounded-full text-[9px] bg-amber-200 text-amber-900 font-bold">
                          {vaultBodyImages.length}
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {isVaultBodyOpen && (
                  <div className="pt-3 border-t border-amber-200/80 space-y-2.5 animate-fadeIn">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                        <p className="text-[11px] font-extrabold text-amber-900 uppercase tracking-wider font-cinzel">
                          Saved Vault Silhouettes (Local Storage)
                        </p>
                        <span className="text-[10px] text-amber-800 font-bold bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">
                          {vaultBodyImages.length} {vaultBodyImages.length === 1 ? 'Silhouette' : 'Silhouettes'}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500 font-medium">
                        Click to select silhouette
                      </span>
                    </div>

                    {vaultBodyImages.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {vaultBodyImages.map((vby) => {
                          const isSelected = newBodyImage === vby.url;
                          return (
                            <div
                              key={vby.id || vby.url}
                              onClick={() => {
                                if (!newBodyName.trim() && vby.name) {
                                  setNewBodyName(vby.name);
                                }
                                setNewBodyImage(vby.url);
                                setIsVaultBodyOpen(false);
                              }}
                              className={`flex items-center space-x-2 pl-2.5 pr-1.5 py-1.5 rounded-xl border transition-all cursor-pointer shadow-2xs group ${
                                isSelected
                                  ? 'bg-amber-100 border-amber-500 ring-2 ring-amber-500/20 text-amber-950 font-bold'
                                  : 'bg-white hover:bg-amber-50 border-amber-200 text-slate-800'
                              }`}
                            >
                              <div className="w-8 h-6 rounded-md bg-white border border-slate-200 flex items-center justify-center overflow-hidden flex-shrink-0">
                                <img src={vby.url} alt={vby.name} className="w-full h-full object-cover" />
                              </div>
                              <span className="text-xs font-bold truncate max-w-[130px]">{vby.name}</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const updated = removeItemFromLocalStorageVault(VAULT_BODIES_STORAGE_KEY, vby.id || vby.url);
                                  setVaultBodyImages(updated);
                                }}
                                className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                title="Delete from Vault"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-xl bg-amber-50 border border-dashed border-amber-300 text-center space-y-1">
                        <p className="text-xs font-bold text-amber-900">Your Body Silhouette Vault is Empty</p>
                        <p className="text-[11px] text-slate-600">
                          Upload any body silhouette using &quot;Upload from Device&quot; above, and it will be saved directly into your local storage Vault for reuse anytime.
                        </p>
                      </div>
                    )}
                  </div>
                )}
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (!newBodyName.trim()) return;
                      const updated = [...(fleetAttributes.bodyTypes || [])];
                      const idx = updated.findIndex(x => x.name.toLowerCase() === newBodyName.trim().toLowerCase());
                      if (idx !== -1) {
                        updated[idx].imageUrl = newBodyImage.trim();
                      } else {
                        updated.push({
                          id: newBodyName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                          name: newBodyName.trim(),
                          imageUrl: newBodyImage.trim()
                        });
                      }
                      handleSaveFleetAttributes({ ...fleetAttributes, bodyTypes: updated });
                      if (newBodyImage.trim()) {
                        const updatedVault = saveItemToLocalStorageVault(VAULT_BODIES_STORAGE_KEY, newBodyName.trim(), newBodyImage.trim());
                        setVaultBodyImages(updatedVault);
                      }
                      setNewBodyName('');
                      setNewBodyImage('');
                    }}
                    className="w-full sm:w-auto justify-center bg-amber-600 hover:bg-amber-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm cursor-pointer flex items-center space-x-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Save Body Style</span>
                  </button>
                </div>
              </div>

              {/* List of Body Styles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {fleetAttributes.bodyTypes?.map((bt, index) => (
                  <div
                    key={bt.id || bt.name}
                    className="p-3 bg-white border border-slate-200 rounded-2xl flex items-center justify-between hover:border-amber-300 shadow-2xs space-x-3"
                  >
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0">
                        {(editingBodyIndex === index ? editBodyImage : bt.imageUrl) ? (
                          <img src={editingBodyIndex === index ? editBodyImage : bt.imageUrl} alt={bt.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">
                            <Layers className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                      
                      {editingBodyIndex === index ? (
                        <div className="flex-1 min-w-0 space-y-1">
                          <input
                            type="text"
                            value={editBodyName}
                            onChange={(e) => setEditBodyName(e.target.value)}
                            placeholder="Body Style Name"
                            className="w-full bg-slate-50 border border-amber-500 rounded-lg px-2 py-0.5 text-xs font-bold text-slate-900 focus:outline-none"
                          />
                          <input
                            type="text"
                            value={editBodyImage}
                            onChange={(e) => setEditBodyImage(e.target.value)}
                            placeholder="Image URL"
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-0.5 text-[10px] font-mono text-slate-600 focus:outline-none focus:border-amber-500"
                          />
                        </div>
                      ) : (
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 truncate">{bt.name}</h4>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-1 flex-shrink-0">
                      {editingBodyIndex === index ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              if (!editBodyName.trim()) return;
                              const updated = [...fleetAttributes.bodyTypes];
                              updated[index] = {
                                ...updated[index],
                                name: editBodyName.trim(),
                                imageUrl: editBodyImage.trim()
                              };
                              handleSaveFleetAttributes({ ...fleetAttributes, bodyTypes: updated });
                              setEditingBodyIndex(null);
                            }}
                            className="p-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer shadow-2xs"
                            title="Save Changes"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingBodyIndex(null)}
                            className="p-1.5 bg-slate-200 text-slate-600 rounded-lg hover:bg-slate-300 cursor-pointer"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBodyIndex(index);
                              setEditBodyName(bt.name);
                              setEditBodyImage(bt.imageUrl || '');
                            }}
                            className="p-1.5 text-slate-400 hover:text-amber-700 hover:bg-amber-50 rounded-lg cursor-pointer transition-colors"
                            title="Edit Body Style"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const updated = fleetAttributes.bodyTypes.filter((_, i) => i !== index);
                              handleSaveFleetAttributes({ ...fleetAttributes, bodyTypes: updated });
                            }}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                            title="Remove Body Style"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: TRANSMISSIONS & DRIVETRAINS */}
          {activeTab === 'powertrain' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Transmissions */}
              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider font-cinzel">
                    Transmission Options Dropdown
                  </h4>
                  <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-full">
                    {fleetAttributes.transmissions?.length || 0} Options
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={newTransmission}
                    onChange={(e) => setNewTransmission(e.target.value)}
                    placeholder="e.g. 7-Speed Dual-Clutch"
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newTransmission.trim()) return;
                      const updated = [...(fleetAttributes.transmissions || []), newTransmission.trim()];
                      handleSaveFleetAttributes({ ...fleetAttributes, transmissions: updated });
                      setNewTransmission('');
                    }}
                    className="bg-amber-600 text-white p-2 rounded-xl hover:bg-amber-700 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-3">
                  {fleetAttributes.transmissions?.map((t, index) => (
                    <div key={index} className="flex items-center justify-between py-2 pl-3 pr-2 rounded-xl bg-slate-50 border border-slate-200 text-xs hover:border-amber-200 transition-colors">
                      {editingTransmissionIndex === index ? (
                        <input
                          type="text"
                          autoFocus
                          value={editTransmissionVal}
                          onChange={(e) => setEditTransmissionVal(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              if (!editTransmissionVal.trim()) return;
                              const updated = [...(fleetAttributes.transmissions || [])];
                              updated[index] = editTransmissionVal.trim();
                              handleSaveFleetAttributes({ ...fleetAttributes, transmissions: updated });
                              setEditingTransmissionIndex(null);
                            } else if (e.key === 'Escape') {
                              setEditingTransmissionIndex(null);
                            }
                          }}
                          className="flex-1 bg-white border border-amber-500 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-900 focus:outline-none mr-2 shadow-2xs"
                        />
                      ) : (
                        <span className="font-semibold text-slate-800 truncate pr-2">{t}</span>
                      )}

                      <div className="flex items-center space-x-1.5 flex-shrink-0 mr-1">
                        {editingTransmissionIndex === index ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                if (!editTransmissionVal.trim()) return;
                                const updated = [...(fleetAttributes.transmissions || [])];
                                updated[index] = editTransmissionVal.trim();
                                handleSaveFleetAttributes({ ...fleetAttributes, transmissions: updated });
                                setEditingTransmissionIndex(null);
                              }}
                              className="p-1 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer shadow-2xs transition-colors"
                              title="Save Changes"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingTransmissionIndex(null)}
                              className="p-1 bg-slate-200 text-slate-600 rounded-lg hover:bg-slate-300 cursor-pointer transition-colors"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTransmissionIndex(index);
                                setEditTransmissionVal(t);
                              }}
                              className="p-1 text-slate-400 hover:text-amber-700 hover:bg-amber-50 rounded-lg cursor-pointer transition-colors"
                              title="Edit Option"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const updated = fleetAttributes.transmissions.filter((_, i) => i !== index);
                                handleSaveFleetAttributes({ ...fleetAttributes, transmissions: updated });
                              }}
                              className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                              title="Delete Option"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Drivetrains */}
              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider font-cinzel">
                    Drivetrain Options Dropdown
                  </h4>
                  <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-full">
                    {fleetAttributes.drivetrains?.length || 0} Options
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={newDrivetrain}
                    onChange={(e) => setNewDrivetrain(e.target.value)}
                    placeholder="e.g. AWD (All-Wheel Drive)"
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newDrivetrain.trim()) return;
                      const updated = [...(fleetAttributes.drivetrains || []), newDrivetrain.trim()];
                      handleSaveFleetAttributes({ ...fleetAttributes, drivetrains: updated });
                      setNewDrivetrain('');
                    }}
                    className="bg-amber-600 text-white p-2 rounded-xl hover:bg-amber-700 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-3">
                  {fleetAttributes.drivetrains?.map((d, index) => (
                    <div key={index} className="flex items-center justify-between py-2 pl-3 pr-2 rounded-xl bg-slate-50 border border-slate-200 text-xs hover:border-amber-200 transition-colors">
                      {editingDrivetrainIndex === index ? (
                        <input
                          type="text"
                          autoFocus
                          value={editDrivetrainVal}
                          onChange={(e) => setEditDrivetrainVal(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              if (!editDrivetrainVal.trim()) return;
                              const updated = [...(fleetAttributes.drivetrains || [])];
                              updated[index] = editDrivetrainVal.trim();
                              handleSaveFleetAttributes({ ...fleetAttributes, drivetrains: updated });
                              setEditingDrivetrainIndex(null);
                            } else if (e.key === 'Escape') {
                              setEditingDrivetrainIndex(null);
                            }
                          }}
                          className="flex-1 bg-white border border-amber-500 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-900 focus:outline-none mr-2 shadow-2xs"
                        />
                      ) : (
                        <span className="font-semibold text-slate-800 truncate pr-2">{d}</span>
                      )}

                      <div className="flex items-center space-x-1.5 flex-shrink-0 mr-1">
                        {editingDrivetrainIndex === index ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                if (!editDrivetrainVal.trim()) return;
                                const updated = [...(fleetAttributes.drivetrains || [])];
                                updated[index] = editDrivetrainVal.trim();
                                handleSaveFleetAttributes({ ...fleetAttributes, drivetrains: updated });
                                setEditingDrivetrainIndex(null);
                              }}
                              className="p-1 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer shadow-2xs transition-colors"
                              title="Save Changes"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingDrivetrainIndex(null)}
                              className="p-1 bg-slate-200 text-slate-600 rounded-lg hover:bg-slate-300 cursor-pointer transition-colors"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDrivetrainIndex(index);
                                setEditDrivetrainVal(d);
                              }}
                              className="p-1 text-slate-400 hover:text-amber-700 hover:bg-amber-50 rounded-lg cursor-pointer transition-colors"
                              title="Edit Option"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const updated = fleetAttributes.drivetrains.filter((_, i) => i !== index);
                                handleSaveFleetAttributes({ ...fleetAttributes, drivetrains: updated });
                              }}
                              className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                              title="Delete Option"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: OWNERSHIP & REGISTRATION STATES */}
          {activeTab === 'registration' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* No of Owners Options */}
              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider font-cinzel">
                    No of Owners Dropdown
                  </h4>
                  <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-full">
                    {fleetAttributes.ownersList?.length || 0} Options
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={newOwnerOption}
                    onChange={(e) => setNewOwnerOption(e.target.value)}
                    placeholder="e.g. 1st Owner (Single Owner)"
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newOwnerOption.trim()) return;
                      const updated = [...(fleetAttributes.ownersList || []), newOwnerOption.trim()];
                      handleSaveFleetAttributes({ ...fleetAttributes, ownersList: updated });
                      setNewOwnerOption('');
                    }}
                    className="bg-amber-600 text-white p-2 rounded-xl hover:bg-amber-700 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-3">
                  {fleetAttributes.ownersList?.map((o, index) => (
                    <div key={index} className="flex items-center justify-between py-2 pl-3 pr-2 rounded-xl bg-slate-50 border border-slate-200 text-xs hover:border-amber-200 transition-colors">
                      {editingOwnerIndex === index ? (
                        <input
                          type="text"
                          autoFocus
                          value={editOwnerVal}
                          onChange={(e) => setEditOwnerVal(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              if (!editOwnerVal.trim()) return;
                              const updated = [...(fleetAttributes.ownersList || [])];
                              updated[index] = editOwnerVal.trim();
                              handleSaveFleetAttributes({ ...fleetAttributes, ownersList: updated });
                              setEditingOwnerIndex(null);
                            } else if (e.key === 'Escape') {
                              setEditingOwnerIndex(null);
                            }
                          }}
                          className="flex-1 bg-white border border-amber-500 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-900 focus:outline-none mr-2 shadow-2xs"
                        />
                      ) : (
                        <span className="font-semibold text-slate-800 truncate pr-2">{o}</span>
                      )}

                      <div className="flex items-center space-x-1.5 flex-shrink-0 mr-1">
                        {editingOwnerIndex === index ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                if (!editOwnerVal.trim()) return;
                                const updated = [...(fleetAttributes.ownersList || [])];
                                updated[index] = editOwnerVal.trim();
                                handleSaveFleetAttributes({ ...fleetAttributes, ownersList: updated });
                                setEditingOwnerIndex(null);
                              }}
                              className="p-1 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer shadow-2xs transition-colors"
                              title="Save Changes"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingOwnerIndex(null)}
                              className="p-1 bg-slate-200 text-slate-600 rounded-lg hover:bg-slate-300 cursor-pointer transition-colors"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingOwnerIndex(index);
                                setEditOwnerVal(o);
                              }}
                              className="p-1 text-slate-400 hover:text-amber-700 hover:bg-amber-50 rounded-lg cursor-pointer transition-colors"
                              title="Edit Option"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const updated = fleetAttributes.ownersList.filter((_, i) => i !== index);
                                handleSaveFleetAttributes({ ...fleetAttributes, ownersList: updated });
                              }}
                              className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                              title="Delete Option"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Registration States */}
              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider font-cinzel">
                    Registration States Dropdown
                  </h4>
                  <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-full">
                    {fleetAttributes.registrationStates?.length || 0} States
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={newStateOption}
                    onChange={(e) => setNewStateOption(e.target.value)}
                    placeholder="e.g. Maharashtra (MH-01)"
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newStateOption.trim()) return;
                      const updated = [...(fleetAttributes.registrationStates || []), newStateOption.trim()];
                      handleSaveFleetAttributes({ ...fleetAttributes, registrationStates: updated });
                      setNewStateOption('');
                    }}
                    className="bg-amber-600 text-white p-2 rounded-xl hover:bg-amber-700 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-3">
                  {fleetAttributes.registrationStates?.map((st, index) => (
                    <div key={index} className="flex items-center justify-between py-2 pl-3 pr-2 rounded-xl bg-slate-50 border border-slate-200 text-xs hover:border-amber-200 transition-colors">
                      {editingStateIndex === index ? (
                        <input
                          type="text"
                          autoFocus
                          value={editStateVal}
                          onChange={(e) => setEditStateVal(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              if (!editStateVal.trim()) return;
                              const updated = [...(fleetAttributes.registrationStates || [])];
                              updated[index] = editStateVal.trim();
                              handleSaveFleetAttributes({ ...fleetAttributes, registrationStates: updated });
                              setEditingStateIndex(null);
                            } else if (e.key === 'Escape') {
                              setEditingStateIndex(null);
                            }
                          }}
                          className="flex-1 bg-white border border-amber-500 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-900 focus:outline-none mr-2 shadow-2xs"
                        />
                      ) : (
                        <span className="font-semibold text-slate-800 truncate pr-2">{st}</span>
                      )}

                      <div className="flex items-center space-x-1.5 flex-shrink-0 mr-1">
                        {editingStateIndex === index ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                if (!editStateVal.trim()) return;
                                const updated = [...(fleetAttributes.registrationStates || [])];
                                updated[index] = editStateVal.trim();
                                handleSaveFleetAttributes({ ...fleetAttributes, registrationStates: updated });
                                setEditingStateIndex(null);
                              }}
                              className="p-1 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer shadow-2xs transition-colors"
                              title="Save Changes"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingStateIndex(null)}
                              className="p-1 bg-slate-200 text-slate-600 rounded-lg hover:bg-slate-300 cursor-pointer transition-colors"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingStateIndex(index);
                                setEditStateVal(st);
                              }}
                              className="p-1 text-slate-400 hover:text-amber-700 hover:bg-amber-50 rounded-lg cursor-pointer transition-colors"
                              title="Edit Option"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const updated = fleetAttributes.registrationStates.filter((_, i) => i !== index);
                                handleSaveFleetAttributes({ ...fleetAttributes, registrationStates: updated });
                              }}
                              className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                              title="Delete Option"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: APP PLATFORM BRANDING */}
          {activeTab === 'appBrand' && (
            <form onSubmit={handleSaveAppBrand} className="w-full space-y-4 pb-2">
              {/* Top Action Bar with Save Button (Moved to top as requested) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-300/80 rounded-2xl shrink-0">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-xs shrink-0">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider font-cinzel">
                      App Platform & Splash Branding
                    </h4>
                    <p className="text-[11px] text-amber-900/80 font-medium">
                      Configure platform identity, concierge numbers & mobile splash screen live
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full sm:w-auto bg-amber-600 hover:bg-amber-700 active:scale-98 text-white px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-md hover:shadow-lg cursor-pointer flex items-center justify-center space-x-2 transition-all shrink-0 disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4 text-amber-200" />
                  <span>{isSaving ? 'Publishing Changes...' : 'Save & Publish Platform Brand'}</span>
                </button>
              </div>

              {saveSuccess && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center space-x-2.5 shadow-xs animate-fadeIn">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Platform Settings & Splash Screen published live to Customer Mobile App!</span>
                </div>
              )}

              {staleBackendWarning && (
                <div className="p-3.5 rounded-2xl bg-red-50 border border-red-300 text-red-900 text-xs font-bold flex items-start space-x-2.5 shadow-xs animate-fadeIn">
                  <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                  <span>
                    The live Node.js server has not restarted yet, so the new Service / Exchange toggles could not be saved. Go to cPanel → Setup Node.js App → click Restart, then toggle and save again.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 items-start">
                {/* Column 1: Platform Brand Identity & Concierge Services */}
                <div className="space-y-4 min-w-0">
                  {/* Card 1: Brand Identity & Emblems */}
                  <div className="space-y-4 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs min-w-0">
                    <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
                      <Smartphone className="w-4 h-4 text-amber-600" />
                      <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider font-cinzel">
                        Brand Identity & Emblems
                      </h4>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Platform / Brand Name
                      </label>
                      <input
                        type="text"
                        required
                        value={brandName}
                        onChange={(e) => {
                          setBrandName(e.target.value);
                          if (!splashTitle || splashTitle === brandName) setSplashTitle(e.target.value);
                        }}
                        placeholder="e.g. Recarz / AutoVault"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:bg-white focus:border-amber-500 shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Tagline / Subtitle
                      </label>
                      <input
                        type="text"
                        value={tagline}
                        onChange={(e) => {
                          setTagline(e.target.value);
                          if (!splashSubtitle || splashSubtitle === tagline) setSplashSubtitle(e.target.value);
                        }}
                        placeholder="e.g. Curated Luxury Showrooms"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:bg-white focus:border-amber-500 shadow-2xs"
                      />
                    </div>

                    {/* Platform Logo: Upload from Device or Vault */}
                    <div className="space-y-2.5 p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200">
                      <div className="flex items-center justify-between">
                        <label className="block text-[11px] font-bold text-slate-800 uppercase tracking-wider">
                          Platform Brand Logo
                        </label>
                        {logoUrl && (
                          <button
                            type="button"
                            onClick={() => setLogoUrl('')}
                            className="text-[10px] font-bold text-red-600 hover:text-red-700 cursor-pointer"
                          >
                            Remove Logo
                          </button>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                        <div className="w-16 h-16 min-w-[4rem] max-w-[4rem] min-h-[4rem] max-h-[4rem] rounded-xl bg-white border-2 border-slate-200 shadow-xs flex items-center justify-center p-1.5 overflow-hidden shrink-0">
                          {logoUrl ? (
                            <img src={resolveMediaUrl(logoUrl)} alt="Platform Logo" className="max-w-full max-h-full w-auto h-auto object-contain" />
                          ) : (
                            <span className="text-[10px] font-black text-slate-400 font-cinzel text-center">No Logo</span>
                          )}
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold flex items-center space-x-1.5 cursor-pointer shadow-sm transition-all active:scale-98 whitespace-nowrap shrink-0">
                              <Upload className="w-3 h-3" />
                              <span>Upload from Device</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  if (e.target.files?.[0]) {
                                    const file = e.target.files[0];
                                    handleFileUpload(file, (url) => {
                                      setLogoUrl(url);
                                      const cleanName = file.name ? file.name.replace(/\.[^/.]+$/, '') : 'Uploaded Logo';
                                      const updated = saveItemToLocalStorageVault(VAULT_STORAGE_KEY, cleanName, url);
                                      setVaultPlatformLogos(updated);
                                    });
                                  }
                                }}
                              />
                            </label>

                            <button
                              type="button"
                              onClick={() => setIsVaultLogoOpen(!isVaultLogoOpen)}
                              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center space-x-1.5 cursor-pointer shadow-2xs transition-all whitespace-nowrap shrink-0"
                            >
                              <Sparkles className="w-3 h-3 text-amber-600" />
                              <span>Choose from Vault</span>
                              {vaultPlatformLogos.length > 0 && (
                                <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[9px] bg-amber-100 text-amber-900 border border-amber-200 font-bold">
                                  {vaultPlatformLogos.length}
                                </span>
                              )}
                            </button>
                          </div>

                          <p className="text-[10px] text-slate-500 leading-snug">
                            Upload emblem from device or pick from your saved local storage Vault.
                          </p>
                        </div>
                      </div>

                      {isVaultLogoOpen && (
                        <div className="pt-3 border-t border-slate-200 space-y-2.5 animate-fadeIn">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-1.5">
                              <Sparkles className="w-3 h-3 text-amber-600" />
                              <p className="text-[10px] font-extrabold text-slate-800 uppercase tracking-wider font-cinzel">
                                Saved Vault (Local Storage)
                              </p>
                              <span className="text-[9px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                                {vaultPlatformLogos.length} {vaultPlatformLogos.length === 1 ? 'Logo' : 'Logos'}
                              </span>
                            </div>
                            <span className="text-[9px] text-slate-400 font-semibold">
                              Click to apply as brand logo
                            </span>
                          </div>

                          {vaultPlatformLogos.length > 0 ? (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {vaultPlatformLogos.map((v) => {
                                const isSelected = logoUrl === v.url;
                                return (
                                  <div
                                    key={v.id || v.url}
                                    onClick={() => {
                                      setLogoUrl(v.url);
                                      setIsVaultLogoOpen(false);
                                    }}
                                    className={`p-2 rounded-xl border flex flex-col items-center space-y-1.5 transition-all cursor-pointer relative group ${
                                      isSelected
                                        ? 'border-amber-500 bg-amber-50/70 shadow-sm ring-2 ring-amber-500/20'
                                        : 'border-slate-200 bg-white hover:border-amber-300 hover:shadow-2xs'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const updated = removeItemFromLocalStorageVault(VAULT_STORAGE_KEY, v.id || v.url);
                                        setVaultPlatformLogos(updated);
                                        if (logoUrl === v.url) setLogoUrl('');
                                        if (headerLogoUrl === v.url) setHeaderLogoUrl('');
                                      }}
                                      className="absolute top-1 right-1 p-1 rounded-md bg-white/95 hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors shadow-2xs cursor-pointer opacity-90 group-hover:opacity-100 z-10 border border-slate-200"
                                      title="Delete from Local Storage Vault"
                                    >
                                      <Trash2 className="w-3 h-3 text-red-500" />
                                    </button>

                                    <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-100 p-0.5 flex items-center justify-center overflow-hidden shrink-0">
                                      <img src={v.url} alt={v.name} className="max-w-full max-h-full w-auto h-auto object-contain" />
                                    </div>

                                    <div className="w-full text-center">
                                      <span className="text-[9px] font-bold text-slate-800 truncate block w-full">
                                        {v.name}
                                      </span>
                                      {isSelected ? (
                                        <span className="text-[8px] font-black text-amber-700 uppercase tracking-tight flex items-center justify-center space-x-0.5 mt-0.5">
                                          <Check className="w-2 h-2" />
                                          <span>Active Logo</span>
                                        </span>
                                      ) : (
                                        <span className="text-[8px] font-semibold text-slate-400">Click to apply</span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="p-3 rounded-xl bg-amber-50/60 border border-dashed border-amber-200 text-center space-y-0.5">
                              <p className="text-[11px] font-bold text-amber-900">Your Local Storage Vault is Empty</p>
                              <p className="text-[10px] text-slate-600 max-w-sm mx-auto">
                                Upload any logo using &quot;Upload from Device&quot; to save it here for fast access.
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Header Brand Logo: Replaces the text in customer & admin headers */}
                    <div className="space-y-3 p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                        <div className="min-w-0">
                          <label className="block text-[11px] font-bold text-slate-800 uppercase tracking-wider">
                            Header Brand Logo
                          </label>
                          <span className="text-[10px] text-amber-700 font-semibold block leading-snug">
                            Replaces plain brand text above Showroom selector in mobile & admin headers
                          </span>
                        </div>
                        {headerLogoUrl && (
                          <button
                            type="button"
                            onClick={() => setHeaderLogoUrl('')}
                            className="text-[10px] font-bold text-amber-600 hover:text-amber-700 cursor-pointer self-start sm:self-auto shrink-0 whitespace-nowrap"
                          >
                            Reset to Vector Logo
                          </button>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                        <div className="h-14 px-3 rounded-xl bg-white border-2 border-slate-200 shadow-xs flex items-center justify-center overflow-hidden shrink-0 w-full sm:w-auto sm:min-w-[140px]">
                          {headerLogoUrl ? (
                            <img src={headerLogoUrl} alt="Header Logo" className="max-h-8 w-auto object-contain" />
                          ) : (
                            <BrandLogo settings={{ brandName }} className="h-5 w-auto" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold flex items-center space-x-1.5 cursor-pointer shadow-sm transition-all active:scale-98 whitespace-nowrap shrink-0">
                              <Upload className="w-3 h-3" />
                              <span>Upload from Device</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  if (e.target.files?.[0]) {
                                    const file = e.target.files[0];
                                    handleFileUpload(file, (url) => {
                                      setHeaderLogoUrl(url);
                                      const cleanName = file.name ? file.name.replace(/\.[^/.]+$/, '') : 'Header Logo';
                                      const updated = saveItemToLocalStorageVault(VAULT_STORAGE_KEY, cleanName, url);
                                      setVaultPlatformLogos(updated);
                                    });
                                  }
                                }}
                              />
                            </label>

                            <button
                              type="button"
                              onClick={() => setIsVaultHeaderLogoOpen(!isVaultHeaderLogoOpen)}
                              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center space-x-1.5 cursor-pointer shadow-2xs transition-all whitespace-nowrap shrink-0"
                            >
                              <Sparkles className="w-3 h-3 text-amber-600" />
                              <span>Choose from Vault</span>
                              {vaultPlatformLogos.length > 0 && (
                                <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[9px] bg-amber-100 text-amber-900 border border-amber-200 font-bold">
                                  {vaultPlatformLogos.length}
                                </span>
                              )}
                            </button>
                          </div>

                          <p className="text-[10px] text-slate-500 leading-snug">
                            Upload a custom wordmark or logo image to replace the header text, or leave blank for high-definition vector logo.
                          </p>
                        </div>
                      </div>

                      {isVaultHeaderLogoOpen && (
                        <div className="pt-3 border-t border-slate-200 space-y-2.5 animate-fadeIn">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-1.5">
                              <Sparkles className="w-3 h-3 text-amber-600" />
                              <p className="text-[10px] font-extrabold text-slate-800 uppercase tracking-wider font-cinzel">
                                Choose Header Logo from Vault
                              </p>
                            </div>
                            <span className="text-[9px] text-slate-400 font-semibold">
                              Click to use as header logo
                            </span>
                          </div>

                          {vaultPlatformLogos.length > 0 ? (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {vaultPlatformLogos.map((v) => {
                                const isSelected = headerLogoUrl === v.url;
                                return (
                                  <div
                                    key={v.id || v.url}
                                    onClick={() => {
                                      setHeaderLogoUrl(v.url);
                                      setIsVaultHeaderLogoOpen(false);
                                    }}
                                    className={`p-2 rounded-xl border flex flex-col items-center space-y-1.5 transition-all cursor-pointer relative group ${
                                      isSelected
                                        ? 'border-amber-500 bg-amber-50/70 shadow-sm ring-2 ring-amber-500/20'
                                        : 'border-slate-200 bg-white hover:border-amber-300 hover:shadow-2xs'
                                    }`}
                                  >
                                    {/* Provision to delete logo from vault */}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const updated = removeItemFromLocalStorageVault(VAULT_STORAGE_KEY, v.id || v.url);
                                        setVaultPlatformLogos(updated);
                                        if (headerLogoUrl === v.url) setHeaderLogoUrl('');
                                        if (logoUrl === v.url) setLogoUrl('');
                                      }}
                                      className="absolute top-1 right-1 p-1 rounded-md bg-white/95 hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors shadow-2xs cursor-pointer opacity-90 group-hover:opacity-100 z-10 border border-slate-200"
                                      title="Delete logo from Vault"
                                    >
                                      <Trash2 className="w-3 h-3 text-red-500" />
                                    </button>

                                    <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-100 p-0.5 flex items-center justify-center overflow-hidden shrink-0">
                                      <img src={v.url} alt={v.name} className="max-w-full max-h-full w-auto h-auto object-contain" />
                                    </div>
                                    <div className="w-full text-center">
                                      <span className="text-[9px] font-bold text-slate-800 truncate block w-full">
                                        {v.name}
                                      </span>
                                      {isSelected ? (
                                        <span className="text-[8px] font-black text-amber-700 uppercase tracking-tight flex items-center justify-center space-x-0.5 mt-0.5">
                                          <Check className="w-2 h-2" />
                                          <span>Active</span>
                                        </span>
                                      ) : (
                                        <span className="text-[8px] font-semibold text-slate-400">Apply</span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="p-3 rounded-xl bg-amber-50/60 border border-dashed border-amber-200 text-center space-y-0.5">
                              <p className="text-[11px] font-bold text-amber-900">Vault is Empty</p>
                              <p className="text-[10px] text-slate-600 max-w-sm mx-auto">
                                Upload a logo with &quot;Upload from Device&quot; to save it here.
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card: Website Browser Title, Favicon & SEO Description */}
                  <div className="space-y-4 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs min-w-0">
                    <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
                      <Globe className="w-4 h-4 text-amber-600" />
                      <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider font-cinzel">
                        Website Title, Favicon & Description (SEO)
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Website Browser Title
                        </label>
                        <input
                          type="text"
                          value={siteTitle}
                          onChange={(e) => setSiteTitle(e.target.value)}
                          placeholder="AutoVault • Curated Luxury Fleet"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:bg-white focus:border-amber-500 shadow-2xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Admin Studio Tab Title
                        </label>
                        <input
                          type="text"
                          value={adminSiteTitle}
                          onChange={(e) => setAdminSiteTitle(e.target.value)}
                          placeholder="AutoVault Concierge & Admin Studio"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:bg-white focus:border-amber-500 shadow-2xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Website Meta Description (SEO & Link Previews)
                      </label>
                      <textarea
                        rows={2}
                        value={siteDescription}
                        onChange={(e) => setSiteDescription(e.target.value)}
                        placeholder="Discover curated luxury and exotic automobiles, verified showroom consignments..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:bg-white focus:border-amber-500 shadow-2xs resize-none"
                      />
                    </div>

                    {/* Browser Favicon Uploader */}
                    <div className="space-y-3 p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                        <div className="min-w-0">
                          <label className="block text-[11px] font-bold text-slate-800 uppercase tracking-wider">
                            Website & Admin Favicon
                          </label>
                          <span className="text-[10px] text-slate-500 font-medium block leading-snug">
                            Shown in browser tabs & bookmarks (PNG, ICO, SVG — square 64×64+ recommended)
                          </span>
                        </div>
                        {faviconUrl && (
                          <button
                            type="button"
                            onClick={() => setFaviconUrl('')}
                            className="text-[10px] font-bold text-red-600 hover:text-red-700 cursor-pointer self-start sm:self-auto shrink-0 whitespace-nowrap"
                          >
                            Reset Favicon
                          </button>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                        <div className="w-12 h-12 rounded-xl bg-white border-2 border-slate-200 shadow-xs flex items-center justify-center p-1.5 overflow-hidden shrink-0">
                          {faviconUrl ? (
                            <img src={resolveMediaUrl(faviconUrl)} alt="Favicon" className="max-w-full max-h-full w-auto h-auto object-contain" />
                          ) : (
                            <Globe className="w-5 h-5 text-slate-300" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold flex items-center space-x-1.5 cursor-pointer shadow-sm transition-all active:scale-98 whitespace-nowrap shrink-0">
                              <Upload className="w-3 h-3" />
                              <span>Upload Favicon</span>
                              <input
                                type="file"
                                accept="image/png,image/x-icon,image/svg+xml,image/jpeg,image/webp,.ico"
                                className="hidden"
                                onChange={(e) => {
                                  if (e.target.files?.[0]) {
                                    const file = e.target.files[0];
                                    handleFileUpload(file, (url) => {
                                      setFaviconUrl(url);
                                      const cleanName = file.name ? file.name.replace(/\.[^/.]+$/, '') : 'Favicon';
                                      const updated = saveItemToLocalStorageVault(VAULT_STORAGE_KEY, cleanName, url);
                                      setVaultPlatformLogos(updated);
                                    });
                                  }
                                }}
                              />
                            </label>

                            <button
                              type="button"
                              onClick={() => setIsVaultFaviconOpen(!isVaultFaviconOpen)}
                              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center space-x-1.5 cursor-pointer shadow-2xs transition-all whitespace-nowrap shrink-0"
                            >
                              <Sparkles className="w-3 h-3 text-amber-600" />
                              <span>Choose from Vault</span>
                            </button>
                          </div>

                          <input
                            type="text"
                            value={faviconUrl}
                            onChange={(e) => setFaviconUrl(e.target.value)}
                            placeholder="Or paste Favicon Image URL (https://...)"
                            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-[11px] text-slate-700 font-mono focus:outline-none focus:border-amber-500"
                          />
                        </div>
                      </div>

                      {isVaultFaviconOpen && (
                        <div className="pt-3 border-t border-slate-200 space-y-2 animate-fadeIn">
                          {vaultPlatformLogos.length > 0 ? (
                            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                              {vaultPlatformLogos.map((v) => {
                                const isSelected = faviconUrl === v.url;
                                return (
                                  <div
                                    key={v.id || v.url}
                                    onClick={() => {
                                      setFaviconUrl(v.url);
                                      setIsVaultFaviconOpen(false);
                                    }}
                                    className={`p-2 rounded-xl border flex flex-col items-center space-y-1 cursor-pointer transition-all ${
                                      isSelected
                                        ? 'border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/20'
                                        : 'border-slate-200 bg-white hover:border-amber-300'
                                    }`}
                                  >
                                    <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-100 p-0.5 flex items-center justify-center overflow-hidden">
                                      <img src={resolveMediaUrl(v.url)} alt={v.name} className="max-w-full max-h-full object-contain" />
                                    </div>
                                    <span className="text-[9px] font-bold text-slate-700 truncate w-full text-center">{v.name}</span>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-[10px] text-slate-500 text-center py-2">
                              Vault is empty — upload a favicon image above to store it here.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Column 2: Mobile App Splash Screen Provisioning & Live Preview */}
                <div className="space-y-4 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs min-w-0">
                  <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider font-cinzel">
                      Mobile Splash Screen Provisioning
                    </h4>
                  </div>

                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Customize the customer app launch splash screen. Changes reflect live without app rebuild.
                  </p>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Top Security Session Badge
                      </label>
                      <input
                        type="text"
                        value={splashBadge}
                        onChange={(e) => setSplashBadge(e.target.value)}
                        placeholder="Leave blank to hide badge"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-semibold focus:outline-none focus:bg-white focus:border-amber-500 shadow-2xs"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                          Splash Brand Title
                        </label>
                        <input
                          type="text"
                          value={splashTitle}
                          onChange={(e) => setSplashTitle(e.target.value)}
                          placeholder="e.g. Recarz / AutoVault"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-semibold focus:outline-none focus:bg-white focus:border-amber-500 shadow-2xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                          Splash Tagline / Subtitle
                        </label>
                        <input
                          type="text"
                          value={splashSubtitle}
                          onChange={(e) => setSplashSubtitle(e.target.value)}
                          placeholder="e.g. Curated Luxury Showrooms"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-semibold focus:outline-none focus:bg-white focus:border-amber-500 shadow-2xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Completion Welcome Message (100% Load)
                      </label>
                      <input
                        type="text"
                        value={splashWelcomeText}
                        onChange={(e) => setSplashWelcomeText(e.target.value)}
                        placeholder="e.g. Welcome to Recarz"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-semibold focus:outline-none focus:bg-white focus:border-amber-500 shadow-2xs"
                      />
                    </div>

                    {/* ENTIRE SPLASH SCREEN IMAGE (FULL SCREEN BACKGROUND / POSTER) */}
                    <div className="space-y-3 p-3.5 bg-slate-50/90 rounded-2xl border-2 border-amber-300/80 shadow-xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                        <div className="flex items-center space-x-1.5 min-w-0">
                          <ImageIcon className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <label className="block text-[11px] font-black text-slate-800 uppercase tracking-wider font-cinzel leading-snug">
                            Entire Splash Screen Image (Poster / Background)
                          </label>
                        </div>
                        {splashImageUrl ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSplashImageUrl('');
                              setSplashMode('fullscreen');
                              setSplashHideText(false);
                            }}
                            className="text-[10px] font-bold text-red-600 hover:text-red-700 cursor-pointer self-start sm:self-auto shrink-0 whitespace-nowrap"
                          >
                            Remove Entire Image
                          </button>
                        ) : (
                          <span className="text-[10px] font-semibold text-slate-400 self-start sm:self-auto shrink-0">
                            {logoUrl ? 'Using Brand Logo' : 'Default Dark Theme'}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-start gap-3.5">
                        {/* Live Mobile Aspect Thumbnail */}
                        <div className="w-16 h-22 min-w-[4rem] max-w-[4rem] rounded-xl bg-slate-900 border-2 border-amber-500/40 shadow-xs flex items-center justify-center p-0.5 overflow-hidden shrink-0 relative">
                          {splashImageUrl ? (
                            <img src={resolveMediaUrl(splashImageUrl)} alt="Splash Image" className="w-full h-full object-cover rounded-lg" />
                          ) : logoUrl ? (
                            <img src={resolveMediaUrl(logoUrl)} alt="Brand Logo" className="max-w-full max-h-full w-auto h-auto object-contain" />
                          ) : (
                            <span className="text-[9px] font-black text-amber-400 font-cinzel text-center">
                              No Image
                            </span>
                          )}
                          {splashImageUrl && (
                            <span className="absolute bottom-1 right-1 px-1 py-0.2 bg-black/80 rounded text-[7.5px] font-bold text-emerald-400 uppercase">
                              Active
                            </span>
                          )}
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold flex items-center space-x-1.5 cursor-pointer shadow-sm transition-all active:scale-98 whitespace-nowrap shrink-0">
                              <Upload className="w-3 h-3" />
                              <span>Upload Entire Image</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  if (e.target.files?.[0]) {
                                    const file = e.target.files[0];
                                    handleFileUpload(file, (url) => {
                                      setSplashImageUrl(url);
                                      setSplashMode('fullscreen');
                                      const cleanName = file.name ? file.name.replace(/\.[^/.]+$/, '') : 'Full Splash Poster';
                                      const updated = saveItemToLocalStorageVault(VAULT_STORAGE_KEY, cleanName, url);
                                      setVaultPlatformLogos(updated);
                                    });
                                  }
                                }}
                              />
                            </label>

                            <button
                              type="button"
                              onClick={() => setIsVaultSplashOpen(!isVaultSplashOpen)}
                              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center space-x-1.5 cursor-pointer shadow-2xs transition-all whitespace-nowrap shrink-0"
                            >
                              <Sparkles className="w-3 h-3 text-amber-600" />
                              <span>Choose from Vault</span>
                              {vaultPlatformLogos.length > 0 && (
                                <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[9px] bg-amber-100 text-amber-900 border border-amber-200 font-bold">
                                  {vaultPlatformLogos.length}
                                </span>
                              )}
                            </button>
                          </div>

                          <p className="text-[10px] text-slate-500 leading-snug">
                            Upload any full wallpaper, car poster, or bespoke artwork to transform the entire mobile splash screen.
                          </p>

                          {/* Mode Options when image is set */}
                          {splashImageUrl && (
                            <div className="pt-1.5 flex flex-wrap items-center gap-2">
                              {/* Layout Mode Pill */}
                              <div className="flex items-center rounded-lg bg-slate-200/90 p-0.5 text-[10px] font-bold">
                                <button
                                  type="button"
                                  onClick={() => setSplashMode('fullscreen')}
                                  className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                                    splashMode === 'fullscreen'
                                      ? 'bg-amber-600 text-white shadow-2xs'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  Entire Screen (Cover)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSplashMode('emblem')}
                                  className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                                    splashMode === 'emblem'
                                      ? 'bg-amber-600 text-white shadow-2xs'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  Center Box
                                </button>
                              </div>

                              {/* Hide Text Toggle */}
                              {splashMode === 'fullscreen' && (
                                <button
                                  type="button"
                                  onClick={() => setSplashHideText(!splashHideText)}
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-all cursor-pointer ${
                                    splashHideText
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                      : 'bg-white text-slate-600 border-slate-300'
                                  }`}
                                >
                                  {splashHideText ? '✓ Clean Poster (Text Hidden)' : 'Show Text Overlay'}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Vault Dropdown for Splash Image */}
                      {isVaultSplashOpen && (
                        <div className="pt-2.5 border-t border-slate-200 space-y-2 animate-fadeIn">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-1.5">
                              <Sparkles className="w-3 h-3 text-amber-600" />
                              <p className="text-[10px] font-extrabold text-slate-800 uppercase tracking-wider font-cinzel">
                                Saved Vault (Local Storage)
                              </p>
                              <span className="text-[9px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                                {vaultPlatformLogos.length} {vaultPlatformLogos.length === 1 ? 'Asset' : 'Assets'}
                              </span>
                            </div>
                            <span className="text-[9px] text-slate-400 font-semibold">
                              Click to use as entire splash image
                            </span>
                          </div>

                          {vaultPlatformLogos.length > 0 ? (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {vaultPlatformLogos.map((v) => {
                                const isSelected = splashImageUrl === v.url || (!splashImageUrl && logoUrl === v.url);
                                return (
                                  <div
                                    key={v.id || v.url}
                                    onClick={() => {
                                      setSplashImageUrl(v.url);
                                      setSplashMode('fullscreen');
                                      setIsVaultSplashOpen(false);
                                    }}
                                    className={`p-2 rounded-xl border flex flex-col items-center space-y-1.5 transition-all cursor-pointer relative group ${
                                      isSelected
                                        ? 'border-amber-500 bg-amber-50/70 shadow-sm ring-2 ring-amber-500/20'
                                        : 'border-slate-200 bg-white hover:border-amber-300 hover:shadow-2xs'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const updated = removeItemFromLocalStorageVault(VAULT_STORAGE_KEY, v.id || v.url);
                                        setVaultPlatformLogos(updated);
                                      }}
                                      className="absolute top-1 right-1 p-0.5 rounded-md bg-white/90 hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors shadow-2xs cursor-pointer opacity-80 group-hover:opacity-100"
                                      title="Delete from Vault"
                                    >
                                      <Trash2 className="w-2.5 h-2.5" />
                                    </button>

                                    <div className="w-10 h-10 rounded-lg bg-slate-900 border border-slate-800 p-0.5 flex items-center justify-center overflow-hidden shrink-0">
                                      <img src={v.url} alt={v.name} className="max-w-full max-h-full w-auto h-auto object-contain" />
                                    </div>

                                    <div className="w-full text-center">
                                      <span className="text-[9px] font-bold text-slate-800 truncate block w-full">
                                        {v.name}
                                      </span>
                                      {isSelected ? (
                                        <span className="text-[8px] font-black text-amber-700 uppercase tracking-tight flex items-center justify-center space-x-0.5 mt-0.5">
                                          <Check className="w-2 h-2" />
                                          <span>Active Splash</span>
                                        </span>
                                      ) : (
                                        <span className="text-[8px] text-slate-400 font-medium">Use for Splash</span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="p-3 bg-white rounded-xl border border-dashed border-amber-300 text-center space-y-1">
                              <p className="text-[10px] font-bold text-amber-900">Your Local Storage Vault is Empty</p>
                              <p className="text-[9px] text-slate-500">
                                Upload any image using "Upload Entire Image" or Brand Logo to save it in your Vault for 1-click reuse!
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>


                  {/* Live Mobile Splash Preview Frame */}
                  <div className="pt-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                      Live Customer Mobile Splash Preview (Entire Screen View):
                    </span>
                    <div 
                      className="relative rounded-2xl bg-[#070A10] p-5 text-white flex flex-col items-center justify-between border border-slate-800 shadow-inner min-h-[260px] overflow-hidden select-none bg-contain bg-center bg-no-repeat transition-all duration-300"
                      style={{
                        backgroundImage: (splashImageUrl && splashMode === 'fullscreen') ? `url(${resolveMediaUrl(splashImageUrl)})` : undefined
                      }}
                    >
                      {/* Full-Screen Scrim Vignette Overlay when full image is used */}
                      {splashImageUrl && splashMode === 'fullscreen' ? (
                        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/80 via-slate-950/40 to-slate-950/90 pointer-events-none" />
                      ) : (
                        /* Ambient Glow for non-fullscreen */
                        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-36 bg-amber-500/15 rounded-full blur-2xl pointer-events-none" />
                      )}

                      {/* Top Badge (Only rendered if configured) */}
                      {splashBadge ? (
                        <div className="relative z-10 flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-black/40 border border-white/15 backdrop-blur-md shadow-xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span className="text-[8.5px] font-bold tracking-widest text-slate-200 uppercase">
                            {splashBadge}
                          </span>
                        </div>
                      ) : null}

                      {/* Center Content */}
                      <div className="relative z-10 flex flex-col items-center text-center my-2 space-y-1.5">
                        {!splashHideText && (
                          <>
                            {/* Emblem Box (if emblem mode or no full screen) */}
                            {splashMode === 'emblem' || !splashImageUrl ? (
                              <div className="w-12 h-12 rounded-xl bg-slate-900/90 border border-amber-500/30 p-1 flex items-center justify-center shadow-lg">
                                {splashImageUrl ? (
                                  <img src={resolveMediaUrl(splashImageUrl)} alt="Splash Emblem" className="w-full h-full object-contain" />
                                ) : logoUrl ? (
                                  <img src={resolveMediaUrl(logoUrl)} alt="Logo" className="w-full h-full object-contain" />
                                ) : (
                                  <span className="text-base font-black font-cinzel text-amber-400">
                                    {(splashTitle || brandName || 'RZ').slice(0, 2).toUpperCase()}
                                  </span>
                                )}
                              </div>
                            ) : null}

                            <div className="drop-shadow-md">
                              <h4 className="text-sm font-black tracking-widest text-white font-cinzel uppercase">
                                {(splashTitle || brandName).toLowerCase().includes('recarz') ? (
                                  <>REC<span className="text-amber-500">ARZ</span></>
                                ) : (
                                  splashTitle || brandName
                                )}
                              </h4>
                              <p className="text-[9px] font-bold text-amber-200/90 tracking-widest uppercase">
                                {splashSubtitle || tagline}
                              </p>
                            </div>
                          </>
                        )}
                      </div>

                      {/* Bottom Footer Info & Loading bar */}
                      <div className="relative z-10 flex flex-col items-center space-y-1.5 text-center w-full max-w-[200px]">
                        <div className="h-1 w-full bg-white/20 rounded-full overflow-hidden p-0.5 backdrop-blur-md">
                          <div className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full w-3/4 shadow-sm" />
                        </div>
                        <span className="text-[8.5px] font-medium text-amber-400 animate-pulse bg-black/40 px-2 py-0.5 rounded-md backdrop-blur-xs">
                          {splashWelcomeText || `Welcome to ${splashTitle || brandName}`}
                        </span>
                        <div className="flex items-center space-x-1 text-[8px] text-slate-400">
                          <span>Tap to enter</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

                {/* Full-Width Section: Concierge Routing & App Feature Provisions (3 Cards Per Row) */}
                <div className="lg:col-span-2 space-y-4 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs min-w-0">
                  <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
                    <Phone className="w-4 h-4 text-amber-600" />
                    <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider font-cinzel">
                      Concierge Routing & Mobile Services
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-amber-50/70 border border-amber-200/80">
                    <div>
                      <label className="block text-[10px] font-bold text-amber-900 uppercase tracking-wider mb-1">
                        Concierge Calling Phone *
                      </label>
                      <input
                        type="text"
                        value={conciergePhone}
                        onChange={(e) => setConciergePhone(e.target.value)}
                        placeholder="+91 98201 44820"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500 shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-emerald-900 uppercase tracking-wider mb-1">
                        Concierge WhatsApp Number *
                      </label>
                      <input
                        type="text"
                        value={conciergeWhatsApp}
                        onChange={(e) => setConciergeWhatsApp(e.target.value)}
                        placeholder="+91 98201 44820"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500 shadow-2xs"
                      />
                    </div>
                  </div>

                  {(staleBackendWarning || codeUpdatedOnDisk) && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-900 text-[11px] font-bold flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-start space-x-2">
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <p>
                            {staleBackendWarning
                              ? 'Live server is still running an older Node.js process from before your last Git pull, so the new toggle was not saved yet.'
                              : 'Updated server code was pulled to disk, but the live Node.js process has not reloaded yet.'}
                          </p>
                          {restartStatusMsg && (
                            <p className="text-[10px] font-semibold text-red-700">
                              {restartStatusMsg}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isRestartingServer}
                        onClick={handleRestartLiveServer}
                        className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-[10px] font-extrabold uppercase tracking-wider flex items-center justify-center space-x-1.5 shrink-0 cursor-pointer transition-colors"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isRestartingServer ? 'animate-spin' : ''}`} />
                        <span>{isRestartingServer ? 'Restarting...' : 'Restart Server Now'}</span>
                      </button>
                    </div>
                  )}

                  {/* 3-Column Feature Toggles Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {/* 1. VIP Doorstep Mobile Van Service */}
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between gap-2.5 hover:border-amber-200 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-900 flex items-center space-x-1.5 leading-snug">
                          <Truck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>Doorstep Mobile Van Service</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setEnableDoorstepService(!enableDoorstepService)}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                            enableDoorstepService
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          <span>{enableDoorstepService ? 'Enabled' : 'Disabled'}</span>
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
                        Allow customers to select VIP Doorstep Concierge Van at their residence.
                      </p>
                    </div>

                    {/* 2. Direct Online Vehicle Marketplace */}
                    <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200 flex flex-col justify-between gap-2.5 hover:border-blue-300 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-900 flex items-center space-x-1.5 leading-snug">
                          <Car className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>Direct Online Vehicle Marketplace</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setEnableOnlineSales(!enableOnlineSales)}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                            enableOnlineSales
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          <span>{enableOnlineSales ? 'Enabled' : 'Disabled'}</span>
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
                        Allow customers to submit direct owner listings and display the Online Marketplace tab.
                      </p>
                    </div>

                    {/* 3. Razorpay Payment Gateway */}
                    <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 flex flex-col justify-between gap-2.5 hover:border-amber-300 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-900 flex items-center space-x-1.5 leading-snug">
                          <CreditCard className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>Razorpay Payment Gateway</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsRazorpayModalOpen(true)}
                          className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-slate-900 text-amber-400 hover:bg-slate-800 transition-all cursor-pointer shrink-0 border border-amber-400/30"
                        >
                          <span>Configure</span>
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
                        Configure Key ID, Secret & online listing charges (₹{currentSettings?.onlineListingFee || 2999} / {currentSettings?.onlineListingDurationDays || 30} Days).
                      </p>
                    </div>

                    {/* 4. 150-Point Inspection Report Tab */}
                    <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200 flex flex-col justify-between gap-2.5 hover:border-emerald-300 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-900 flex items-center space-x-1.5 leading-snug">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>150-Point Inspection Report Tab</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setEnableInspectionReport(!enableInspectionReport)}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                            enableInspectionReport
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          <span>{enableInspectionReport ? 'Enabled' : 'Disabled'}</span>
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
                        Show or hide the 150-Pt Report tab and inspection scores across the app.
                      </p>
                    </div>

                    {/* 5. EMI Finance Calculator Tab */}
                    <div className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-200 flex flex-col justify-between gap-2.5 hover:border-amber-300 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-900 flex items-center space-x-1.5 leading-snug">
                          <CreditCard className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>EMI Finance Calculator Tab</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setEnableEmiCalculator(!enableEmiCalculator)}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                            enableEmiCalculator
                              ? 'bg-amber-600 text-white shadow-xs'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          <span>{enableEmiCalculator ? 'Enabled' : 'Disabled'}</span>
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
                        Show or hide the EMI Calculator tab (if both tabs are hidden, specs display directly).
                      </p>
                    </div>

                    {/* 6. Service & Detailing Suite Tab */}
                    <div className="p-3.5 rounded-xl bg-cyan-50/50 border border-cyan-200 flex flex-col justify-between gap-2.5 hover:border-cyan-300 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-900 flex items-center space-x-1.5 leading-snug">
                          <Sparkles className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                          <span>Service & Detailing Suite Tab</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const nextVal = !enableServiceSuite;
                            setEnableServiceSuite(nextVal);
                            saveSettingPatch({ enableServiceSuite: nextVal });
                          }}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                            enableServiceSuite
                              ? 'bg-cyan-600 text-white shadow-xs'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          <span>{enableServiceSuite ? 'Enabled' : 'Disabled'}</span>
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
                        Show or hide the Service (Car Wash & Detailing) tab and Care & Spa bookings in the Customer App.
                      </p>
                    </div>

                    {/* 7. Vehicle Exchange / Trade-In */}
                    <div className="p-3.5 rounded-xl bg-purple-50/50 border border-purple-200 flex flex-col justify-between gap-2.5 hover:border-purple-300 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-900 flex items-center space-x-1.5 leading-snug">
                          <Car className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                          <span>Vehicle Exchange / Trade-In</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const nextVal = !enableExchange;
                            setEnableExchange(nextVal);
                            saveSettingPatch({ enableExchange: nextVal });
                          }}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                            enableExchange
                              ? 'bg-purple-600 text-white shadow-xs'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          <span>{enableExchange ? 'Enabled' : 'Disabled'}</span>
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
                        Show or hide Exchange / Trade-In options in the Customer App's Sell & Profile screens.
                      </p>
                    </div>

                    {/* 8. Customer App Login Prompt Toggle */}
                    <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200 flex flex-col justify-between gap-2.5 hover:border-emerald-300 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-900 flex items-center space-x-1.5 leading-snug">
                          <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>Customer Login Prompt</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const nextVal = !enableCustomerLogin;
                            setEnableCustomerLogin(nextVal);
                            saveSettingPatch({ enableCustomerLogin: nextVal });
                          }}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                            enableCustomerLogin
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          <span>{enableCustomerLogin ? 'Enabled' : 'Disabled'}</span>
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
                        Prompt customers with the login page on gated actions &amp; Profile. When disabled, login prompts are bypassed completely.
                      </p>
                    </div>

                    {/* 9. Customer App Quick Demo Mode */}
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between gap-2.5 hover:border-amber-200 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-900 flex items-center space-x-1.5 leading-snug">
                          <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>Customer App Quick Demo Mode</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setDemoAuthMode(!demoAuthMode)}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                            demoAuthMode
                              ? 'bg-amber-600 text-white shadow-xs'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          <span>{demoAuthMode ? 'Demo Active' : 'Live Carrier'}</span>
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
                        Enable 1-click test sign-in & bypass carrier SMS in Customer Mobile App.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
          </form>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-4 sm:px-6 md:px-8 py-3 sm:py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 flex-shrink-0">
          <span className="text-[11px] text-slate-500 font-medium leading-snug">
            Dropdown options & brand logos sync live.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 sm:px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap shrink-0"
          >
            Close Master
          </button>
        </div>
      </div>

      {/* Dedicated Razorpay Payment Gateway Configuration Modal */}
      <RazorpayConfigModal
        isOpen={isRazorpayModalOpen}
        onClose={() => setIsRazorpayModalOpen(false)}
        onSettingsUpdated={onSettingsUpdated}
      />
    </div>
  );
}
