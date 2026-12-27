import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import DashboardOverview from './components/DashboardOverview';
import CarManagement from './components/CarManagement';
import CarUploadModal from './components/CarUploadModal';
import ShowroomManagement from './components/ShowroomManagement';
import VideoConsultationRoom from './components/VideoConsultationRoom';
import NotificationCenter from './components/NotificationCenter';
import TestDriveCRM from './components/TestDriveCRM';
import ServiceScheduleCRM from './components/ServiceScheduleCRM';
import DeskCallerPortal from './components/DeskCallerPortal';
import DeskLoginScreen from './components/DeskLoginScreen';
import ServicesManagement from './components/ServicesManagement';
import BrandSettingsModal from './components/BrandSettingsModal';
import AdminLoginScreen from './components/AdminLoginScreen';
import TradeRequestsManagement from './components/TradeRequestsManagement';
import AdminConciergeChatModal from './components/AdminConciergeChatModal';
import ConciergeChatDesk from './components/ConciergeChatDesk';
import CustomerManagement from './components/CustomerManagement';
import NotificationGatewaysManager from './components/NotificationGatewaysManager';
import { API_BASE_URL, getSocketUrl, applyDocumentMeta } from './utils/format';
import { initAudioUnlock, playMessageSound } from './utils/sound';

