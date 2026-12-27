import React, { useState, useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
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
import ShareListingModal from './components/ShareListingModal';
import { Smartphone, Monitor, Video, Radio, MessageSquare, X } from 'lucide-react';
import { API_BASE_URL, getSocketUrl, applyDocumentMeta } from './utils/format';
import { initAudioUnlock, playMessageSound } from './utils/sound';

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
  const [savedCarIds, setSavedCarIds] = useState(() => {
    try {
      const saved = localStorage.getItem('autovault_saved_car_ids');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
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
  const [shareTargetCar, setShareTargetCar] = useState(null);
  const deepLinkAppliedRef = useRef(false);
  const pendingDeepLinkCarIdRef = useRef((() => {
    if (typeof window === 'undefined') return '';
    try {
      const params = new URLSearchParams(window.location.search);
      const pathMatch = (window.location.pathname || '').match(/^\/car\/([^/?#]+)/);
      return params.get('car') || (pathMatch ? decodeURIComponent(pathMatch[1]) : '') || '';
    } catch {
      return '';
    }
  })());
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authDefaultChannel, setAuthDefaultChannel] = useState('whatsapp');
  const [isConciergeChatOpen, setIsConciergeChatOpen] = useState(false);
  const [hasUnreadConciergeMsg, setHasUnreadConciergeMsg] = useState(false);
  const isConciergeChatOpenRef = useRef(false);
  const currentUserPhoneRef = useRef('');
  const seenChatMsgIdsRef = useRef(new Set());
  const [openProfileModalTrigger, setOpenProfileModalTrigger] = useState(0);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isSellExchangeOpen, setIsSellExchangeOpen] = useState(false);
  const [sellExchangeType, setSellExchangeType] = useState('sell');
  const [sellExchangeOriginTab, setSellExchangeOriginTab] = useState('online-market');
  const [liveAppointment, setLiveAppointment] = useState(null);
  const isNativeMobileApp = (() => {
    try {
      return typeof Capacitor !== 'undefined' && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform();
    } catch {
      return false;
    }
  })();
  const [showSplashScreen, setShowSplashScreen] = useState(isNativeMobileApp);
  const [keyboardViewportHeight, setKeyboardViewportHeight] = useState(null);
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

  // Lock shell height cleanly to visualViewport when soft keyboard opens on iOS/Android
  // so inputs don't push the page upward or leave blank space above the keyboard
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const vv = window.visualViewport;
    if (!vv) return;

    const syncVisualViewport = () => {
      const isMobile = window.innerWidth <= 768 || /Android|webOS|iPhone|iPad|iPod/i.test(navigator.userAgent);
      if (!isMobile) {
        setKeyboardViewportHeight(null);
        return;
      }
      const layoutHeight = document.documentElement?.clientHeight || window.innerHeight;
      const diff = layoutHeight - vv.height;
      const activeTag = document.activeElement?.tagName;
      const inputFocused = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';
      if (diff > 110 || (inputFocused && diff > 60)) {
        setKeyboardViewportHeight(Math.round(vv.height));
        if (window.scrollY !== 0) {
          window.scrollTo(0, 0);
        }
      } else {
        setKeyboardViewportHeight(null);
      }
    };

    const handleBlur = () => {
      setTimeout(syncVisualViewport, 120);
    };

    vv.addEventListener('resize', syncVisualViewport);
    vv.addEventListener('scroll', syncVisualViewport);
    window.addEventListener('focusin', syncVisualViewport);
    window.addEventListener('focusout', handleBlur);
    return () => {
      vv.removeEventListener('resize', syncVisualViewport);
      vv.removeEventListener('scroll', syncVisualViewport);
      window.removeEventListener('focusin', syncVisualViewport);
      window.removeEventListener('focusout', handleBlur);
    };
  }, []);

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('autovault_customer') || localStorage.getItem('av_vip_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    isConciergeChatOpenRef.current = isConciergeChatOpen;
    if (isConciergeChatOpen) {
      setHasUnreadConciergeMsg(false);
    }
  }, [isConciergeChatOpen]);

  useEffect(() => {
    currentUserPhoneRef.current = currentUser?.phone || '';
  }, [currentUser?.phone]);

  // Connect to backend and listen for push notifications, WebRTC & branding events
  useEffect(() => {
    initAudioUnlock();
    const newSocket = io(getSocketUrl(), {
      transports: ['polling', 'websocket']
    });
    setSocket(newSocket);

    newSocket.on('push-notification', (notif) => {
      console.log('[Customer App] Received Push Notification:', notif);
      setLatestPush(notif);
      setNotifications(prev => (prev.some(n => n.id === notif.id) ? prev : [notif, ...prev]));
    });

    // Appointment-based Live Consultation notification from Admin
    newSocket.on('appointment-live', (livePayload) => {
      console.log('[Customer App] Concierge is LIVE for appointment:', livePayload);
      setLiveAppointment(livePayload);
    });

    newSocket.on('appointment-ended', (payload) => {
      setLiveAppointment(null);
      if (payload?.roomId) {
        setActiveVideoCallCar(prev => (prev && prev.roomId === payload.roomId ? null : prev));
      }
      setActiveTab(prev => (prev === 'call' ? 'discover' : prev));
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

    newSocket.on('car-deleted', ({ id }) => {
      setCars(prev => prev.filter(c => c.id !== id));
      setSelectedCar(prev => (prev?.id === id ? null : prev));
    });

    newSocket.on('cars-updated', (updatedCars) => {
      if (Array.isArray(updatedCars)) {
        setCars(updatedCars);
      }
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

    newSocket.on('notification-deleted', ({ id }) => {
      setNotifications(prev => prev.filter(n => String(n.id) !== String(id)));
      setLatestPush(prev => (prev && String(prev.id) === String(id) ? null : prev));
    });

    newSocket.on('notifications-cleared', () => {
      setNotifications([]);
      setLatestPush(null);
    });

    // Listen for live replies from AutoVault Concierge (sound + unread green dot)
    newSocket.on('concierge-vip-chat-msg', (msg) => {
      if (!msg || (!msg.text && !msg.message)) return;
      const isFromConcierge = msg.sender === 'concierge' || msg.role === 'concierge';
      if (!isFromConcierge) return;

      const userDigits = String(currentUserPhoneRef.current || '').replace(/\D/g, '').slice(-10);
      const msgDigits = String(msg.clientPhone || '').replace(/\D/g, '').slice(-10);
      if (userDigits && msgDigits && userDigits !== msgDigits) return;

      if (msg.id && seenChatMsgIdsRef.current.has(msg.id)) return;
      if (msg.id) seenChatMsgIdsRef.current.add(msg.id);

      playMessageSound();
      if (!isConciergeChatOpenRef.current) {
        setHasUnreadConciergeMsg(true);
      }
    });

    newSocket.on('concierge-chat-cleared', () => {
      setHasUnreadConciergeMsg(false);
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
        const res = await fetch(`${API_BASE_URL}/api/auth/me?${query}`, { cache: 'no-store' });
        const data = await res.json();
        if (data.success && data.user) {
          if (Array.isArray(data.user.savedCarIds)) {
            setSavedCarIds(data.user.savedCarIds);
            try {
              localStorage.setItem('autovault_saved_car_ids', JSON.stringify(data.user.savedCarIds));
            } catch {}
          }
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
      const res = await fetch(`${API_BASE_URL}/api/cars`, { cache: 'no-store' });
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
      const res = await fetch(`${API_BASE_URL}/api/showrooms`, { cache: 'no-store' });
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

  // Deep-link handling (?car=<id> or /car/<id>) so shared WhatsApp links open the exact car directly
  useEffect(() => {
    if (deepLinkAppliedRef.current || !Array.isArray(cars) || cars.length === 0) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const pathMatch = (window.location.pathname || '').match(/^\/car\/([^/?#]+)/);
      const targetId = pendingDeepLinkCarIdRef.current || params.get('car') || (pathMatch ? decodeURIComponent(pathMatch[1]) : '');
      pendingDeepLinkCarIdRef.current = '';
      deepLinkAppliedRef.current = true;
      if (targetId) {
        const found = cars.find(c => c.id === targetId);
        if (found) {
          setSelectedCar(found);
          if (found.source === 'Online Sale' || found.listingType === 'online' || found.saleMethod === 'online') {
            setActiveTab('online-market');
          }
        }
      }
    } catch {
      pendingDeepLinkCarIdRef.current = '';
      deepLinkAppliedRef.current = true;
    }
  }, [cars]);

  // Keep URL synced with currently opened car listing so copying/sharing browser URL always points to that car
  useEffect(() => {
    if (typeof window === 'undefined' || !window.history?.replaceState) return;
    // Do not clear ?car= before cars finish loading and resolving the initial deep link
    if (pendingDeepLinkCarIdRef.current && !deepLinkAppliedRef.current) return;
    try {
      const url = new URL(window.location.href);
      if (selectedCar?.id) {
        url.searchParams.set('car', selectedCar.id);
        window.history.replaceState(null, '', url.pathname === '/' ? `/?car=${encodeURIComponent(selectedCar.id)}` : url.toString());
      } else if (url.searchParams.has('car') || /^\/car\/[^/]+/.test(url.pathname)) {
        url.searchParams.delete('car');
        const cleanPath = /^\/car\/[^/]+/.test(url.pathname) ? '/' : `${url.pathname}${url.search}`;
        window.history.replaceState(null, '', cleanPath || '/');
      }
    } catch {}
  }, [selectedCar?.id]);

  // When online sales or service suite is disabled, gracefully redirect away to discover
  useEffect(() => {
    if (settings?.enableOnlineSales === false && activeTab === 'online-market') {
      setActiveTab('discover');
    }
    if (settings?.enableServiceSuite === false && activeTab === 'services') {
      setActiveTab('discover');
    }
  }, [settings?.enableOnlineSales, settings?.enableServiceSuite, activeTab]);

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
      const res = await fetch(`${API_BASE_URL}/api/settings`, { cache: 'no-store' });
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
      const res = await fetch(`${API_BASE_URL}/api/notifications`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setNotifications(data.data);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  const toggleSaveCar = (carId) => {
    setSavedCarIds(prev => {
      const next = prev.includes(carId) ? prev.filter(id => id !== carId) : [...prev, carId];
      try {
        localStorage.setItem('autovault_saved_car_ids', JSON.stringify(next));
      } catch {}
      if (currentUser?.id || currentUser?.phone || currentUser?.email) {
        fetch(`${API_BASE_URL}/api/auth/saved-cars`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerId: currentUser.id,
            phone: currentUser.phone,
            email: currentUser.email,
            savedCarIds: next
          })
        }).catch(() => {});
      }
      return next;
    });
  };

  const isCustomerLoginEnabled = settings?.enableCustomerLogin !== false;

  useEffect(() => {
    if (!isCustomerLoginEnabled && isAuthOpen) {
      setIsAuthOpen(false);
      setPendingActionAfterAuth(null);
    }
  }, [isCustomerLoginEnabled, isAuthOpen]);

  const handleOpenVideoScheduler = (car) => {
    const targetCar = car || visibleCars[0] || cars[0];
    if (isCustomerLoginEnabled && (!currentUser || !currentUser.emailVerified)) {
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

  // Filter cars strictly by the selected showroom location (never show cars tagged to other locations)
  const visibleCars = selectedShowroomId === 'all' || !selectedShowroomId
    ? (showrooms.length === 1 ? showroomCars.filter(c => c.showroomId === showrooms[0].id) : showroomCars)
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
          onShareCar={(carObj) => setShareTargetCar(carObj)}
          onOpenAuth={() => { if (isCustomerLoginEnabled) setIsAuthOpen(true); }}
          isSaved={savedCarIds.includes(selectedCar.id)}
          onToggleSave={toggleSaveCar}
          onRequestInquiry={(car) => {
            if (isCustomerLoginEnabled && (!currentUser || !currentUser.emailVerified)) {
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
            onShareCar={(carObj) => setShareTargetCar(carObj)}
            savedCarIds={savedCarIds}
            onToggleSave={toggleSaveCar}
            activeShowroom={activeShowroom}
            onExploreFleet={() => setActiveTab('fleet')}
            onOpenLocator={() => setIsLocatorOpen(true)}
            settings={settings}
          />
        );
      case 'fleet':
        return (
          <FleetCatalogScreen
            cars={visibleCars}
            onSelectCar={(car) => setSelectedCar(car)}
            onStartLiveTour={handleStartLiveTour}
            onShareCar={(carObj) => setShareTargetCar(carObj)}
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
            onShareCar={(carObj) => setShareTargetCar(carObj)}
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
        if (settings?.enableServiceSuite === false) {
          return (
            <HomeScreen
              cars={visibleCars}
              settings={settings}
              selectedShowroomId={selectedShowroomId}
              activeShowroom={activeShowroom}
              showroomsCount={showrooms.length}
              onOpenLocator={() => setIsLocatorOpen(true)}
              onSelectCar={(car) => setSelectedCar(car)}
              onStartLiveTour={handleStartLiveTour}
              onShareCar={(carObj) => setShareTargetCar(carObj)}
              onBrowseFleet={() => setActiveTab('fleet')}
              savedCarIds={savedCarIds}
              onToggleSave={toggleSaveCar}
            />
          );
        }
        return (
          <ServicesScreen
            currentUser={currentUser}
            showrooms={showrooms}
            selectedShowroomId={selectedShowroomId}
            activeShowroom={activeShowroom}
            socket={socket}
            settings={settings}
            onOpenAuth={() => { if (isCustomerLoginEnabled) setIsAuthOpen(true); }}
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
            onShareCar={(carObj) => setShareTargetCar(carObj)}
            onToggleSave={toggleSaveCar}
            settings={settings}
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
              const allowExchange = settings?.enableExchange !== false;
              setSellExchangeType(allowExchange ? (type || 'sell') : 'sell');
              setIsSellExchangeOpen(true);
            }}
            onOpenAuth={(ch) => {
              if (!isCustomerLoginEnabled) return;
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
            }}
            onOpenTestDriveModal={(car) => {
              if (isCustomerLoginEnabled && (!currentUser || !currentUser.emailVerified)) {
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
            settings={settings}
          />
        );
    }
  };

  return (
    <div
      className="w-full h-[100dvh] max-h-[100dvh] bg-white text-slate-900 flex flex-col relative overflow-hidden"
      style={keyboardViewportHeight ? { height: `${keyboardViewportHeight}px`, maxHeight: `${keyboardViewportHeight}px` } : undefined}
    >
      {/* Responsive App Shell (Full-width responsive Web + Edgeless Mobile App) */}
      <div className="w-full h-full flex flex-col relative overflow-hidden">
        {/* Native App Launch / Splash Loading Screen (Mobile app only; hidden on laptop & phone web browsers) */}
        {isNativeMobileApp && showSplashScreen && (
          <AppSplashScreen
            onFinish={() => setShowSplashScreen(false)}
            brandName={settings?.brandName}
            logoUrl={settings?.logoUrl}
            settings={settings}
          />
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
                  if (isCustomerLoginEnabled && !currentUser) {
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

        {/* App Header with Logo & Showroom Dropdown (Hidden on Profile in mobile; kept visible on desktop) */}
        {!selectedCar && !isSellExchangeOpen && activeTab !== 'notifications' && (
          <div className={activeTab === 'profile' ? 'hidden md:block shrink-0' : 'shrink-0'}>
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
                  if (isCustomerLoginEnabled) {
                    setIsAuthOpen(true);
                  } else {
                    handleNavigate('profile');
                  }
                } else {
                  setIsProfileModalOpen(true);
                }
              }}
              onSignOut={() => {
                try {
                  localStorage.removeItem('autovault_customer');
                  localStorage.removeItem('av_vip_user');
                } catch {}
                setCurrentUser(null);
              }}
              activeTab={
                isSellExchangeOpen 
                  ? (sellExchangeOriginTab === 'online-market' && settings?.enableOnlineSales === false ? 'discover' : (sellExchangeOriginTab || 'discover'))
                  : activeTab
              }
              setActiveTab={(tab) => {
                if (isSellExchangeOpen) setIsSellExchangeOpen(false);
                setActiveTab(tab);
              }}
              savedCount={savedCars.length}
              enableOnlineSales={settings?.enableOnlineSales !== false}
              enableServices={settings?.enableServiceSuite !== false}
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
        {!selectedCar && !activeVideoCallCar && !isProfileModalOpen && !isSellExchangeOpen && !isAuthOpen && !keyboardViewportHeight && (
          <button
            type="button"
            onClick={() => {
              setHasUnreadConciergeMsg(false);
              setIsConciergeChatOpen(true);
            }}
            className="fixed right-5 md:right-7 bottom-[84px] md:bottom-6 z-40 bg-gradient-to-r from-slate-900 to-black text-amber-400 p-3.5 rounded-full shadow-2xl border-2 border-amber-500/80 hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center justify-center group"
            title="Chat with AutoVault Concierge"
          >
            <MessageSquare className="w-5 h-5 text-amber-400" />
            {hasUnreadConciergeMsg && (
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white animate-pulse"></span>
            )}
          </button>
        )}

        {/* Sticky Mobile Bottom Navigation */}
        {!selectedCar && activeTab !== 'notifications' && !keyboardViewportHeight && (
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
            enableServices={settings?.enableServiceSuite !== false}
          />
        )}

        {/* 1-on-1 Live Video Walkaround Screen Modal */}
        {activeVideoCallCar && (
          <VideoCallScreen
            car={activeVideoCallCar}
            socket={socket}
            settings={settings}
            currentUser={currentUser}
            onEndCall={() => {
              setActiveVideoCallCar(null);
              setLiveAppointment(null);
              setActiveTab(prev => (prev === 'call' ? 'discover' : prev));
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
          isOpen={isAuthOpen && isCustomerLoginEnabled}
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

        {/* Share Listing Modal (WhatsApp Details, Carousel Images & Deep Link) */}
        <ShareListingModal
          isOpen={Boolean(shareTargetCar)}
          car={shareTargetCar}
          settings={settings}
          showrooms={showrooms}
          onClose={() => setShareTargetCar(null)}
        />
      </div>
    </div>
  );
}
