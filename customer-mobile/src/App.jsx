import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import HomeScreen from './components/HomeScreen';
import CarDetailScreen from './components/CarDetailScreen';
import VideoCallScreen from './components/VideoCallScreen';
import NotificationsScreen from './components/NotificationsScreen';
import SavedScreen from './components/SavedScreen';
import ProfileScreen from './components/ProfileScreen';
import PushBanner from './components/PushBanner';
import InquiryModal from './components/InquiryModal';
import AppointmentTourScreen from './components/AppointmentTourScreen';
import FleetCatalogScreen from './components/FleetCatalogScreen';
import TestDriveCalendarModal from './components/TestDriveCalendarModal';
import ShowroomsLocatorModal from './components/ShowroomsLocatorModal';
import AuthModal from './components/AuthModal';
import ServicesScreen from './components/ServicesScreen';
import ConciergeChatModal from './components/ConciergeChatModal';
import VideoTourSchedulerModal from './components/VideoTourSchedulerModal';
import OnlineMarketScreen from './components/OnlineMarketScreen';
import SellExchangeModal from './components/SellExchangeModal';
import VipProfileModal from './components/VipProfileModal';
import AppSplashScreen from './components/AppSplashScreen';
import { Smartphone, Monitor, Video, Radio, MessageSquare, X } from 'lucide-react';
import { API_BASE_URL, getSocketUrl, applyDocumentMeta } from './utils/format';