export default function App() {
  const [adminUser, setAdminUser] = useState(() => {
    try {
      const saved = localStorage.getItem('av_admin_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [cars, setCars] = useState([]);
  const [showrooms, setShowrooms] = useState([]);
  const [settings, setSettings] = useState({ brandName: 'AutoVault', logoUrl: null, tagline: 'Curated Luxury Showrooms' });
  const [inquiries, setInquiries] = useState([]);
  const [serviceBookings, setServiceBookings] = useState([]);
  const [tradeRequests, setTradeRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [stats, setStats] = useState(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isBrandSettingsOpen, setIsBrandSettingsOpen] = useState(false);
  const [isChatModalOpen, setIsChatModalOpen] = useState(false);
  const [chatClientPhone, setChatClientPhone] = useState(null);
  const [unreadChatPhones, setUnreadChatPhones] = useState([]);
  const seenChatMsgIdsRef = useRef(new Set());
  const [carToEdit, setCarToEdit] = useState(null);
  const [socket, setSocket] = useState(null);
  const [deskCallerId, setDeskCallerId] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('desk') || null;
    }
    return null;
  });
  const [deskList, setDeskList] = useState([]);

  useEffect(() => {
    if (settings?.enableServiceSuite === false && (currentTab === 'services' || currentTab === 'service-schedule')) {
      setCurrentTab('dashboard');
    }
    if (settings?.enableExchange === false && settings?.enableOnlineSales === false && currentTab === 'trade-requests') {
      setCurrentTab('dashboard');
    }
  }, [settings?.enableServiceSuite, settings?.enableExchange, settings?.enableOnlineSales, currentTab]);
  const [authenticatedDesk, setAuthenticatedDesk] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const deskParam = params.get('desk');
      if (deskParam) {
        try {
          const saved = sessionStorage.getItem(`av_desk_auth_${deskParam}`);
          return saved ? JSON.parse(saved) : null;
        } catch {
          return null;
        }
      }
    }
    return null;
  });

  // Keep Admin Studio browser tab title, meta description & favicon synced
  useEffect(() => {
    const brand = settings?.brandName || 'AutoVault';
    applyDocumentMeta({
      title: settings?.adminSiteTitle || `${brand} Concierge & Admin Studio`,
      description: settings?.siteDescription,
      faviconUrl: settings?.faviconUrl
    });
  }, [settings?.brandName, settings?.adminSiteTitle, settings?.siteDescription, settings?.faviconUrl]);

  useEffect(() => {
    initAudioUnlock();
    const newSocket = io(getSocketUrl(), {
      transports: ['polling', 'websocket']
    });
    setSocket(newSocket);

    // Listen for real-time inquiries
    newSocket.on('new-inquiry', (inq) => {
      setInquiries(prev => [inq, ...prev]);
    });

    // Listen for inquiry assignments & updates (fixes "unable to unassign")
    newSocket.on('inquiry-updated', (updatedInq) => {
      setInquiries(prev => prev.map(i => i.id === updatedInq.id ? updatedInq : i));
    });

    newSocket.on('inquiry-deleted', ({ id }) => {
      setInquiries(prev => prev.filter(i => i.id !== id));
    });

    // Listen for push notifications emitted & deletions/clears
    newSocket.on('push-notification', (notif) => {
      setNotifications(prev => (prev.some(n => n.id === notif.id) ? prev : [notif, ...prev]));
    });
    newSocket.on('notification-deleted', ({ id }) => {
      setNotifications(prev => prev.filter(n => String(n.id) !== String(id)));
    });
    newSocket.on('notifications-cleared', () => {
      setNotifications([]);
    });

    // Listen for showroom updates
    newSocket.on('showroom-created', (newShowroom) => {
      setShowrooms(prev => [...prev, newShowroom]);
    });

    newSocket.on('showroom-updated', (updated) => {
      setShowrooms(prev => prev.map(s => s.id === updated.id ? updated : s));
    });

    newSocket.on('showroom-deleted', ({ id }) => {
      setShowrooms(prev => prev.filter(s => s.id !== id));
    });

    // Listen for real-time service bookings
    newSocket.on('new-service-booking', (newBooking) => {
      setServiceBookings(prev => [newBooking, ...prev]);
    });

    newSocket.on('service-booking-updated', (updated) => {
      setServiceBookings(prev => prev.map(b => b.id === updated.id ? updated : b));
    });

    newSocket.on('service-booking-deleted', ({ id }) => {
      setServiceBookings(prev => prev.filter(b => b.id !== id));
    });

    // Listen for trade-in / sell requests
    newSocket.on('new-trade-request', (newReq) => {
      setTradeRequests(prev => [newReq, ...prev]);
    });
    newSocket.on('trade-request-updated', (updated) => {
      setTradeRequests(prev => prev.map(r => r.id === updated.id ? updated : r));
    });
    newSocket.on('trade-request-deleted', ({ id }) => {
      setTradeRequests(prev => prev.filter(r => r.id !== id));
    });

    // Listen for real-time branding / logo settings
    newSocket.on('settings-updated', (newSettings) => {
      setSettings(newSettings);
    });

    newSocket.on('car-deleted', ({ id }) => {
      setCars(prev => prev.filter(c => c.id !== id));
    });
    newSocket.on('cars-updated', (updatedCars) => {
      if (Array.isArray(updatedCars)) {
        setCars(updatedCars);
      }
    });

    // Listen for live customer concierge messages across all tabs (sound + live green dot)
    newSocket.on('concierge-vip-chat-msg', (msg) => {
      if (!msg || (!msg.text && !msg.message)) return;
      const isCustomerMsg = msg.sender !== 'concierge' && msg.role !== 'concierge';
      if (!isCustomerMsg) return;
      if (msg.id && seenChatMsgIdsRef.current.has(msg.id)) return;
      if (msg.id) seenChatMsgIdsRef.current.add(msg.id);

      playMessageSound();
      if (msg.clientPhone) {
        setUnreadChatPhones(prev => (prev.includes(msg.clientPhone) ? prev : [...prev, msg.clientPhone]));
      }
    });

    newSocket.on('concierge-chat-cleared', () => {
      setUnreadChatPhones([]);
    });

    fetchAllData();

    return () => {
      newSocket.disconnect();
    };
  }, []);

  const fetchAllData = async () => {
    try {
      const noStore = { cache: 'no-store' };
      const [carsRes, inqRes, notifRes, statsRes, showroomsRes, settingsRes, srvRes, desksRes, tradeRes, chatRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/cars`, noStore).then(r => r.json()),
        fetch(`${API_BASE_URL}/api/inquiries`, noStore).then(r => r.json()),
        fetch(`${API_BASE_URL}/api/notifications`, noStore).then(r => r.json()),
        fetch(`${API_BASE_URL}/api/stats`, noStore).then(r => r.json()),
        fetch(`${API_BASE_URL}/api/showrooms`, noStore).then(r => r.json()).catch(() => ({ success: false })),
        fetch(`${API_BASE_URL}/api/settings`, noStore).then(r => r.json()).catch(() => ({ success: false })),
        fetch(`${API_BASE_URL}/api/service-bookings`, noStore).then(r => r.json()).catch(() => ({ success: false })),
        fetch(`${API_BASE_URL}/api/desks`, noStore).then(r => r.json()).catch(() => ({ success: false })),
        fetch(`${API_BASE_URL}/api/trade-requests`, noStore).then(r => r.json()).catch(() => ({ success: false })),
        fetch(`${API_BASE_URL}/api/concierge-chat/messages`, noStore).then(r => r.json()).catch(() => ({ success: false }))
      ]);

      if (carsRes.success) setCars(carsRes.data);
      if (inqRes.success) setInquiries(inqRes.data);
      if (notifRes.success) setNotifications(notifRes.data);
      if (statsRes.success) setStats(statsRes.data);
      if (showroomsRes.success) setShowrooms(showroomsRes.data);
      if (settingsRes.success) setSettings(settingsRes.data);
      if (srvRes.success) setServiceBookings(srvRes.data);
      if (desksRes.success) setDeskList(desksRes.data);
      if (tradeRes.success && Array.isArray(tradeRes.data)) setTradeRequests(tradeRes.data);
      if (chatRes.success && Array.isArray(chatRes.data)) {
        const latestByPhone = new Map();
        chatRes.data.forEach(m => {
          if (m.clientPhone) latestByPhone.set(m.clientPhone, m);
        });
        const pendingPhones = [];
        latestByPhone.forEach((m, phone) => {
          if (m.sender !== 'concierge' && m.role !== 'concierge') {
            pendingPhones.push(phone);
          }
        });
        setUnreadChatPhones(pendingPhones);
      }
    } catch (err) {
      console.error('Error fetching data from AutoVault API:', err);
    }
  };

  const handleCarCreated = (newCar) => {
    setCars(prev => [newCar, ...prev]);
    fetchAllData();
  };

  const handleCarUpdated = (updatedCar) => {
    setCars(prev => prev.map(c => c.id === updatedCar.id ? updatedCar : c));
    fetchAllData();
  };

  const handleEditCar = (car) => {
    setCarToEdit(car);
    setIsUploadModalOpen(true);
  };

  const handleToggleVideoCalling = async (carId, currentVal) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/cars/${carId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enableVideoCalling: !currentVal })
      });
      const data = await res.json();
      if (data.success) {
        setCars(prev => prev.map(c => c.id === carId ? { ...c, enableVideoCalling: !currentVal } : c));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCar = async (id) => {
    if (!confirm('Are you sure you want to remove this vehicle from inventory?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/cars/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        cache: 'no-store'
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setCars(prev => prev.filter(c => c.id !== id));
        fetchAllData();
      } else {
        alert(data.message || `Failed to delete vehicle from server (HTTP ${res.status}).`);
        fetchAllData();
      }
    } catch (err) {
      console.error('Error deleting car:', err);
      alert('Failed to delete vehicle: ' + (err.message || 'Network error'));
    }
  };

  const handleUpdateCarStatus = async (id, status) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/cars/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (data.success) {
        setCars(prev => prev.map(c => c.id === id ? { ...c, status } : c));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateInquiryStatus = async (id, status) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/inquiries/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (data.success) {
        setInquiries(prev => prev.map(i => i.id === id ? { ...i, status } : i));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendNotification = async (notifData) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(notifData)
      });
      const data = await res.json();
      if (data.success) {
        setNotifications(prev => (prev.some(n => n.id === data.data.id) ? prev : [data.data, ...prev]));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteNotification = async (id) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/notifications/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        setNotifications(prev => prev.filter(n => String(n.id) !== String(id)));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearAllNotifications = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/notifications`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        setNotifications([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Showroom callbacks
  const handleShowroomCreated = (newSh) => {
    setShowrooms(prev => [...prev, newSh]);
    fetchAllData();
  };

  const handleShowroomUpdated = (updated) => {
    setShowrooms(prev => prev.map(s => s.id === updated.id ? updated : s));
    fetchAllData();
  };

  const handleShowroomDeleted = (deletedId) => {
    setShowrooms(prev => prev.filter(s => s.id !== deletedId));
    fetchAllData();
  };

  const handleTagCarToShowroom = (carId, showroomId) => {
    const targetShowroom = showrooms.find(s => s.id === showroomId);
    setCars(prev => prev.map(c => {
      if (c.id === carId) {
        return {
          ...c,
          showroomId: targetShowroom ? targetShowroom.id : null,
          showroomName: targetShowroom ? targetShowroom.name : 'Unassigned',
          location: targetShowroom ? `${targetShowroom.name}, ${targetShowroom.city}` : 'Unassigned'
        };
      }
      return c;
    }));
  };

  const openVideoCount = inquiries.filter(i => 
    i.type?.toLowerCase().includes('video') && 
    i.status !== 'Completed' && 
    i.status !== 'Cancelled'
  ).length;

  const openTestDrivesCount = inquiries.filter(i => 
    !i.type?.toLowerCase().includes('video') && 
    i.status !== 'Completed' && 
    i.status !== 'Cancelled'
  ).length;

  const openServiceBookingsCount = serviceBookings.filter(b => 
    b.status !== 'Completed' && 
    b.status !== 'Cancelled'
  ).length;

  const openTradeRequestsCount = tradeRequests.filter(r => 
    r.status === 'Pending Review' || !r.status
  ).length;

  const handleLogout = () => {
    try {
      localStorage.removeItem('av_admin_user');
    } catch {}
    setAdminUser(null);
  };

  // Dedicated Desk Caller Portal Mode (Requires login validation for desk caller)
  if (deskCallerId) {
    const targetDesk = deskList.find(d => d.id === deskCallerId) || {
      id: deskCallerId,
      name: deskCallerId === 'desk-1' ? 'Alexander Drake' : `Desk Concierge (${deskCallerId.toUpperCase()})`,
      role: 'Lead Luxury Concierge',
      username: deskCallerId === 'desk-1' ? 'alexander.drake' : deskCallerId,
      password: `vault@${deskCallerId.replace('-', '')}`
    };

    // If not yet authenticated for this desk, require password verification
    if (!authenticatedDesk || authenticatedDesk.id !== deskCallerId) {
      return (
        <DeskLoginScreen
          targetDesk={targetDesk}
          onLoginSuccess={(desk) => setAuthenticatedDesk(desk)}
        />
      );
    }

    return (
      <DeskCallerPortal
        desk={authenticatedDesk}
        cars={cars}
        inquiries={inquiries}
        socket={socket}
        onLogout={async () => {
          try {
            sessionStorage.removeItem(`av_desk_auth_${authenticatedDesk.id}`);
            await fetch(`${API_BASE_URL}/api/desks/logout`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ deskId: authenticatedDesk.id })
            });
          } catch {}
          setAuthenticatedDesk(null);
        }}
      />
    );
  }

  if (!adminUser) {
    return (
      <AdminLoginScreen
        settings={settings}
        onLoginSuccess={(user) => setAdminUser(user)}
      />
    );
  }

  return (
    <div className="flex h-[100dvh] bg-[#F8FAFC] text-slate-900 overflow-hidden">
      {/* Sidebar (Sticky Desktop + Slide-over Mobile/Tablet Drawer) */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={(tab) => {
          setCurrentTab(tab);
          setIsMobileMenuOpen(false);
        }}
        openVideoCount={openVideoCount}
        openTestDrivesCount={openTestDrivesCount}
        openServiceBookingsCount={openServiceBookingsCount}
        openTradeRequestsCount={openTradeRequestsCount}
        hasLiveChatMessages={unreadChatPhones.length > 0}
        onOpenBrandSettings={() => {
          setIsMobileMenuOpen(false);
          setIsBrandSettingsOpen(true);
        }}
        settings={settings}
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <Header
          onOpenCallDesk={() => setCurrentTab('video-desk')}
          notificationCount={notifications.length}
          onOpenUploadModal={() => {
            setCarToEdit(null);
            setIsUploadModalOpen(true);
          }}
          onOpenBrandSettings={() => setIsBrandSettingsOpen(true)}
          onOpenChatModal={() => setCurrentTab('concierge-chat')}
          onNavigateTab={(tab) => setCurrentTab(tab)}
          settings={settings}
          adminUser={adminUser}
          onLogout={handleLogout}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        />

        <main className={`flex-1 overflow-x-hidden ${currentTab === 'concierge-chat' ? 'overflow-hidden flex flex-col' : 'overflow-y-auto pb-16'}`}>
          {currentTab === 'dashboard' && (
            <DashboardOverview
              stats={stats}
              cars={cars}
              inquiries={inquiries}
              showrooms={showrooms}
              onOpenUploadModal={() => {
                setCarToEdit(null);
                setIsUploadModalOpen(true);
              }}
              onOpenCallDesk={() => setCurrentTab('video-desk')}
              setCurrentTab={setCurrentTab}
            />
          )}

          {currentTab === 'inventory' && (
            <CarManagement
              cars={cars}
              showrooms={showrooms}
              settings={settings}
              onOpenUploadModal={() => {
                setCarToEdit(null);
                setIsUploadModalOpen(true);
              }}
              onEditCar={handleEditCar}
              onDeleteCar={handleDeleteCar}
              onUpdateCarStatus={handleUpdateCarStatus}
              onToggleVideoCalling={handleToggleVideoCalling}
            />
          )}

          {currentTab === 'showrooms' && (
            <ShowroomManagement
              showrooms={showrooms}
              cars={cars}
              onShowroomCreated={handleShowroomCreated}
              onShowroomUpdated={handleShowroomUpdated}
              onShowroomDeleted={handleShowroomDeleted}
              onTagCarToShowroom={handleTagCarToShowroom}
            />
          )}

          {currentTab === 'services' && (
            <ServicesManagement
              showrooms={showrooms}
              settings={settings}
              onSettingsUpdated={(newSettings) => setSettings(newSettings)}
              socket={socket}
            />
          )}

          {currentTab === 'trade-requests' && (
            <TradeRequestsManagement socket={socket} settings={settings} />
          )}

          {currentTab === 'test-drives' && (
            <TestDriveCRM
              inquiries={inquiries}
              cars={cars}
              showrooms={showrooms}
              onUpdateInquiryStatus={handleUpdateInquiryStatus}
            />
          )}

          {currentTab === 'service-schedule' && (
            <ServiceScheduleCRM socket={socket} />
          )}

          {currentTab === 'video-desk' && (
            <VideoConsultationRoom
              socket={socket}
              cars={cars}
              inquiries={inquiries}
              showrooms={showrooms}
              onInquiryUpdated={(updatedInq) => {
                setInquiries(prev => prev.map(i => i.id === updatedInq.id ? updatedInq : i));
              }}
            />
          )}

          {currentTab === 'notifications' && (
            <NotificationCenter
              notifications={notifications}
              cars={cars}
              onSendNotification={handleSendNotification}
              onDeleteNotification={handleDeleteNotification}
              onClearAllNotifications={handleClearAllNotifications}
              onOpenGateways={() => setCurrentTab('gateways')}
              socket={socket}
            />
          )}

          {currentTab === 'gateways' && (
            <NotificationGatewaysManager />
          )}

          {currentTab === 'concierge-chat' && (
            <ConciergeChatDesk
              socket={socket}
              adminUser={adminUser}
              initialClientPhone={chatClientPhone}
              unreadPhones={unreadChatPhones}
              onMarkPhoneRead={(phone) => setUnreadChatPhones(prev => prev.filter(p => p !== phone))}
              onClearUnread={() => setUnreadChatPhones([])}
            />
          )}

          {currentTab === 'customers' && (
            <CustomerManagement
              socket={socket}
              showrooms={showrooms}
              onOpenChatDesk={(phone) => {
                setChatClientPhone(phone);
                setCurrentTab('concierge-chat');
              }}
            />
          )}
        </main>
      </div>

      {/* Multi-Step Comprehensive Car Upload / Edit Modal */}
      <CarUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => {
          setIsUploadModalOpen(false);
          setCarToEdit(null);
        }}
        onCarCreated={handleCarCreated}
        onCarUpdated={handleCarUpdated}
        carToEdit={carToEdit}
        showrooms={showrooms}
        socket={socket}
      />

      {/* Brand & Logo Provisioning Modal */}
      <BrandSettingsModal
        isOpen={isBrandSettingsOpen}
        onClose={() => setIsBrandSettingsOpen(false)}
        currentSettings={settings}
        onSettingsUpdated={(newSettings) => setSettings(newSettings)}
      />

      {/* VIP Concierge Live Chat Modal */}
      <AdminConciergeChatModal
        isOpen={isChatModalOpen}
        onClose={() => setIsChatModalOpen(false)}
        socket={socket}
        adminUser={adminUser}
      />
    </div>
  );
}
