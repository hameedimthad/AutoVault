import React, { useState, useEffect } from 'react';
import { 
  BellRing, 
  Send, 
  Car, 
  CheckCircle,
  CheckCircle2,
  Smartphone, 
  Sparkles, 
  Zap,
  Clock,
  Calendar,
  Play,
  Pause,
  Trash2,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  AlertCircle,
  Layers,
  ShieldCheck,
  Flame,
  Filter,
  Check,
  SlidersHorizontal,
  ChevronRight,
  Search,
  X
} from 'lucide-react';
import { formatINR, API_BASE_URL, getCarTitle } from '../utils/format';

export default function NotificationCenter({
  notifications = [],
  cars = [],
  onSendNotification,
  onDeleteNotification,
  onClearAllNotifications,
  onOpenGateways,
  socket
}) {
  // Navigation: 'batches' | 'instant' | 'history'
  const [activeTab, setActiveTab] = useState('batches');
  const [historySearch, setHistorySearch] = useState('');
  const [clearingHistory, setClearingHistory] = useState(false);

  // =========================================================================
  // 1. INSTANT BROADCAST STATE
  // =========================================================================
  const [instantTitle, setInstantTitle] = useState('Exclusive New Arrival: 2024 Porsche 911 Turbo S');
  const [instantBody, setInstantBody] = useState('Heritage Design Edition in Crayon Grey just added to showroom. Reserve your 1-on-1 video walkaround.');
  const [instantType, setInstantType] = useState('NEW_ARRIVAL');
  const [instantTargetCarId, setInstantTargetCarId] = useState(cars[0]?.id || '');
  const [instantCategory, setInstantCategory] = useState('Showroom Fleet');
  const [instantSending, setInstantSending] = useState(false);
  const [instantSentSuccess, setInstantSentSuccess] = useState(false);

  const instantTemplates = [
    {
      label: '✨ Rare Supercar Drop',
      title: '⚡ Rare Drop: Ferrari F8 Tributo Spider',
      body: 'Rosso Corsa over Crema leather. 7-Year genuine maintenance included. Live video inspection available.',
      type: 'NEW_ARRIVAL',
      category: 'Showroom Fleet'
    },
    {
      label: '🧼 Master Detailing & PPF',
      title: '✨ Exclusive Detailing & Wash Slots Open',
      body: 'VIP bays ready for high-pressure Snow Foam & Gtechniq Ceramic Coating at Mumbai Flagship.',
      type: 'SERVICE_ALERT',
      category: 'Concierge Services'
    },
    {
      label: '🎥 Virtual Live Tour',
      title: '🎥 Schedule Your Live 1-on-1 Car Tour',
      body: 'Inspect engine cold starts, chassis condition, and interior trim in full 1080p HD with an AutoVault expert.',
      type: 'FEATURE_ANNOUNCEMENT',
      category: 'Showroom Fleet'
    }
  ];

  const applyInstantTemplate = (tmpl) => {
    setInstantTitle(tmpl.title);
    setInstantBody(tmpl.body);
    setInstantType(tmpl.type);
    if (tmpl.category) setInstantCategory(tmpl.category);
  };

  const handleInstantSend = async (e) => {
    e.preventDefault();
    if (!instantTitle.trim() || !instantBody.trim()) return;

    setInstantSending(true);
    await onSendNotification({
      title: instantTitle,
      body: instantBody,
      type: instantType,
      targetCarId: instantTargetCarId || null,
      category: instantCategory
    });
    setInstantSending(false);
    setInstantSentSuccess(true);
    setTimeout(() => setInstantSentSuccess(false), 3000);
  };

  // =========================================================================
  // 2. MULTI-DAY BATCH DRIP CAMPAIGNS STATE
  // =========================================================================
  const [batches, setBatches] = useState([]);
  const [loadingBatches, setLoadingBatches] = useState(false);
  const [isCreatingBatch, setIsCreatingBatch] = useState(true);
  const [batchActionLoadingId, setBatchActionLoadingId] = useState(null);
  const [expandedBatchIds, setExpandedBatchIds] = useState({});

  // Helper to distinguish online car vs showroom car
  const isOnlineCar = (c) => Boolean(
    c?.source === 'Online Sale' || 
    c?.listingType === 'online' || 
    c?.isOnlineListing || 
    c?.directOwnerContact
  );

  // Separate online cars from showroom cars
  const onlineCars = cars.filter(c => isOnlineCar(c));
  const showroomCars = cars.filter(c => !isOnlineCar(c));

  // Batch Composer inputs
  const [carFilter, setCarFilter] = useState('all'); // 'all' | 'showroom' | 'online'
  const filteredCarsForBatch = carFilter === 'online'
    ? onlineCars
    : carFilter === 'showroom'
      ? showroomCars
      : cars;

  const [selectedBatchCarId, setSelectedBatchCarId] = useState(() => {
    return cars[0]?.id || '';
  });

  const selectedBatchCar = filteredCarsForBatch.find(c => c.id === selectedBatchCarId) || filteredCarsForBatch[0] || null;

  useEffect(() => {
    if (filteredCarsForBatch.length === 0) {
      if (selectedBatchCarId !== '') setSelectedBatchCarId('');
    } else if (!filteredCarsForBatch.some(c => c.id === selectedBatchCarId)) {
      setSelectedBatchCarId(filteredCarsForBatch[0].id);
    }
  }, [carFilter, cars.length]);

  const [batchCampaignName, setBatchCampaignName] = useState('');
  const [batchDurationDays, setBatchDurationDays] = useState(7);
  const [batchFrequencyCount, setBatchFrequencyCount] = useState(3);
  const [sendFirstImmediately, setSendFirstImmediately] = useState(true);
  const [batchMessages, setBatchMessages] = useState([]);
  const [launchingBatch, setLaunchingBatch] = useState(false);
  const [batchLaunchSuccess, setBatchLaunchSuccess] = useState(false);
  const [previewStepIndex, setPreviewStepIndex] = useState(0);

  // Generate smart messages based on vehicle and frequency
  const buildSmartMessages = (car, duration, count) => {
    if (!car) return [];
    const isOnline = isOnlineCar(car);
    const carName = getCarTitle(car) || `${car.year || 2023} ${car.make || 'Exotic'} ${car.model || 'Model'}`;
    const location = car.location || car.city || 'India';
    const priceFormatted = car.price ? formatINR(car.price) : 'Price on Request';

    const defaultSequence = [
      {
        step: 1,
        dayOffset: 0,
        label: 'Drop #1 • Initial Launch',
        headline: `🌟 Just Listed: ${carName} (${location})`,
        body: `${isOnline ? 'Verified direct owner exotic with complete service history' : 'Freshly added to AutoVault Flagship Collection'}. Offered at ${priceFormatted}. Explore live video inspection.`
      },
      {
        step: 2,
        dayOffset: Math.round(duration * 0.45) || 3,
        label: 'Drop #2 • Mid-Campaign Spotlight',
        headline: `⚡ Verified Specs Spotlight: ${car.make} ${car.model}`,
        body: `Single-owner performance exotic in pristine condition. ${isOnline ? 'Contact verified owner directly or book concierge video walkaround' : 'Reserve your 1-on-1 private showroom consultation'}.`
      },
      {
        step: 3,
        dayOffset: duration,
        label: `Drop #3 • Final Call Alert (Day ${duration})`,
        headline: `⏳ Final Opportunity: ${carName}`,
        body: `${isOnline ? 'Direct owner listing window is concluding soon' : 'High buyer interest on this flagship unit'}. Submit inquiries or schedule in-person inspection before drop ends.`
      },
      {
        step: 4,
        dayOffset: Math.round(duration * 0.75) || 5,
        label: 'Drop #4 • Price & Valuation Pulse',
        headline: `🔥 Exotic Spotlight: ${carName} Available at ${priceFormatted}`,
        body: `Clean title, certified 200-point inspection score. Instant VIP booking available now.`
      },
      {
        step: 5,
        dayOffset: Math.round(duration * 0.25) || 2,
        label: 'Drop #5 • Direct VIP Connect',
        headline: `💬 Direct Owner Connect: ${car.make} ${car.model}`,
        body: `Direct negotiations open with verified owner. Schedule live walkaround in high-definition.`
      }
    ];

    // Build the N requested messages
    const result = [];
    for (let i = 0; i < count; i++) {
      const dayOffset = count === 1 ? 0 : Math.round(i * (duration / (count - 1)));
      const base = defaultSequence[i] || {
        step: i + 1,
        dayOffset,
        label: `Drop #${i + 1} • Day ${dayOffset}`,
        headline: `✨ VIP Alert: ${carName} (${priceFormatted})`,
        body: `Exotic vehicle spotlight available on AutoVault. Inspect verified condition and schedule walkaround.`
      };

      result.push({
        step: i + 1,
        dayOffset,
        label: `Drop #${i + 1} • ${dayOffset === 0 ? 'Day 1 (Instant Drop)' : `Day ${dayOffset}`}`,
        headline: base.headline,
        body: base.body
      });
    }
    return result;
  };

  // Sync selected car into smart defaults
  useEffect(() => {
    if (selectedBatchCar) {
      const isOnline = isOnlineCar(selectedBatchCar);
      setBatchCampaignName(
        isOnline 
          ? `Online Drop Drip: ${selectedBatchCar.year} ${selectedBatchCar.make} ${selectedBatchCar.model} (${selectedBatchCar.location || selectedBatchCar.city || 'Direct Owner'})`
          : `Showroom Drip: ${selectedBatchCar.year} ${selectedBatchCar.make} ${selectedBatchCar.model}`
      );
      setBatchMessages(buildSmartMessages(selectedBatchCar, batchDurationDays, batchFrequencyCount));
    }
  }, [selectedBatchCarId]);

  // Sync when duration or frequency changes
  const handleDurationChange = (newDays) => {
    const days = Math.max(1, Number(newDays) || 1);
    setBatchDurationDays(days);
    if (selectedBatchCar) {
      setBatchMessages(buildSmartMessages(selectedBatchCar, days, batchFrequencyCount));
    }
  };

  const handleFrequencyChange = (newCount) => {
    const count = Math.max(1, Math.min(10, Number(newCount) || 1));
    setBatchFrequencyCount(count);
    if (selectedBatchCar) {
      setBatchMessages(buildSmartMessages(selectedBatchCar, batchDurationDays, count));
    }
  };

  // Fetch batches from backend
  const fetchBatches = async () => {
    setLoadingBatches(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/notifications/batches`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setBatches(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch notification batches:', err);
    } finally {
      setLoadingBatches(false);
    }
  };

  useEffect(() => {
    fetchBatches();

    if (socket) {
      const onCreated = (batch) => {
        setBatches(prev => [batch, ...prev.filter(b => b.id !== batch.id)]);
      };
      const onUpdated = (batch) => {
        setBatches(prev => prev.map(b => b.id === batch.id ? batch : b));
      };
      const onDeleted = ({ id }) => {
        setBatches(prev => prev.filter(b => b.id !== id));
      };

      socket.on('batch-campaign-created', onCreated);
      socket.on('batch-campaign-updated', onUpdated);
      socket.on('batch-campaign-deleted', onDeleted);

      return () => {
        socket.off('batch-campaign-created', onCreated);
        socket.off('batch-campaign-updated', onUpdated);
        socket.off('batch-campaign-deleted', onDeleted);
      };
    }
  }, [socket]);

  // Submit batch campaign
  const handleLaunchBatch = async (e) => {
    e.preventDefault();
    if (!selectedBatchCar?.id) return;

    setLaunchingBatch(true);
    setBatchLaunchSuccess(false);

    try {
      const payload = {
        campaignName: batchCampaignName,
        targetCarId: selectedBatchCar.id,
        durationDays: Number(batchDurationDays),
        frequencyCount: Number(batchFrequencyCount),
        sendFirstImmediately,
        messages: batchMessages
      };

      const res = await fetch(`${API_BASE_URL}/api/notifications/batches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (data.success) {
        setBatchLaunchSuccess(true);
        fetchBatches();
        setTimeout(() => {
          setBatchLaunchSuccess(false);
        }, 4000);
      }
    } catch (err) {
      console.error('Failed to launch batch:', err);
    } finally {
      setLaunchingBatch(false);
    }
  };

  // Batch actions
  const handleDispatchNextStep = async (batchId) => {
    setBatchActionLoadingId(batchId);
    try {
      const res = await fetch(`${API_BASE_URL}/api/notifications/batches/${batchId}/dispatch-next`, {
        method: 'POST'
      });
      const data = await res.json();
      if (data.success) {
        fetchBatches();
      }
    } catch (err) {
      console.error('Failed to dispatch next drop:', err);
    } finally {
      setBatchActionLoadingId(null);
    }
  };

  const handleToggleBatch = async (batchId) => {
    setBatchActionLoadingId(batchId);
    try {
      await fetch(`${API_BASE_URL}/api/notifications/batches/${batchId}/toggle`, {
        method: 'PUT'
      });
      fetchBatches();
    } catch (err) {
      console.error('Failed to toggle batch status:', err);
    } finally {
      setBatchActionLoadingId(null);
    }
  };

  const handleDeleteBatch = async (batchId) => {
    if (!window.confirm('Delete this automated push campaign batch?')) return;
    setBatchActionLoadingId(batchId);
    try {
      await fetch(`${API_BASE_URL}/api/notifications/batches/${batchId}`, {
        method: 'DELETE'
      });
      fetchBatches();
    } catch (err) {
      console.error('Failed to delete batch:', err);
    } finally {
      setBatchActionLoadingId(null);
    }
  };

  const toggleExpandBatch = (id) => {
    setExpandedBatchIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleClearHistory = async () => {
    if (notifications.length === 0) return;
    if (!window.confirm(`Clear all ${notifications.length} sent push notification records?`)) return;
    setClearingHistory(true);
    try {
      if (onClearAllNotifications) {
        await onClearAllNotifications();
      } else {
        await fetch(`${API_BASE_URL}/api/notifications`, { method: 'DELETE' });
      }
    } finally {
      setClearingHistory(false);
    }
  };

  const handleDeleteSingleNotification = async (id) => {
    if (onDeleteNotification) {
      await onDeleteNotification(id);
    } else {
      await fetch(`${API_BASE_URL}/api/notifications/${encodeURIComponent(id)}`, { method: 'DELETE' });
    }
  };

  const filteredHistory = notifications.filter((n) => {
    if (!historySearch.trim()) return true;
    const q = historySearch.toLowerCase();
    return (
      n.title?.toLowerCase().includes(q) ||
      n.body?.toLowerCase().includes(q) ||
      n.category?.toLowerCase().includes(q) ||
      n.type?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-2 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6 animate-fadeIn w-full">
      {/* Executive Header Bar */}
      <div className="pb-4 border-b border-slate-200/90 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center space-x-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-white shadow-md shadow-amber-600/20 border border-amber-400/30 shrink-0">
            <BellRing className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-2xl font-black text-slate-900 font-cinzel tracking-tight">
                Push Broadcast & Multi-Day Drip Center
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-900 border border-emerald-300 whitespace-nowrap shrink-0">
                ● LIVE SOCKET & PUSH ENGINE
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Target all inventory, manage automated multi-day drip campaigns, send instant blasts, and inspect full sent push history.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto shrink-0">
          {onOpenGateways && (
            <button
              type="button"
              onClick={onOpenGateways}
              className="flex items-center space-x-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-900 px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer shrink-0 whitespace-nowrap"
              title="Configure MSG91 WhatsApp and Fast2SMS credentials"
            >
              <Smartphone className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>Gateways & SMS</span>
            </button>
          )}

          {/* Tab Switcher Pills */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('batches')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'batches'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Flame className="w-3.5 h-3.5 shrink-0" />
              <span>Drip Batches</span>
              {batches.length > 0 && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                  activeTab === 'batches' ? 'bg-amber-800 text-amber-100' : 'bg-slate-200 text-slate-700'
                }`}>
                  {batches.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('instant')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'instant'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span>Instant Blast</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'history'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>Sent History</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                activeTab === 'history' ? 'bg-amber-800 text-amber-100' : 'bg-slate-200 text-slate-700'
              }`}>
                {notifications.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 1: MULTI-DAY BATCH DRIP CAMPAIGNS (THE NEW CAPABILITY) */}
      {/* ========================================================================= */}
      {activeTab === 'batches' && (
        <div className="space-y-8 animate-fadeIn">
          {/* Quick Highlight Banner */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-600/5 to-transparent border border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center font-black">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-black uppercase text-amber-950 tracking-wider font-cinzel">
                  Multi-Day Vehicle Drip Sequence Engine
                </h3>
                <p className="text-[11px] text-amber-900/80 font-medium">
                  Define custom campaign duration (e.g. 7 days), frequency of drops, and distinct copy for each notification. Specially crafted for high-converting online marketplace exotic cars.
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setIsCreatingBatch(!isCreatingBatch)}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white text-xs font-black uppercase tracking-wider shadow-md shadow-amber-600/20 hover:from-amber-600 hover:to-amber-800 transition-all cursor-pointer flex items-center space-x-1.5 active:scale-95 border border-amber-400/40"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                <span>{isCreatingBatch ? 'Hide Composer' : '+ Create Batch Campaign'}</span>
              </button>
            </div>
          </div>

          {/* BATCH CREATION WORKFLOW */}
          {isCreatingBatch && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2">
                <div>
                  <h3 className="text-base font-extrabold uppercase text-slate-900 tracking-wider font-cinzel">
                    New Multi-Day Vehicle Push Batch
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Configure target vehicle, schedule duration, drop frequency, and per-step notification messages.
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Target Filter:</span>
                  <div className="flex items-center space-x-1 p-0.5 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setCarFilter('all')}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase transition-all cursor-pointer ${
                        carFilter === 'all' 
                          ? 'bg-amber-600 text-white shadow-2xs' 
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      All ({cars.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCarFilter('showroom')}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase transition-all cursor-pointer ${
                        carFilter === 'showroom' 
                          ? 'bg-amber-600 text-white shadow-2xs' 
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      🏢 Showroom ({showroomCars.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCarFilter('online')}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase transition-all cursor-pointer ${
                        carFilter === 'online' 
                          ? 'bg-amber-600 text-white shadow-2xs' 
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      🌟 Online ({onlineCars.length})
                    </button>
                  </div>
                </div>
              </div>

              {batchLaunchSuccess && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs font-bold flex items-center space-x-2.5 animate-fadeIn">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>
                    Campaign batch successfully launched! {sendFirstImmediately ? 'Drop #1 has been dispatched immediately to customer devices.' : 'First notification scheduled according to timeline.'}
                  </span>
                </div>
              )}

              <form onSubmit={handleLaunchBatch} className="space-y-6">
                {/* STEP 1: SELECT VEHICLE */}
                <div className="space-y-3">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Step 1: Choose Target Vehicle ({filteredCarsForBatch.length} available)
                  </label>
                  
                  {filteredCarsForBatch.length === 0 ? (
                    <div className="py-8 px-4 border border-dashed border-slate-300 rounded-2xl bg-slate-50/60 text-center space-y-1.5">
                      <Car className="w-6 h-6 text-slate-400 mx-auto" />
                      <p className="text-xs font-bold text-slate-700">
                        {carFilter === 'online'
                          ? 'No Online Cars Available'
                          : carFilter === 'showroom'
                            ? 'No Showroom Cars Available'
                            : 'No Car Available'}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Switch Target Filter to view vehicles in other categories or publish a listing first.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-56 overflow-y-auto p-1 border border-slate-200 rounded-2xl bg-slate-50/50">
                      {filteredCarsForBatch.map((car) => {
                        const isSelected = car.id === selectedBatchCarId;
                        const isOnline = isOnlineCar(car);
                        const img = (car.images && car.images[0]) || car.imageUrl || 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=600&q=80';

                        return (
                          <div
                            key={car.id}
                            onClick={() => setSelectedBatchCarId(car.id)}
                            className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center space-x-3 ${
                              isSelected 
                                ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-500/30 shadow-xs' 
                                : 'bg-white border-slate-200 hover:border-slate-300 shadow-2xs'
                            }`}
                          >
                            <div className="w-16 h-12 rounded-lg overflow-hidden bg-slate-900 shrink-0 border border-slate-200 relative">
                              <img src={img} alt={car.model} className="w-full h-full object-cover" />
                              {isOnline && (
                                <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-amber-500" title="Online Direct Car" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center space-x-1">
                                <span className={`text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded ${
                                  isOnline ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'bg-slate-100 text-slate-600'
                                }`}>
                                  {isOnline ? 'Online Direct' : 'Showroom'}
                                </span>
                                <span className="text-[10px] text-slate-400 font-bold">{car.year}</span>
                              </div>
                              <p className="text-xs font-bold text-slate-900 font-cinzel truncate mt-0.5">
                                {getCarTitle(car)}
                              </p>
                              <p className="text-[11px] font-extrabold text-amber-700">
                                {formatINR(car.price)}
                              </p>
                            </div>

                            {isSelected && (
                              <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mr-1" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* STEP 2: CAMPAIGN CONFIGURATION (DURATION & FREQUENCY) */}
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center space-x-1.5">
                      <Clock className="w-4 h-4 text-amber-600" />
                      <span>Step 2: Campaign Parameters & Cadence</span>
                    </span>
                    <span className="text-[11px] text-slate-500 font-medium">
                      Pacing: 1 notification drop every ~{batchFrequencyCount > 1 ? (batchDurationDays / (batchFrequencyCount - 1)).toFixed(1) : batchDurationDays} days
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Campaign Title */}
                    <div className="sm:col-span-1 space-y-1.5">
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                        Campaign Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={batchCampaignName}
                        onChange={(e) => setBatchCampaignName(e.target.value)}
                        placeholder="e.g. Porsche 911 GT3 Online Drop Drip"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    {/* Duration in Days */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                          Duration (Days) *
                        </label>
                        <div className="flex items-center space-x-1">
                          {[3, 7, 14, 30].map(d => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => handleDurationChange(d)}
                              className={`text-[9px] font-bold px-1.5 py-0.5 rounded cursor-pointer ${
                                batchDurationDays === d ? 'bg-amber-600 text-white' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                              }`}
                            >
                              {d}d
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        type="number"
                        min="1"
                        max="90"
                        value={batchDurationDays}
                        onChange={(e) => handleDurationChange(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    {/* How many times notification should send */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                          Number of Notification Drops *
                        </label>
                        <div className="flex items-center space-x-1">
                          {[2, 3, 5].map(c => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => handleFrequencyChange(c)}
                              className={`text-[9px] font-bold px-1.5 py-0.5 rounded cursor-pointer ${
                                batchFrequencyCount === c ? 'bg-amber-600 text-white' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                              }`}
                            >
                              {c} drops
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={batchFrequencyCount}
                        onChange={(e) => handleFrequencyChange(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  {/* Immediate Dispatch Option */}
                  <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                    <label className="flex items-center space-x-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sendFirstImmediately}
                        onChange={(e) => setSendFirstImmediately(e.target.checked)}
                        className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 cursor-pointer"
                      />
                      <span className="text-xs font-bold text-slate-800">
                        ⚡ Dispatch Notification Drop #1 immediately upon launching campaign
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        if (selectedBatchCar) {
                          setBatchMessages(buildSmartMessages(selectedBatchCar, batchDurationDays, batchFrequencyCount));
                        }
                      }}
                      className="text-[11px] font-bold text-amber-700 hover:text-amber-800 flex items-center space-x-1 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Regenerate AI Copywriting</span>
                    </button>
                  </div>
                </div>

                {/* STEP 3: MESSAGE COMPOSER FOR EACH NOTIFICATION IN BATCH */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Step 3: Define Message Copy for Each Notification ({batchMessages.length} Drops)
                      </h4>
                      <p className="text-[11px] text-slate-500 font-medium">
                        Craft custom headlines and lockscreen messages for each sequential step in the timeline.
                      </p>
                    </div>

                    {/* Step Preview Selector Tabs */}
                    <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
                      <span className="text-[9px] font-black uppercase text-slate-400 px-1.5">Preview:</span>
                      {batchMessages.map((m, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setPreviewStepIndex(idx)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                            previewStepIndex === idx 
                              ? 'bg-white text-slate-900 shadow-2xs' 
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          Drop #{idx + 1}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Left: Dynamic Message Editors for each drop (8 cols) */}
                    <div className="lg:col-span-8 space-y-4">
                      {batchMessages.map((msg, idx) => (
                        <div 
                          key={idx}
                          className={`p-4 rounded-2xl border transition-all ${
                            previewStepIndex === idx 
                              ? 'bg-amber-50/40 border-amber-300 ring-1 ring-amber-500/20 shadow-xs' 
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2.5">
                            <div className="flex items-center space-x-2">
                              <span className="w-5 h-5 rounded-full bg-slate-900 text-amber-400 text-[10px] font-black flex items-center justify-center">
                                {idx + 1}
                              </span>
                              <span className="text-xs font-bold text-slate-900 font-cinzel">
                                {msg.label || `Notification Drop #${idx + 1}`}
                              </span>
                              <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                {idx === 0 && sendFirstImmediately 
                                  ? 'Instant Launch' 
                                  : `Day ${msg.dayOffset}`}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => setPreviewStepIndex(idx)}
                              className="text-[10px] font-bold text-amber-700 hover:text-amber-800 cursor-pointer"
                            >
                              Show in Phone Simulator →
                            </button>
                          </div>

                          <div className="space-y-3">
                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                  Push Headline (Drop #{idx + 1}) *
                                </label>
                                <span className="text-[9px] text-slate-400 font-mono">
                                  {msg.headline?.length || 0}/80
                                </span>
                              </div>
                              <input
                                type="text"
                                required
                                value={msg.headline}
                                onChange={(e) => {
                                  const updated = [...batchMessages];
                                  updated[idx].headline = e.target.value;
                                  setBatchMessages(updated);
                                }}
                                placeholder="Headline that appears on lock screen..."
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                              />
                            </div>

                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                  Push Message Body (Drop #{idx + 1}) *
                                </label>
                                <span className="text-[9px] text-slate-400 font-mono">
                                  {msg.body?.length || 0}/180
                                </span>
                              </div>
                              <textarea
                                rows="2"
                                required
                                value={msg.body}
                                onChange={(e) => {
                                  const updated = [...batchMessages];
                                  updated[idx].body = e.target.value;
                                  setBatchMessages(updated);
                                }}
                                placeholder="Descriptive copy displayed under headline..."
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Right: Interactive iPhone Lockscreen Preview for selected drop (4 cols) */}
                    <div className="lg:col-span-4 bg-slate-50/80 rounded-2xl border border-slate-200 p-4 flex flex-col items-center justify-between">
                      <div className="text-center mb-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                          Lock Screen Preview (Drop #{previewStepIndex + 1})
                        </span>
                        <p className="text-[11px] font-bold text-slate-800">
                          {batchMessages[previewStepIndex]?.label || `Drop #${previewStepIndex + 1}`}
                        </p>
                      </div>

                      {/* Phone simulator container */}
                      <div className="relative w-64 h-[380px] bg-gradient-to-b from-slate-200 via-white to-slate-200 rounded-[38px] border-[5px] border-slate-300 shadow-lg p-3 flex flex-col justify-between overflow-hidden">
                        {/* Dynamic Island */}
                        <div className="w-20 h-4 bg-slate-900 rounded-full mx-auto mb-1 flex items-center justify-center">
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-800 ml-auto mr-1.5" />
                        </div>

                        {/* Lock Clock */}
                        <div className="text-center space-y-0.5 mt-1">
                          <p className="text-[9px] font-semibold text-slate-500">Thursday, Live Drop</p>
                          <h2 className="text-2xl font-light text-slate-900 tracking-tight">09:41</h2>
                        </div>

                        {/* Notification Bubble */}
                        <div className="my-auto p-3.5 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-md space-y-1 animate-fadeIn">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-1.5">
                              <div className="w-4 h-4 rounded-md bg-amber-500 flex items-center justify-center text-white">
                                <Car className="w-2.5 h-2.5" />
                              </div>
                              <span className="text-[9px] font-black uppercase text-slate-900 font-cinzel">
                                AUTOVAULT • {isOnlineCar(selectedBatchCar) ? 'ONLINE DROP' : 'FLEET'}
                              </span>
                            </div>
                            <span className="text-[8px] text-slate-400 font-semibold">now</span>
                          </div>

                          <p className="text-[11px] font-bold text-slate-900 leading-tight">
                            {batchMessages[previewStepIndex]?.headline || 'Notification Headline'}
                          </p>
                          <p className="text-[10px] text-slate-600 leading-snug line-clamp-3">
                            {batchMessages[previewStepIndex]?.body || 'Notification message copy will appear here...'}
                          </p>
                        </div>

                        {/* Home Bar */}
                        <div className="w-24 h-1 bg-slate-400 rounded-full mx-auto mt-auto" />
                      </div>

                      <p className="text-[10px] text-slate-400 font-medium text-center mt-3">
                        Deep-links directly to vehicle detail view on client device
                      </p>
                    </div>
                  </div>
                </div>

                {/* LAUNCH BUTTON */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div className="text-xs text-slate-500 font-medium flex items-center space-x-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Automated scheduler checks every 30 seconds for scheduled drops</span>
                  </div>

                  <button
                    type="submit"
                    disabled={launchingBatch || !selectedBatchCar || batchMessages.length === 0}
                    className="px-8 py-3 rounded-xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-amber-600/20 hover:from-amber-600 hover:to-amber-800 transition-all cursor-pointer flex items-center space-x-2 active:scale-95 border border-amber-400/40 disabled:opacity-50"
                  >
                    <Flame className="w-4 h-4 text-amber-200" />
                    <span>
                      {launchingBatch 
                        ? 'Scheduling Batch...' 
                        : `Launch Campaign (${batchFrequencyCount} Drops • ${batchDurationDays} Days)`}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ACTIVE & SCHEDULED BATCH CAMPAIGNS LIST */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <div className="flex items-center space-x-2">
                <Layers className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-black uppercase text-slate-900 tracking-wider font-cinzel">
                  Active & Scheduled Multi-Day Batches ({batches.length})
                </h3>
              </div>

              <button
                type="button"
                onClick={fetchBatches}
                disabled={loadingBatches}
                className="text-xs font-bold text-slate-500 hover:text-slate-900 flex items-center space-x-1 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingBatches ? 'animate-spin' : ''}`} />
                <span>Refresh Schedulers</span>
              </button>
            </div>

            {batches.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-3xl border border-dashed border-slate-200 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
                  <Flame className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold text-slate-800 font-cinzel">
                  No Active Multi-Day Batch Campaigns
                </h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Create your first vehicle drip sequence to send sequential push drops across custom duration days for exotic cars.
                </p>
                <button
                  type="button"
                  onClick={() => setIsCreatingBatch(true)}
                  className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold uppercase tracking-wider hover:bg-amber-700 transition-all cursor-pointer shadow-xs"
                >
                  Create Batch Sequence
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {batches.map((batch) => {
                  const isExpanded = Boolean(expandedBatchIds[batch.id]);
                  const completedSteps = batch.completedCount || batch.messages?.filter(m => m.status === 'sent').length || 0;
                  const totalSteps = batch.messages?.length || batch.frequencyCount || 1;
                  const progressPercent = Math.min(100, Math.round((completedSteps / totalSteps) * 100));
                  const isOnline = batch.carDetails?.isOnlineListing;
                  const img = batch.carDetails?.image || 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=600&q=80';

                  return (
                    <div 
                      key={batch.id}
                      className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-4 hover:border-slate-300 transition-all"
                    >
                      {/* Batch Top Header Row */}
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        {/* Vehicle + Campaign Identity */}
                        <div className="flex items-start space-x-3.5">
                          <div className="w-20 h-16 rounded-xl overflow-hidden bg-slate-900 border border-slate-200 shrink-0 relative">
                            <img src={img} alt={batch.campaignName} className="w-full h-full object-cover" />
                            {isOnline && (
                              <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-amber-500 border border-white" />
                            )}
                          </div>

                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                                batch.status === 'active' 
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-300' 
                                  : batch.status === 'paused'
                                    ? 'bg-amber-50 text-amber-800 border border-amber-300'
                                    : 'bg-blue-50 text-blue-800 border border-blue-300'
                              }`}>
                                {batch.status === 'active' ? '● RUNNING' : batch.status === 'paused' ? '❚❚ PAUSED' : '✓ COMPLETED'}
                              </span>

                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                                isOnline 
                                  ? 'bg-amber-100 text-amber-900 border border-amber-300' 
                                  : 'bg-slate-100 text-slate-700'
                              }`}>
                                {isOnline ? '🌟 Online Marketplace' : '🏢 Showroom Fleet'}
                              </span>

                              <span className="text-[10px] text-slate-400 font-semibold">
                                ID: {batch.id}
                              </span>
                            </div>

                            <h4 className="text-sm sm:text-base font-extrabold text-slate-900 font-cinzel leading-tight">
                              {batch.campaignName}
                            </h4>

                            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs text-slate-500">
                              <span className="font-semibold">
                                {batch.durationDays} Days Duration
                              </span>
                              <span>•</span>
                              <span className="font-semibold">
                                {batch.frequencyCount} Drops
                              </span>
                              <span>•</span>
                              <span className="font-semibold text-slate-700">
                                {batch.carDetails?.price ? formatINR(batch.carDetails.price) : ''}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Batch Action Controls */}
                        <div className="flex items-center space-x-2 self-end lg:self-center">
                          {batch.status !== 'completed' && (
                            <button
                              type="button"
                              onClick={() => handleDispatchNextStep(batch.id)}
                              disabled={batchActionLoadingId === batch.id}
                              className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black uppercase tracking-wider shadow-sm transition-all cursor-pointer flex items-center space-x-1.5 active:scale-95 disabled:opacity-50"
                              title="Advance timeline and trigger next drop now"
                            >
                              <Zap className="w-3.5 h-3.5" />
                              <span>Trigger Next Drop Now</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleToggleBatch(batch.id)}
                            disabled={batchActionLoadingId === batch.id}
                            className={`p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                              batch.status === 'active' 
                                ? 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200' 
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-300'
                            }`}
                            title={batch.status === 'active' ? 'Pause Campaign' : 'Resume Campaign'}
                          >
                            {batch.status === 'active' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteBatch(batch.id)}
                            disabled={batchActionLoadingId === batch.id}
                            className="p-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition-all cursor-pointer"
                            title="Delete Campaign"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleExpandBatch(batch.id)}
                            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold transition-all cursor-pointer"
                            title="Toggle Step Details"
                          >
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Progress Bar & Cadence Ribbon */}
                      <div className="space-y-1.5 pt-2 border-t border-slate-100">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-700">
                            Sequence Progress: {completedSteps} of {totalSteps} Drops Sent
                          </span>
                          <span className="text-[11px] text-slate-500 font-medium">
                            {batch.nextScheduledDispatch 
                              ? `Next drop: ${new Date(batch.nextScheduledDispatch).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`
                              : 'All scheduled drops dispatched'}
                          </span>
                        </div>

                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 rounded-full transition-all duration-500"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                      </div>

                      {/* Expandable Step Breakdown */}
                      {isExpanded && batch.messages && (
                        <div className="pt-3 border-t border-slate-100 space-y-2.5 animate-fadeIn">
                          <h5 className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                            Timeline & Message Sequence Breakdown
                          </h5>

                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {batch.messages.map((m, idx) => {
                              const isSent = m.status === 'sent';
                              return (
                                <div 
                                  key={idx}
                                  className={`p-3.5 rounded-2xl border text-xs space-y-1.5 ${
                                    isSent 
                                      ? 'bg-emerald-50/60 border-emerald-300/80 text-emerald-950' 
                                      : 'bg-slate-50 border-slate-200 text-slate-800'
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="font-bold font-cinzel text-[11px]">
                                      Drop #{m.step} • {m.dayOffset === 0 ? 'Day 1' : `Day ${m.dayOffset}`}
                                    </span>
                                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                                      isSent ? 'bg-emerald-200 text-emerald-900' : 'bg-slate-200 text-slate-600'
                                    }`}>
                                      {isSent ? '✓ SENT' : '⏳ PENDING'}
                                    </span>
                                  </div>

                                  <p className="font-bold text-slate-900 text-xs truncate">
                                    {m.headline}
                                  </p>
                                  <p className="text-[11px] text-slate-600 line-clamp-2">
                                    {m.body}
                                  </p>

                                  <div className="pt-1 text-[10px] text-slate-400 font-medium">
                                    {isSent 
                                      ? `Dispatched: ${new Date(m.sentAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}`
                                      : `Scheduled: ${new Date(m.scheduledAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}`}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 2: INSTANT PUSH BROADCAST (ONE-OFF BLAST) */}
      {/* ========================================================================= */}
      {activeTab === 'instant' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fadeIn">
          {/* Left 2 Cols: Notification Composer */}
          <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-7 sm:p-8 space-y-6 shadow-xs">
            {/* Quick Preset Templates */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                Instant Push Presets
              </label>
              <div className="flex flex-wrap gap-2.5">
                {instantTemplates.map((tmpl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => applyInstantTemplate(tmpl)}
                    className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200/80 text-xs font-bold text-amber-900 transition-all cursor-pointer shadow-2xs"
                  >
                    {tmpl.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleInstantSend} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Push Alert Headline *
                </label>
                <input
                  type="text"
                  required
                  value={instantTitle}
                  onChange={(e) => setInstantTitle(e.target.value)}
                  placeholder="e.g. Exclusive New Arrival: Porsche 911 GT3"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-amber-500 font-bold transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Notification Message Body *
                </label>
                <textarea
                  rows="3"
                  required
                  value={instantBody}
                  onChange={(e) => setInstantBody(e.target.value)}
                  placeholder="Message that appears on the user's mobile lockscreen..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-amber-500 font-medium transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Notification Category
                  </label>
                  <select
                    value={instantType}
                    onChange={(e) => setInstantType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold transition-colors"
                  >
                    <option value="NEW_ARRIVAL">✨ Showroom Fleet (Cars)</option>
                    <option value="SERVICE_ALERT">🧼 Car Wash & Detailing (Service)</option>
                    <option value="FEATURE_ANNOUNCEMENT">🎥 1-on-1 Live Video Walkaround</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Attach Showcase Vehicle (Deep Link)
                  </label>
                  <select
                    value={instantTargetCarId}
                    onChange={(e) => setInstantTargetCarId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold transition-colors"
                  >
                    <option value="">None (General Broadcast)</option>
                    {cars.map(c => (
                      <option key={c.id} value={c.id}>
                        {isOnlineCar(c) ? '🌟 [ONLINE] ' : '🏢 '}
                        {c.year} {c.make} {c.model} ({formatINR(c.price)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-3 flex items-center justify-between">
                {instantSentSuccess ? (
                  <div className="flex items-center space-x-2 text-emerald-600 text-xs font-bold">
                    <CheckCircle className="w-4 h-4" />
                    <span>Broadcast Dispatched to Mobile Network!</span>
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-500 font-medium">
                    Delivered instantaneously via WebSockets & Push Stream
                  </div>
                )}

                <button
                  type="submit"
                  disabled={instantSending}
                  className="bg-amber-600 hover:bg-amber-700 text-white px-7 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md shadow-amber-600/20 flex items-center space-x-2 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{instantSending ? 'Broadcasting...' : 'Dispatch Push Alert'}</span>
                </button>
              </div>
            </form>

            {/* Broadcast History Table */}
            <div className="pt-6 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Recent Broadcast Log ({notifications.length})
                </h4>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className="text-[11px] font-bold text-amber-700 hover:text-amber-900 cursor-pointer"
                  >
                    Full History →
                  </button>
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      disabled={clearingHistory}
                      onClick={handleClearHistory}
                      className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[11px] font-bold flex items-center space-x-1 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Clear All</span>
                    </button>
                  )}
                </div>
              </div>
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-4 text-center">No push notifications in history.</p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
                  {notifications.map((n) => (
                    <div key={n.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <p className="font-bold text-slate-900 truncate">{n.title}</p>
                        <p className="text-[11px] text-slate-500 line-clamp-1">{n.body}</p>
                        {n.sentAt && (
                          <p className="text-[10px] text-slate-400 font-mono">
                            {new Date(n.sentAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center space-x-2 flex-shrink-0">
                        <span className="text-emerald-700 text-[10px] font-bold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          Sent
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteSingleNotification(n.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          title="Delete from history"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Col: Interactive iPhone Notification Simulator */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-xs flex flex-col items-center justify-between">
            <div className="text-center mb-4">
              <h3 className="text-base font-bold text-slate-900 font-cinzel">Mobile Lock Screen Preview</h3>
              <p className="text-[11px] text-slate-500 font-medium">Real-time simulation on client iOS 18 device</p>
            </div>

            {/* Clean Silver / Titanium iPhone Frame Mockup */}
            <div className="relative w-72 h-[490px] bg-gradient-to-b from-slate-100 via-white to-slate-100 rounded-[44px] border-[7px] border-slate-300 shadow-xl p-4 flex flex-col justify-between overflow-hidden">
              {/* Dynamic Island */}
              <div className="w-24 h-5 bg-slate-900 rounded-full mx-auto mb-2 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-slate-800 ml-auto mr-2" />
              </div>

              {/* Time on Lockscreen */}
              <div className="text-center mt-2 space-y-0.5">
                <p className="text-[11px] font-semibold text-slate-500">Live Instant Broadcast</p>
                <h1 className="text-4xl font-light text-slate-900 tracking-tight">09:41</h1>
              </div>

              {/* Simulated Push Notification Banner */}
              <div className="my-auto p-4 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-xl space-y-1.5 animate-bounce">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 rounded-md bg-amber-500 flex items-center justify-center">
                      <Car className="w-3 h-3 text-white" />
                    </div>
                    <span className="text-[11px] font-extrabold text-slate-900 font-cinzel">AUTOVAULT</span>
                  </div>
                  <span className="text-[9px] text-slate-400 font-semibold">now</span>
                </div>
                <p className="text-xs font-bold text-slate-900 leading-tight">
                  {instantTitle || 'New Push Notification'}
                </p>
                <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">
                  {instantBody || 'Notification text will appear here...'}
                </p>
              </div>

              {/* Bottom Home Indicator */}
              <div className="w-32 h-1 bg-slate-400 rounded-full mx-auto mt-auto" />
            </div>

            <div className="text-center mt-4">
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                Live Socket.IO Sync Active
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 3: SENT PUSH NOTIFICATION HISTORY (VIEW & CLEAR)                  */}
      {/* ========================================================================= */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-7 shadow-xs space-y-5 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 font-cinzel flex items-center space-x-2">
                <Clock className="w-5 h-5 text-amber-600 shrink-0" />
                <span>Sent Push Notification History ({notifications.length})</span>
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Audit every push notification dispatched to customer apps (Instant Blasts, Drip Campaigns, New Arrivals & Live Call Alerts).
              </p>
            </div>

            {notifications.length > 0 && (
              <button
                type="button"
                disabled={clearingHistory}
                onClick={handleClearHistory}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-2 shadow-sm transition-all cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>{clearingHistory ? 'Clearing...' : 'Clear All Notifications'}</span>
              </button>
            )}
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search sent notifications by title, message, or category..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-9 py-2.5 text-xs font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
            />
            {historySearch && (
              <button
                type="button"
                onClick={() => setHistorySearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Sent Notifications List */}
          {filteredHistory.length === 0 ? (
            <div className="py-14 text-center space-y-2 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
              <BellRing className="w-9 h-9 text-slate-300 mx-auto" />
              <h4 className="text-sm font-bold text-slate-800">
                {notifications.length === 0 ? 'Push Notification History Cleared' : 'No Matching Notifications'}
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {notifications.length === 0
                  ? 'All sent push notification logs have been cleared. New alerts dispatched from Instant Blast, Drip Batches, or New Arrivals will appear here.'
                  : 'Try clearing the search query to see all sent push alerts.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
              {filteredHistory.map((n) => {
                const linkedCar = n.targetCarId ? cars.find(c => c.id === n.targetCarId) : null;
                return (
                  <div
                    key={n.id}
                    className="p-3.5 sm:p-4 bg-white hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-bold uppercase tracking-wider">
                          {n.category || n.type || 'Push Alert'}
                        </span>
                        {n.batchId && (
                          <span className="px-2 py-0.5 rounded-md bg-purple-50 border border-purple-200 text-purple-800 text-[10px] font-bold">
                            Drip Step #{n.stepIndex || 1}
                          </span>
                        )}
                        {linkedCar && (
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-semibold flex items-center space-x-1">
                            <Car className="w-3 h-3 text-amber-600 shrink-0" />
                            <span>{linkedCar.year} {linkedCar.make} {linkedCar.model}</span>
                          </span>
                        )}
                        {n.sentAt && (
                          <span className="text-[11px] text-slate-400 font-mono">
                            {new Date(n.sentAt).toLocaleString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        )}
                      </div>

                      <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                        {n.title}
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {n.body}
                      </p>
                    </div>

                    <div className="flex items-center justify-end space-x-2 shrink-0">
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center space-x-1">
                        <CheckCircle className="w-3 h-3" />
                        <span>Sent</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteSingleNotification(n.id)}
                        className="p-2 rounded-xl bg-white hover:bg-red-50 text-slate-400 hover:text-red-600 border border-slate-200 hover:border-red-200 transition-colors cursor-pointer"
                        title="Delete Notification"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