export default function App() {
  const mainScrollRef = useRef(null);
  const [activeTab, setActiveTab] = useState('discover');
  const [selectedCar, setSelectedCar] = useState(null);

  const handleNavigate = (tab) => {
    setActiveTab(tab);
    setSelectedCar(null);
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'instant' });
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [activeTab, selectedCar]);
  const [cars, setCars] = useState([]);
  const [showrooms, setShowrooms] = useState([]);
  const [selectedShowroomId, setSelectedShowroomId] = useState('all');
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('autovault_platform_settings');
      if (saved) return JSON.parse(saved);
    } catch {}
    return { brandName: 'AutoVault', logoUrl: null, tagline: '' };
  });
  const [savedCarIds, setSavedCarIds] = useState(['car-001']);
  const [notifications, setNotifications] = useState([]);
  const [latestPush, setLatestPush] = useState(null);
  const [socket, setSocket] = useState(null);
  const [activeVideoCallCar, setActiveVideoCallCar] = useState(null);
  const [isTestDriveModalOpen, setIsTestDriveModalOpen] = useState(false);
  const [testDriveTargetCar, setTestDriveTargetCar] = useState(null);
  const [isVideoSchedulerOpen, setIsVideoSchedulerOpen] = useState(false);
  const [videoSchedulerTargetCar, setVideoSchedulerTargetCar] = useState(null);
  const [pendingActionAfterAuth, setPendingActionAfterAuth] = useState(null);
  const [isInquiryModalOpen, setIsInquiryModalOpen] = useState(false);
  const [inquiryTargetCar, setInquiryTargetCar] = useState(null);
  const [isPhoneFrame, setIsPhoneFrame] = useState(true);
  const [isLocatorOpen, setIsLocatorOpen] = useState(false);
  const [locatorTargetShowroomId, setLocatorTargetShowroomId] = useState(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authDefaultChannel, setAuthDefaultChannel] = useState('whatsapp');
  const [isConciergeChatOpen, setIsConciergeChatOpen] = useState(false);
  const [openProfileModalTrigger, setOpenProfileModalTrigger] = useState(0);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isSellExchangeOpen, setIsSellExchangeOpen] = useState(false);
  const [sellExchangeType, setSellExchangeType] = useState('sell');
  const [sellExchangeOriginTab, setSellExchangeOriginTab] = useState('online-market');
  const [liveAppointment, setLiveAppointment] = useState(null);
  const [showSplashScreen, setShowSplashScreen] = useState(true);
  const [isMobileScreen, setIsMobileScreen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.innerWidth <= 768 ||
      (window.matchMedia && window.matchMedia('(max-width: 768px)').matches) ||
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
    );
  });

  useEffect(() => {
    const handleResize = () => {
      const isMobile =
        window.innerWidth <= 768 ||
        (window.matchMedia && window.matchMedia('(max-width: 768px)').matches) ||
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      setIsMobileScreen(isMobile);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('autovault_customer') || localStorage.getItem('av_vip_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Connect to backend and listen for push notifications, WebRTC & branding events
  useEffect(() => {
    const newSocket = io(getSocketUrl(), {
      transports: ['polling', 'websocket']
    });
    setSocket(newSocket);

    newSocket.on('push-notification', (notif) => {
      console.log('[Customer App] Received Push Notification:', notif);
      setLatestPush(notif);
      setNotifications(prev => [notif, ...prev]);
    });

    // Appointment-based Live Consultation notification from Admin
    newSocket.on('appointment-live', (livePayload) => {
      console.log('[Customer App] Concierge is LIVE for appointment:', livePayload);
      setLiveAppointment(livePayload);
    });

    newSocket.on('appointment-ended', () => {
      setLiveAppointment(null);
    });

    // Real-time branding / logo settings update from Admin Panel
    newSocket.on('settings-updated', (newSettings) => {
      console.log('[Customer App] Settings updated:', newSettings);
      setSettings(newSettings);
      try {
        localStorage.setItem('autovault_platform_settings', JSON.stringify(newSettings));
      } catch {}
    });

    // Real-time showroom updates
    newSocket.on('showroom-created', (newSh) => {
      setShowrooms(prev => [...prev, newSh]);
    });

    newSocket.on('showroom-updated', (updatedSh) => {
      setShowrooms(prev => prev.map(s => s.id === updatedSh.id ? updatedSh : s));
    });

    newSocket.on('showroom-deleted', ({ id }) => {
      setShowrooms(prev => prev.filter(s => s.id !== id));
    });

    // Real-time car inventory updates
    newSocket.on('car-updated', (updatedCar) => {
      setCars(prev => prev.map(c => c.id === updatedCar.id ? updatedCar : c));
    });

    // Real-time live appointment cancellation / completion sync
    newSocket.on('inquiry-deleted', ({ id }) => {
      setLiveAppointment(prev => (prev?.appointmentId === id ? null : prev));
    });

    newSocket.on('inquiry-updated', (updated) => {
      if (updated && (updated.status === 'Completed' || updated.status === 'Did Not Happen')) {
        setLiveAppointment(prev => (prev?.appointmentId === updated.id ? null : prev));
      }
    });

    newSocket.on('notifications-cleared', () => {
      setNotifications([]);
      setLatestPush(null);
    });

    fetchCars();
    fetchShowrooms();
    fetchSettings();
    fetchNotifications();

    return () => {
      newSocket.disconnect();
    };
  }, []);

  // Live synchronization of current user profile & emailVerified status with backend DB
  useEffect(() => {
    if (!currentUser?.phone && !currentUser?.email) return;

    // Guard: If the user is currently verifying a new email, do not overwrite with old email from DB
    try {
      const pendingRaw = localStorage.getItem('autovault_pending_email_verification');
      if (pendingRaw) {
        const p = JSON.parse(pendingRaw);
        if (p?.email && (Date.now() - (p.timestamp || 0) < 15 * 60 * 1000)) {
          return;
        }
      }
    } catch {}

    const syncCurrentUser = async () => {
      try {
        const query = currentUser.phone 
          ? `phone=${encodeURIComponent(currentUser.phone)}` 
          : `email=${encodeURIComponent(currentUser.email)}`;
        const res = await fetch(`${API_BASE_URL}/api/auth/me?${query}`);
        const data = await res.json();
        if (data.success && data.user) {
          const isVerified = Boolean(data.user.emailVerified);
          if (currentUser.emailVerified !== isVerified || currentUser.email !== data.user.email) {
            const merged = {
              ...currentUser,
              ...data.user,
              emailVerified: isVerified
            };
            setCurrentUser(merged);
            localStorage.setItem('autovault_customer', JSON.stringify(merged));
            localStorage.setItem('av_vip_user', JSON.stringify(merged));
          }
        }
      } catch (err) {
        console.warn('Error syncing user profile:', err);
      }
    };
    syncCurrentUser();
  }, [currentUser?.phone]);

  const fetchCars = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/cars`);
      const data = await res.json();
      if (data.success) {
        setCars(data.data);
      }
    } catch (err) {
      console.error('Error fetching cars:', err);
    }
  };

  const fetchShowrooms = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/showrooms`);
      const data = await res.json();
      if (data.success) {
        setShowrooms(data.data);
      }
    } catch (err) {
      console.error('Error fetching showrooms:', err);
    }
  };

  // If only 1 showroom exists in system, do not use "all", bind directly to that showroom
  useEffect(() => {
    if (showrooms.length === 1) {
      setSelectedShowroomId(showrooms[0].id);
    } else if (showrooms.length > 1 && selectedShowroomId !== 'all' && !showrooms.some(s => s.id === selectedShowroomId)) {
      setSelectedShowroomId('all');
    }
  }, [showrooms]);

  // When online sales is disabled, gracefully redirect away from online-market tab to discover
  useEffect(() => {
    if (settings?.enableOnlineSales === false && activeTab === 'online-market') {
      setActiveTab('discover');
    }
  }, [settings?.enableOnlineSales, activeTab]);

  // Keep browser tab title, meta description & favicon synced with Admin settings
  useEffect(() => {
    const brand = settings?.brandName || 'AutoVault';
    applyDocumentMeta({
      title: settings?.siteTitle || `${brand} • Curated Luxury Fleet`,
      description: settings?.siteDescription,
      faviconUrl: settings?.faviconUrl
    });
  }, [settings?.brandName, settings?.siteTitle, settings?.siteDescription, settings?.faviconUrl]);

  const fetchSettings = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/settings`);
      const data = await res.json();
      if (data.success && data.data) {
        setSettings(data.data);
        try {
          localStorage.setItem('autovault_platform_settings', JSON.stringify(data.data));
        } catch {}
      }
    } catch (err) {
      console.error('Error fetching settings:', err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/notifications`);
      const data = await res.json();
      if (data.success) {
        setNotifications(data.data);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  const toggleSaveCar = (carId) => {
    setSavedCarIds(prev => 
      prev.includes(carId) ? prev.filter(id => id !== carId) : [...prev, carId]
    );
  };

  const handleOpenVideoScheduler = (car) => {
    const targetCar = car || visibleCars[0] || cars[0];
    if (!currentUser || !currentUser.emailVerified) {
      setPendingActionAfterAuth(() => (user) => {
        setVideoSchedulerTargetCar(targetCar);
        setIsVideoSchedulerOpen(true);
      });
      setIsAuthOpen(true);
      return;
    }
    setVideoSchedulerTargetCar(targetCar);
    setIsVideoSchedulerOpen(true);
  };

  const handleStartLiveTour = (car) => {
    // If user clicks to schedule a video tour, pull scheduler modal
    handleOpenVideoScheduler(car);
  };

  const handleSelectNotification = (notif) => {
    if (notif.targetCarId) {
      const target = cars.find(c => c.id === notif.targetCarId);
      if (target) {
        setSelectedCar(target);
        if (isOnlineListing(target)) {
          setActiveTab('online-market');
        } else {
          setActiveTab('discover');
        }
      }
    }
  };

  const handleInquirySubmit = async (inquiryData) => {
    try {
      await fetch(`${API_BASE_URL}/api/inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inquiryData)
      });
      fetchCars();
    } catch (err) {
      console.error('Error posting inquiry:', err);
    }
  };

  // Separate official showroom cars from direct online customer listings
  const isOnlineListing = (c) => Boolean(
    c.source === 'Online Sale' || 
    c.listingType === 'online' || 
    c.saleMethod === 'online'
  );

  const showroomCars = cars.filter(c => !isOnlineListing(c));
  const onlineCars = cars.filter(c => isOnlineListing(c));

  // Filter cars based on selected showroom from top dropdown (Showroom & Park n Sale cars only)
  const visibleCars = selectedShowroomId === 'all' || !selectedShowroomId
    ? showroomCars
    : showroomCars.filter(c => c.showroomId === selectedShowroomId);

  const activeShowroom = showrooms.find(s => s.id === selectedShowroomId);
  const savedCars = cars.filter(c => savedCarIds.includes(c.id));
  const unreadNotifCount = notifications.filter(n => !n.read).length;

  const handleClearNotifications = async () => {
    try {
      await fetch(`${API_BASE_URL}/api/notifications`, { method: 'DELETE' });
    } catch (e) {
      console.warn('Failed to clear notifications:', e);
    }
    setNotifications([]);
    setLatestPush(null);
  };

  const renderContent = () => {
    if (activeTab === 'notifications') {
      return (
        <NotificationsScreen
          notifications={notifications}
          onBack={() => setActiveTab('discover')}
          onSelectNotification={handleSelectNotification}
          onClearNotifications={handleClearNotifications}
        />
      );
    }

    if (isSellExchangeOpen) {
      return (
        <SellExchangeModal
          isOpen={true}
          defaultType={sellExchangeType}
          currentUser={currentUser}
          socket={socket}
          showrooms={showrooms}
          settings={settings}
          onClose={() => setIsSellExchangeOpen(false)}
          onSuccess={() => {
            setIsSellExchangeOpen(false);
            fetchCars();
          }}
        />
      );
    }

    if (selectedCar) {
      return (
        <CarDetailScreen
          car={selectedCar}
          showrooms={showrooms}
          settings={settings}
          currentUser={currentUser}
          socket={socket}
          onBack={() => setSelectedCar(null)}
          onStartLiveTour={handleStartLiveTour}
          onOpenAuth={() => setIsAuthOpen(true)}
          isSaved={savedCarIds.includes(selectedCar.id)}
          onToggleSave={toggleSaveCar}
          onRequestInquiry={(car) => {
            if (!currentUser || !currentUser.emailVerified) {
              setPendingActionAfterAuth(() => (user) => {
                setTestDriveTargetCar(car);
                setIsTestDriveModalOpen(true);
              });
              setIsAuthOpen(true);
              return;
            }
            setTestDriveTargetCar(car);
            setIsTestDriveModalOpen(true);
          }}
          onBookAppointment={handleInquirySubmit}
        />
      );
    }

    switch (activeTab) {
      case 'discover':
        return (
          <HomeScreen
            cars={visibleCars}
            onSelectCar={(car) => setSelectedCar(car)}
            onStartLiveTour={handleStartLiveTour}
            savedCarIds={savedCarIds}
            onToggleSave={toggleSaveCar}
            activeShowroom={activeShowroom}
            onExploreFleet={() => setActiveTab('fleet')}
            onOpenLocator={() => setIsLocatorOpen(true)}
          />
        );
      case 'fleet':
        return (
          <FleetCatalogScreen
            cars={visibleCars}
            onSelectCar={(car) => setSelectedCar(car)}
            onStartLiveTour={handleStartLiveTour}
            savedCarIds={savedCarIds}
            onToggleSave={toggleSaveCar}
            socket={socket}
            settings={settings}
          />
        );
      case 'online-market':
        return (
          <OnlineMarketScreen
            cars={onlineCars}
            onSelectCar={(car) => setSelectedCar(car)}
            onOpenSellModal={() => {
              setSellExchangeOriginTab('online-market');
              setSellExchangeType('sell');
              setIsSellExchangeOpen(true);
            }}
            savedCarIds={savedCarIds}
            onToggleSave={toggleSaveCar}
            settings={settings}
          />
        );
      case 'services':
        return (
          <ServicesScreen
            currentUser={currentUser}
            showrooms={showrooms}
            selectedShowroomId={selectedShowroomId}
            activeShowroom={activeShowroom}
            socket={socket}
            settings={settings}
            onOpenAuth={() => setIsAuthOpen(true)}
          />
        );
      case 'live-tour':
        return (
          <AppointmentTourScreen
            cars={visibleCars.length > 0 ? visibleCars : cars}
            onStartLiveTour={handleStartLiveTour}
            onBookAppointment={handleInquirySubmit}
            currentUser={currentUser}
          />
        );
      case 'saved':
        return (
          <SavedScreen
            savedCars={savedCars}
            onSelectCar={(car) => setSelectedCar(car)}
            onToggleSave={toggleSaveCar}
          />
        );
      case 'profile':
        return (
          <ProfileScreen
            cars={cars}
            currentUser={currentUser}
            socket={socket}
            settings={settings}
            showrooms={showrooms}
            onOpenSellModal={(type) => {
              setSellExchangeOriginTab('profile');
              setSellExchangeType(type || 'sell');
              setIsSellExchangeOpen(true);
            }}
            onOpenAuth={(ch) => {
              setAuthDefaultChannel(ch || 'whatsapp');
              setIsAuthOpen(true);
            }}
            onAuthSuccess={(user) => {
              setCurrentUser(user);
              try {
                localStorage.setItem('autovault_customer', JSON.stringify(user));
                localStorage.setItem('av_vip_user', JSON.stringify(user));
              } catch {}
            }}
            onSignOut={() => {
              try {
                localStorage.removeItem('autovault_customer');
                localStorage.removeItem('av_vip_user');
              } catch {}
              setCurrentUser(null);
            }}
            liveAppointment={liveAppointment}
            onNavigate={handleNavigate}
            onStartLiveTour={(car) => {
              setActiveVideoCallCar(car || cars[0]);
              setActiveTab('call');
            }}
            onOpenTestDriveModal={(car) => {
              if (!currentUser || !currentUser.emailVerified) {
                setPendingActionAfterAuth(() => (user) => {
                  setTestDriveTargetCar(car || cars[0]);
                  setIsTestDriveModalOpen(true);
                });
                setIsAuthOpen(true);
                return;
              }
              setTestDriveTargetCar(car || cars[0]);
              setIsTestDriveModalOpen(true);
            }}
            openProfileModalTrigger={openProfileModalTrigger}
            onOpenProfileModal={() => setIsProfileModalOpen(true)}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div
      className={`w-full ${
        isMobileScreen
          ? 'h-[100dvh] max-h-[100dvh] bg-white p-0 m-0'
          : 'h-screen max-h-screen bg-[#F1F5F9] py-2 sm:py-3'
      } flex flex-col items-center justify-center overflow-hidden`}
    >
      {/* Top Desktop Helper Toolbar (Hidden on actual mobile devices) */}
      {!isMobileScreen && (
        <div className="hidden sm:flex items-center justify-between w-full max-w-md px-4 mb-1.5 text-xs text-slate-500 shrink-0">
          <span className="font-bold font-cinzel text-amber-700 tracking-wider">
            {settings?.brandName || 'AutoVault'} Customer App
          </span>
          <button
            onClick={() => setIsPhoneFrame(!isPhoneFrame)}
            className="flex items-center space-x-1.5 hover:text-slate-900 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs font-semibold cursor-pointer"
          >
            {isPhoneFrame ? <Monitor className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
            <span>{isPhoneFrame ? 'Full Width' : 'Phone Frame'}</span>
          </button>
        </div>
      )}

      {/* Mobile Shell / Phone Frame Mockup (Full-bleed edgeless on real mobile screens) */}
      <div
        className={`w-full bg-white text-slate-900 flex flex-col relative transition-all ${
          isMobileScreen
            ? 'w-full h-full max-w-none max-h-none rounded-none border-0 shadow-none overflow-hidden'
            : isPhoneFrame
            ? 'max-w-md h-full max-h-[calc(100vh-2.5rem)] rounded-[36px] sm:rounded-[44px] border-[6px] sm:border-[8px] border-slate-300 shadow-2xl overflow-hidden'
            : 'max-w-lg h-full max-h-screen shadow-xl overflow-hidden'
        }`}
      >
        {/* Native App Launch / Splash Loading Screen */}
        {showSplashScreen && (
          <AppSplashScreen
            onFinish={() => setShowSplashScreen(false)}
            brandName={settings?.brandName}
            logoUrl={settings?.logoUrl}
            settings={settings}
          />
        )}

        {/* Dynamic Island / iPhone Speaker notch: ONLY shown on desktop preview, NEVER on actual phone! */}
        {!isMobileScreen && isPhoneFrame && (
          <div className="w-28 h-6 bg-slate-900 rounded-full mx-auto mt-2.5 shrink-0 flex items-center justify-center z-40 relative">
            <div className="w-2.5 h-2.5 rounded-full bg-slate-800 ml-auto mr-3"></div>
          </div>
        )}

        {/* Floating Real-Time Push Notification Banner */}
        <PushBanner
          notification={latestPush}
          onClose={() => setLatestPush(null)}
          onSelectNotification={handleSelectNotification}
        />

        {/* Floating Real-Time Appointment Live Alert (Requested: admin clicks appointment and then goes live) */}
        {liveAppointment && (
          <div className="absolute top-12 left-4 right-4 z-40 bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 text-white p-3 rounded-2xl shadow-2xl border border-white/30 flex items-center justify-between animate-fadeIn">
            <div className="flex items-center space-x-2.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping flex-shrink-0"></span>
              <div className="min-w-0">
                <p className="text-[10px] uppercase font-black tracking-widest text-amber-200">
                  Concierge is Live Now
                </p>
                <p className="text-xs font-bold truncate">
                  {liveAppointment.carTitle}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-1.5 ml-2 flex-shrink-0">
              <button
                onClick={() => {
                  if (!currentUser) {
                    setIsAuthOpen(true);
                    return;
                  }
                  const car = cars.find(c => c.id === liveAppointment.carId) || {
                    id: liveAppointment.carId,
                    model: liveAppointment.carTitle,
                    make: 'AutoVault',
                    year: 2024,
                    price: 24800000,
                    images: ['https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=80']
                  };
                  setActiveVideoCallCar({ ...car, roomId: liveAppointment.roomId });
                }}
                className="bg-white text-red-600 font-extrabold text-[10px] px-3 py-1.5 rounded-xl uppercase shadow-md hover:bg-amber-50 cursor-pointer"
              >
                Join Walkaround
              </button>
              <button
                onClick={() => setLiveAppointment(null)}
                className="p-1 rounded-full text-white/80 hover:text-white hover:bg-black/20 transition-colors cursor-pointer"
                title="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* App Header with Logo & Showroom Dropdown */}
        {!selectedCar && !isSellExchangeOpen && activeTab !== 'notifications' && (
          <div className="shrink-0">
            <Header
              unreadCount={unreadNotifCount}
              onOpenNotifications={() => setActiveTab('notifications')}
              onSearchClick={() => setActiveTab('fleet')}
              showrooms={showrooms}
              selectedShowroomId={selectedShowroomId}
              onSelectShowroom={(id) => setSelectedShowroomId(id)}
              onOpenLocator={(shId) => {
                setLocatorTargetShowroomId(shId || null);
                setIsLocatorOpen(true);
              }}
              settings={settings}
              currentUser={currentUser}
              onOpenProfile={() => {
                if (!currentUser) {
                  setIsAuthOpen(true);
                } else {
                  setIsProfileModalOpen(true);
                }
              }}
            />
          </div>
        )}

        {/* Main Scrollable View */}
        <div 
          ref={mainScrollRef}
          className={`flex-1 min-h-0 ${(activeTab === 'fleet' && !selectedCar) || isSellExchangeOpen ? 'overflow-hidden flex flex-col' : 'overflow-y-auto no-scrollbar overscroll-contain'} ${activeTab === 'profile' && !currentUser ? 'flex flex-col' : ''}`}
          style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}
        >
          {renderContent()}
        </div>

        {/* Floating Concierge Chat Button (Dedicated Customer Concierge Chat) */}
        {!selectedCar && !activeVideoCallCar && !isProfileModalOpen && !isSellExchangeOpen && !isAuthOpen && (
          <button
            type="button"
            onClick={() => setIsConciergeChatOpen(true)}
            className="fixed right-5 z-40 bg-gradient-to-r from-slate-900 to-black text-amber-400 p-3.5 rounded-full shadow-2xl border-2 border-amber-500/80 hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center justify-center group"
            style={{ bottom: 'max(4rem, calc(3.5rem + env(safe-area-inset-bottom, 0px)))' }}
            title="Chat with AutoVault Concierge"
          >
            <MessageSquare className="w-5 h-5 text-amber-400" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white"></span>
          </button>
        )}

        {/* Sticky Mobile Bottom Navigation */}
        {!selectedCar && activeTab !== 'notifications' && (
          <BottomNav
            activeTab={
              isSellExchangeOpen 
                ? (sellExchangeOriginTab === 'online-market' && settings?.enableOnlineSales === false ? 'discover' : (sellExchangeOriginTab || 'discover'))
                : activeTab
            }
            setActiveTab={(tab) => {
              if (isSellExchangeOpen) {
                setIsSellExchangeOpen(false);
              }
              setActiveTab(tab);
            }}
            savedCount={savedCars.length}
            enableOnlineSales={settings?.enableOnlineSales !== false}
          />
        )}

        {/* 1-on-1 Live Video Walkaround Screen Modal */}
        {activeVideoCallCar && (
          <VideoCallScreen
            car={activeVideoCallCar}
            socket={socket}
            onEndCall={() => {
              setActiveVideoCallCar(null);
              setLiveAppointment(null);
            }}
          />
        )}

        {/* Dedicated Concierge Chat Modal */}
        <ConciergeChatModal
          isOpen={isConciergeChatOpen}
          onClose={() => setIsConciergeChatOpen(false)}
          currentUser={currentUser}
          socket={socket}
          settings={settings}
        />

        {/* Calendar-Based Test Drive & Inspection Booking Modal */}
        <TestDriveCalendarModal
          isOpen={isTestDriveModalOpen}
          car={testDriveTargetCar || cars[0]}
          cars={cars}
          showrooms={showrooms}
          onClose={() => setIsTestDriveModalOpen(false)}
          onBookTestDrive={handleInquirySubmit}
          currentUser={currentUser}
          socket={socket}
        />

        {/* General VIP Inquiry Modal */}
        <InquiryModal
          isOpen={isInquiryModalOpen}
          car={inquiryTargetCar}
          onClose={() => setIsInquiryModalOpen(false)}
          onSubmitInquiry={handleInquirySubmit}
          currentUser={currentUser}
        />

        {/* Showrooms Locator Modal with GPS Directions & Day-Wise Timings */}
        <ShowroomsLocatorModal
          isOpen={isLocatorOpen}
          targetShowroomId={locatorTargetShowroomId}
          onClose={() => {
            setIsLocatorOpen(false);
            setLocatorTargetShowroomId(null);
          }}
          showrooms={showrooms}
          cars={cars}
          onSelectShowroomAndBrowse={(shId) => {
            setSelectedShowroomId(shId);
            setActiveTab('discover');
          }}
        />

        {/* 1-on-1 Video Walkaround Scheduler Modal */}
        <VideoTourSchedulerModal
          isOpen={isVideoSchedulerOpen}
          car={videoSchedulerTargetCar || visibleCars[0] || cars[0]}
          showrooms={showrooms}
          onClose={() => setIsVideoSchedulerOpen(false)}
          onBookAppointment={handleInquirySubmit}
          currentUser={currentUser}
          socket={socket}
        />

        {/* SMS & WhatsApp OTP Authentication Modal */}
        <AuthModal
          isOpen={isAuthOpen}
          defaultChannel={authDefaultChannel}
          currentUser={currentUser}
          onClose={() => {
            setIsAuthOpen(false);
            setPendingActionAfterAuth(null);
          }}
          settings={settings}
          onAuthSuccess={(user) => {
            setCurrentUser(user);
            try {
              localStorage.setItem('autovault_customer', JSON.stringify(user));
              localStorage.setItem('av_vip_user', JSON.stringify(user));
            } catch {}
            setIsAuthOpen(false);
            if (pendingActionAfterAuth) {
              pendingActionAfterAuth(user);
              setPendingActionAfterAuth(null);
            }
          }}
        />

        {/* VIP Member Account Profile & Security Modal */}
        <VipProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          currentUser={currentUser}
          onSignOut={() => {
            try {
              localStorage.removeItem('autovault_customer');
              localStorage.removeItem('av_vip_user');
            } catch {}
            setCurrentUser(null);
            setIsProfileModalOpen(false);
          }}
          onUserUpdate={(updatedUser) => {
            setCurrentUser(updatedUser);
          }}
          settings={settings}
        />
      </div>
    </div>
  );
}
