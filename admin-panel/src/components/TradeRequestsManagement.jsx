import React, { useState, useEffect } from 'react';
import { 
  Repeat, 
  Tag, 
  CarFront, 
  Calendar, 
  Gauge, 
  IndianRupee, 
  Phone, 
  Mail, 
  User, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Trash2, 
  ArrowRight, 
  Sparkles, 
  Image as ImageIcon, 
  Video, 
  ExternalLink,
  Search,
  Filter,
  Check,
  X,
  Building2,
  Globe,
  MapPin,
  LocateFixed,
  Send,
  Radio,
  CreditCard
} from 'lucide-react';
import { formatINR, API_BASE_URL } from '../utils/format';
import RazorpayConfigModal from './RazorpayConfigModal';

const STATUS_OPTIONS = [
  'Pending Review',
  'Pending Drop-off at Hub',
  'Vehicle Received at Hub',
  'Pending Admin Approval',
  'Approved & Live on Website',
  'Approved & Live on Platform',
  'Under Inspection',
  'Valuation Offered',
  'Accepted by VIP',
  'Declined'
];

export default function TradeRequestsManagement({ socket, settings }) {
  const isExchangeEnabled = settings?.enableExchange !== false;
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all'); // 'all', 'park-n-sale', 'online', 'exchange'
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editStatus, setEditStatus] = useState('');
  const [editOffer, setEditOffer] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // Platform Online Sales Setting States
  const [enableOnlineSales, setEnableOnlineSales] = useState(true);
  const [onlineListingFee, setOnlineListingFee] = useState(2999);

  useEffect(() => {
    if (!isExchangeEnabled && filterType === 'exchange') {
      setFilterType('all');
    }
  }, [isExchangeEnabled, filterType]);
  const [onlineListingDurationDays, setOnlineListingDurationDays] = useState(30);
  const [isUpdatingSettings, setIsUpdatingSettings] = useState(false);
  const [deletingListingId, setDeletingListingId] = useState(null);
  const [isRazorpayModalOpen, setIsRazorpayModalOpen] = useState(false);

  const fetchSettings = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/settings`);
      const data = await res.json();
      if (data.success && data.data) {
        if (data.data.enableOnlineSales !== undefined) setEnableOnlineSales(Boolean(data.data.enableOnlineSales));
        if (data.data.onlineListingFee) setOnlineListingFee(Number(data.data.onlineListingFee));
        if (data.data.onlineListingDurationDays) setOnlineListingDurationDays(Number(data.data.onlineListingDurationDays));
      }
    } catch (e) {
      console.warn('Failed to fetch platform settings:', e);
    }
  };

  const handleToggleOnlineSales = async () => {
    const nextVal = !enableOnlineSales;
    setIsUpdatingSettings(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enableOnlineSales: nextVal })
      });
      const data = await res.json();
      if (data.success) {
        setEnableOnlineSales(nextVal);
      }
    } catch (err) {
      console.error('Failed to toggle online sales:', err);
    } finally {
      setIsUpdatingSettings(false);
    }
  };

  const handleEditFee = async () => {
    const input = window.prompt('Enter new Online Listing Charge in INR (₹):', String(onlineListingFee));
    if (!input || isNaN(Number(input))) return;
    const newFee = Math.max(0, Number(input));
    try {
      const res = await fetch(`${API_BASE_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ onlineListingFee: newFee })
      });
      const data = await res.json();
      if (data.success) {
        setOnlineListingFee(newFee);
      }
    } catch (err) {
      console.error('Failed to update fee:', err);
    }
  };

  // Delete expired or active online listing from platform and cars catalog
  const handleDeleteOnlineListing = async (carId, requestId) => {
    if (!window.confirm('Are you sure you want to delete this online vehicle listing from the live platform?')) return;
    setDeletingListingId(carId || requestId);
    try {
      const targetId = carId || requestId;
      const res = await fetch(`${API_BASE_URL}/api/online-listings/${targetId}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || 'Online listing removed successfully.');
        fetchRequests();
      } else {
        alert(data.message || 'Could not remove listing');
      }
    } catch (err) {
      console.error('Failed to delete online listing:', err);
      alert('Network error deleting online listing');
    } finally {
      setDeletingListingId(null);
    }
  };

  const fetchRequests = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/trade-requests`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setRequests(data.data);
      }
    } catch (err) {
      console.error('Failed to load trade requests:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
    fetchSettings();

    if (socket) {
      socket.on('new-trade-request', (newReq) => {
        setRequests(prev => [newReq, ...prev]);
      });
      socket.on('trade-request-updated', (updated) => {
        setRequests(prev => prev.map(r => r.id === updated.id ? updated : r));
      });
      socket.on('trade-request-deleted', ({ id }) => {
        setRequests(prev => prev.filter(r => r.id !== id));
      });
      socket.on('settings-updated', (s) => {
        if (s.enableOnlineSales !== undefined) setEnableOnlineSales(Boolean(s.enableOnlineSales));
        if (s.onlineListingFee) setOnlineListingFee(Number(s.onlineListingFee));
        if (s.onlineListingDurationDays) setOnlineListingDurationDays(Number(s.onlineListingDurationDays));
      });
    }
  }, [socket]);

  // Mark vehicle as received at showroom hub (Park n Sale)
  const handleMarkReceived = async (id) => {
    setActionLoadingId(id);
    try {
      const res = await fetch(`${API_BASE_URL}/api/trade-requests/${id}/mark-received`, {
        method: 'POST'
      });
      const data = await res.json();
      if (data.success) {
        setRequests(prev => prev.map(r => r.id === id ? data.data : r));
      } else {
        alert(data.message || 'Error marking vehicle as received');
      }
    } catch (err) {
      console.error('Failed to mark vehicle received:', err);
      alert('Network error marking vehicle as received');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Approve vehicle and publish live to website / platform
  const handleApproveAndPublish = async (reqObj) => {
    const isParkNSale = reqObj.saleMethod === 'park-n-sale';
    const targetPlatform = isParkNSale ? 'AutoVault Website (Showroom Consignment)' : 'AutoVault Platform (Online Listing)';
    
    const defaultPrice = reqObj.valuationOffer || reqObj.expectedPrice || 15000000;
    const inputPrice = window.prompt(
      `Approve & Publish Live to ${targetPlatform}!\n\nEnter live listing price in ₹ INR:`, 
      defaultPrice
    );
    if (inputPrice === null) return;
    const numPrice = Number(inputPrice);
    if (isNaN(numPrice) || numPrice <= 0) {
      alert('Please enter a valid numeric price amount');
      return;
    }

    setActionLoadingId(reqObj.id);
    try {
      const res = await fetch(`${API_BASE_URL}/api/trade-requests/${reqObj.id}/approve-and-publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price: numPrice })
      });
      const data = await res.json();
      if (data.success) {
        setRequests(prev => prev.map(r => r.id === reqObj.id ? data.data.tradeRequest : r));
        alert(`🎉 Success! Vehicle is now LIVE on ${isParkNSale ? 'AutoVault Website' : 'AutoVault Platform'} with Car ID: ${data.data.car.id}`);
      } else {
        alert(data.message || 'Failed to approve and publish vehicle');
      }
    } catch (err) {
      console.error('Failed to approve vehicle:', err);
      alert('Network error approving and publishing vehicle');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleStartEdit = (req) => {
    setEditingId(req.id);
    setEditStatus(req.status || 'Pending Review');
    setEditOffer(req.valuationOffer ? String(req.valuationOffer) : '');
    setEditNotes(req.notes || '');
  };

  const handleSaveEvaluation = async (id) => {
    setSavingId(id);
    try {
      const payload = {
        status: editStatus,
        valuationOffer: editOffer ? Number(editOffer) : null,
        notes: editNotes
      };

      const res = await fetch(`${API_BASE_URL}/api/trade-requests/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setRequests(prev => prev.map(r => r.id === id ? data.data : r));
        setEditingId(null);
      }
    } catch (err) {
      console.error('Failed to update valuation:', err);
      alert('Error updating valuation');
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to permanently delete this trade submission?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/trade-requests/${id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        setRequests(prev => prev.filter(r => r.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete trade request:', err);
    }
  };

  const filtered = requests.filter(r => {
    let matchesType = true;
    if (filterType === 'park-n-sale') {
      matchesType = r.type === 'sell' && r.saleMethod === 'park-n-sale';
    } else if (filterType === 'online') {
      matchesType = r.type === 'sell' && r.saleMethod === 'online';
    } else if (filterType === 'exchange') {
      matchesType = r.type === 'exchange';
    }

    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    const s = search.toLowerCase();
    const matchesSearch = !search ||
      r.clientName?.toLowerCase().includes(s) ||
      r.clientPhone?.toLowerCase().includes(s) ||
      r.brand?.toLowerCase().includes(s) ||
      r.model?.toLowerCase().includes(s) ||
      r.hubName?.toLowerCase().includes(s) ||
      r.city?.toLowerCase().includes(s) ||
      r.state?.toLowerCase().includes(s) ||
      r.exchangePreferences?.desiredBrand?.toLowerCase().includes(s) ||
      r.exchangePreferences?.desiredModel?.toLowerCase().includes(s);
    return matchesType && matchesStatus && matchesSearch;
  });

  const totalParkNSale = requests.filter(r => r.type === 'sell' && r.saleMethod === 'park-n-sale').length;
  const totalOnline = requests.filter(r => r.type === 'sell' && r.saleMethod === 'online').length;
  const totalExchanges = requests.filter(r => r.type === 'exchange').length;
  const totalLive = requests.filter(r => r.status?.includes('Live')).length;

  return (
    <div className="p-2 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6 w-full">
      {/* Header with Online Sales Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-200">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 font-cinzel whitespace-nowrap">Sell & Exchange Desk</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300 uppercase tracking-wider whitespace-nowrap shrink-0">
              PARK N SALE • ONLINE • EXCHANGE
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Review customer Park n Sale showroom consignments, Online GPS listings, vehicle drop-offs, and publish approved cars live
          </p>
        </div>

        {/* Online Sales Control Suite: Toggle Online Sales + Listing Fee */}
        <div className="flex flex-wrap items-center lg:justify-end gap-2.5 shrink-0">
          {/* Online Sales Enable/Disable Provision Toggle */}
          <div className="flex items-center space-x-2.5 bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-xl shadow-2xs shrink-0">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${enableOnlineSales ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
            <div className="text-left min-w-[146px]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                Online Marketplace
              </p>
              <p className={`text-xs font-black whitespace-nowrap ${enableOnlineSales ? 'text-emerald-700' : 'text-red-600'}`}>
                {enableOnlineSales ? 'ACTIVE & ACCEPTING' : 'TEMPORARILY DISABLED'}
              </p>
            </div>
            <button
              type="button"
              disabled={isUpdatingSettings}
              onClick={handleToggleOnlineSales}
              className={`ml-2 min-w-[138px] text-center px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                enableOnlineSales 
                  ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200' 
                  : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs'
              }`}
            >
              {isUpdatingSettings ? 'Saving...' : enableOnlineSales ? 'Disable Online Sales' : 'Enable Online Sales'}
            </button>
          </div>

          {/* Online Listing Fee Badge & Editor */}
          <div className="flex items-center space-x-2 bg-amber-50/80 border border-amber-200 px-3.5 py-2 rounded-xl text-amber-900 shadow-2xs shrink-0 whitespace-nowrap">
            <Globe className="w-4 h-4 text-amber-600 shrink-0" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Listing Charge</p>
              <p className="text-xs font-black text-amber-950">₹{onlineListingFee.toLocaleString('en-IN')} / {onlineListingDurationDays} Days</p>
            </div>
            <button
              type="button"
              onClick={() => setIsRazorpayModalOpen(true)}
              className="text-[10px] font-bold underline text-amber-800 hover:text-amber-950 ml-1 cursor-pointer"
            >
              Edit Fee
            </button>
          </div>

          {/* Razorpay Gateway Configuration Button */}
          <button
            type="button"
            onClick={() => setIsRazorpayModalOpen(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-95 text-amber-400 text-xs font-bold transition-all shadow-xs cursor-pointer border border-amber-400/30 whitespace-nowrap shrink-0"
          >
            <CreditCard className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Configure Razorpay</span>
          </button>
        </div>
      </div>

      {/* Stats Ribbon */}
      <div className={`grid grid-cols-2 ${isExchangeEnabled ? 'md:grid-cols-4' : 'md:grid-cols-3'} gap-4`}>
        {/* Park n Sale */}
        <div className="p-4 rounded-2xl bg-white border border-amber-200 bg-amber-50/20 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-900 uppercase tracking-wider">Park n Sale</span>
            <span className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center text-amber-800 font-bold">
              <Building2 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold text-amber-950 mt-2 font-cinzel">{totalParkNSale}</p>
          <p className="text-[10px] text-amber-700 mt-0.5">Showroom Hub Consignments</p>
        </div>

        {/* Online Sale */}
        <div className="p-4 rounded-2xl bg-white border border-blue-200 bg-blue-50/20 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Online Sale</span>
            <span className="w-8 h-8 rounded-xl bg-blue-100 flex items-center justify-center text-blue-800 font-bold">
              <Globe className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold text-blue-950 mt-2 font-cinzel">{totalOnline}</p>
          <p className="text-[10px] text-blue-700 mt-0.5">Direct Verified GPS Listings</p>
        </div>

        {/* Exchanges */}
        {isExchangeEnabled && (
          <div className="p-4 rounded-2xl bg-white border border-purple-200 bg-purple-50/20 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-900 uppercase tracking-wider">Exchanges</span>
              <span className="w-8 h-8 rounded-xl bg-purple-100 flex items-center justify-center text-purple-800 font-bold">
                <Repeat className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold text-purple-950 mt-2 font-cinzel">{totalExchanges}</p>
            <p className="text-[10px] text-purple-700 mt-0.5">Trade-in & Upgrades</p>
          </div>
        )}

        {/* Live on Platform / Website */}
        <div className="p-4 rounded-2xl bg-white border border-emerald-200 bg-emerald-50/20 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-900 uppercase tracking-wider">Published Live</span>
            <span className="w-8 h-8 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-800 font-bold">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold text-emerald-950 mt-2 font-cinzel">{totalLive}</p>
          <p className="text-[10px] text-emerald-700 mt-0.5">Active Fleet Listings</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex items-center space-x-2 w-full sm:w-auto flex-wrap gap-y-2">
          {/* Type filters */}
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterType === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              All ({requests.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('park-n-sale')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1 cursor-pointer ${
                filterType === 'park-n-sale' ? 'bg-amber-600 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-3 h-3" />
              <span>Park n Sale ({totalParkNSale})</span>
            </button>
            <button
              type="button"
              onClick={() => setFilterType('online')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1 cursor-pointer ${
                filterType === 'online' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Globe className="w-3 h-3" />
              <span>Online ({totalOnline})</span>
            </button>
            {isExchangeEnabled && (
              <button
                type="button"
                onClick={() => setFilterType('exchange')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1 cursor-pointer ${
                  filterType === 'exchange' ? 'bg-purple-600 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Repeat className="w-3 h-3" />
                <span>Exchange ({totalExchanges})</span>
              </button>
            )}
          </div>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-bold text-slate-700 focus:outline-none cursor-pointer"
          >
            <option value="all">All Statuses</option>
            {STATUS_OPTIONS.map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search VIP, brand, hub, city..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white"
          />
        </div>
      </div>

      {/* Submissions List */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 font-medium">Loading trade submissions...</div>
      ) : filtered.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white border border-slate-200 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Repeat className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 font-cinzel">No Submissions Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              There are currently no vehicle submissions matching your search or filter.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((req) => {
            const isEditing = editingId === req.id;
            const isExchange = req.type === 'exchange';
            const isParkNSale = req.type === 'sell' && req.saleMethod === 'park-n-sale';
            const isOnline = req.type === 'sell' && req.saleMethod === 'online';
            const isLive = req.status?.includes('Live');
            const isReceived = req.status === 'Vehicle Received at Hub';
            const isPendingDropOff = req.status === 'Pending Drop-off at Hub';
            const isPendingOnlineApproval = req.status === 'Pending Admin Approval';

            return (
              <div
                key={req.id}
                className={`p-6 rounded-3xl bg-white border shadow-xs space-y-4 transition-all ${
                  isLive 
                    ? 'border-emerald-300 ring-1 ring-emerald-500/10' 
                    : isParkNSale 
                    ? 'border-amber-200 hover:border-amber-400' 
                    : isOnline 
                    ? 'border-blue-200 hover:border-blue-400' 
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {/* Top Bar: Badges + Dates + Delete */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                    {/* Mode Badge */}
                    {isParkNSale ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase flex items-center space-x-1 bg-amber-100 text-amber-900 border border-amber-300">
                        <Building2 className="w-3 h-3 text-amber-700" />
                        <span>Park n Sale Consignment</span>
                      </span>
                    ) : isOnline ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase flex items-center space-x-1 bg-blue-100 text-blue-900 border border-blue-300">
                        <Globe className="w-3 h-3 text-blue-700" />
                        <span>Online Sale Listing</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase flex items-center space-x-1 bg-purple-100 text-purple-900 border border-purple-300">
                        <Repeat className="w-3 h-3 text-purple-700" />
                        <span>Exchange / Trade-In</span>
                      </span>
                    )}

                    {/* Status Badge */}
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                      isLive
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : isReceived
                        ? 'bg-blue-600 text-white shadow-xs'
                        : isPendingDropOff
                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                        : isPendingOnlineApproval
                        ? 'bg-blue-100 text-blue-900 border border-blue-300'
                        : req.status === 'Valuation Offered'
                        ? 'bg-purple-100 text-purple-900 border border-purple-300'
                        : req.status === 'Accepted by VIP'
                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                        : req.status === 'Declined'
                        ? 'bg-red-100 text-red-900 border border-red-300'
                        : 'bg-slate-100 text-slate-700 border border-slate-300'
                    }`}>
                      {req.status || 'Pending Review'}
                    </span>

                    <span className="text-[11px] text-slate-400 font-mono font-bold">
                      #{req.id.toUpperCase()}
                    </span>
                  </div>

                  <div className="flex items-center space-x-3 text-xs text-slate-400">
                    <span className="flex items-center space-x-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>{new Date(req.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => handleDelete(req.id)}
                      className="p-1 rounded-lg text-slate-300 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      title="Delete Request"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* WORKFLOW BANNER: PARK N SALE vs ONLINE SPECIFICS */}
                {isParkNSale && (
                  <div className={`p-3.5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                    isLive 
                      ? 'bg-emerald-50/80 border-emerald-200' 
                      : isReceived 
                      ? 'bg-blue-50/80 border-blue-200' 
                      : 'bg-amber-50/70 border-amber-200'
                  }`}>
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <Building2 className="w-4 h-4 text-amber-700" />
                        <h5 className="text-xs font-black uppercase tracking-wider text-slate-900">
                          Showroom Hub: <span className="text-amber-800">{req.hubName || 'AutoVault Flagship Hub'}</span>
                        </h5>
                      </div>
                      <p className="text-xs text-slate-600 flex items-center space-x-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>Customer Drop-Off Schedule: <strong>{req.dropOffDate || 'Pending Schedule'}</strong> ({req.dropOffTime || 'Day Slot'})</span>
                      </p>
                      {isReceived && (
                        <p className="text-[11px] text-blue-700 font-bold flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                          <span>Vehicle received at hub on {req.receivedAt ? new Date(req.receivedAt).toLocaleDateString('en-IN') : 'recently'}. Ready for live approval!</span>
                        </p>
                      )}
                      {isLive && (
                        <p className="text-[11px] text-emerald-800 font-bold flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Vehicle is approved and LIVE on AutoVault Website (Listing ID: #{req.publishedCarId})</span>
                        </p>
                      )}
                    </div>

                    {/* Park n Sale Action Buttons */}
                    <div className="flex items-center space-x-2 shrink-0">
                      {isPendingDropOff && (
                        <button
                          type="button"
                          disabled={actionLoadingId === req.id}
                          onClick={() => handleMarkReceived(req.id)}
                          className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-black uppercase tracking-wider flex items-center space-x-1.5 cursor-pointer shadow-md shadow-blue-600/20 transition-all"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Mark Vehicle Received at Hub</span>
                        </button>
                      )}

                      {!isLive && (
                        <button
                          type="button"
                          disabled={actionLoadingId === req.id}
                          onClick={() => handleApproveAndPublish(req)}
                          className={`px-3.5 py-2 rounded-xl text-white text-xs font-black uppercase tracking-wider flex items-center space-x-1.5 cursor-pointer shadow-md transition-all ${
                            isReceived 
                              ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20 ring-2 ring-emerald-400/40' 
                              : 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Approve & Go Live on Website</span>
                        </button>
                      )}

                      {isLive && (
                        <span className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-black flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Live on Website</span>
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {isOnline && (
                  <div className={`p-3.5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                    isLive 
                      ? 'bg-emerald-50/80 border-emerald-200' 
                      : 'bg-blue-50/70 border-blue-200'
                  }`}>
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <Globe className="w-4 h-4 text-blue-700" />
                        <h5 className="text-xs font-black uppercase tracking-wider text-slate-900">
                          Digital Listing Location: <span className="text-blue-900">{req.city || 'City'}, {req.state || 'State'}</span>
                        </h5>
                      </div>

                      {req.locationAddress && (
                        <p className="text-xs text-slate-600 flex items-center space-x-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-500" />
                          <span>Address / Landmark: {req.locationAddress}</span>
                        </p>
                      )}

                      {req.latitude && req.longitude ? (
                        <div className="flex items-center space-x-2 pt-0.5">
                          <span className="text-[11px] font-mono text-blue-950 font-bold bg-blue-100/70 px-2 py-0.5 rounded">
                            GPS: {req.latitude}° N, {req.longitude}° E
                          </span>
                          <a
                            href={`https://www.google.com/maps?q=${req.latitude},${req.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] font-bold text-blue-700 hover:text-blue-900 flex items-center space-x-1 underline"
                          >
                            <span>Open Google Maps</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      ) : (
                        <p className="text-[10px] text-slate-400 italic">No GPS coordinates captured</p>
                      )}

                      {/* Razorpay Payment Status Badge */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {req.paymentId ? (
                          <span className="px-2.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-300 text-[11px] font-bold flex items-center space-x-1">
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>Razorpay Paid: ₹{req.paymentAmount || onlineListingFee} (ID: {req.paymentId})</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-lg bg-blue-100/70 text-blue-900 text-[10px] font-bold">
                            Listing Fee: ₹{req.paymentAmount || onlineListingFee} for 30 Days
                          </span>
                        )}

                        {isLive && req.publishedAt && (
                          <span className="text-[11px] text-slate-500 font-medium flex items-center space-x-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>Expires: {new Date(new Date(req.publishedAt).getTime() + (30 * 86400000)).toLocaleDateString('en-IN')}</span>
                          </span>
                        )}
                      </div>

                      {isLive && (
                        <p className="text-[11px] text-emerald-800 font-bold flex items-center space-x-1 pt-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Vehicle is approved and LIVE on AutoVault Platform (Listing ID: #{req.publishedCarId})</span>
                        </p>
                      )}
                    </div>

                    {/* Online Sale Action Buttons */}
                    <div className="flex items-center space-x-2 shrink-0">
                      {!isLive ? (
                        <button
                          type="button"
                          disabled={actionLoadingId === req.id}
                          onClick={() => handleApproveAndPublish(req)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-black uppercase tracking-wider flex items-center space-x-1.5 cursor-pointer shadow-md shadow-emerald-600/20 ring-2 ring-emerald-400/40 transition-all"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Approve & Go Live on Platform</span>
                        </button>
                      ) : (
                        <div className="flex items-center space-x-2">
                          <span className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-black flex items-center space-x-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Live on Platform</span>
                          </span>

                          <button
                            type="button"
                            disabled={deletingListingId === (req.publishedCarId || req.id)}
                            onClick={() => handleDeleteOnlineListing(req.publishedCarId, req.id)}
                            className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold flex items-center space-x-1 cursor-pointer transition-colors"
                            title="Delete this listing after 30 days"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-red-600" />
                            <span>{deletingListingId === (req.publishedCarId || req.id) ? 'Deleting...' : 'Delete Listing (30 Days)'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Two-Column Layout: Vehicle Details vs Client & Inspection Media */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  
                  {/* Left Column: Vehicle To Sell / Trade (6 cols) */}
                  <div className="lg:col-span-6 space-y-2">
                    <div className="h-5 text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
                      <CarFront className="w-3.5 h-3.5 text-amber-600" />
                      <span>Vehicle Details</span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex items-start space-x-4">
                      {/* Media Thumbnails */}
                      <div className="flex-shrink-0">
                        {req.mediaUrls && req.mediaUrls.length > 0 ? (
                          <div className="space-y-1">
                            <div 
                              onClick={() => setSelectedMedia(req.mediaUrls[0])}
                              className="w-28 h-20 rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 cursor-pointer relative group shadow-2xs"
                            >
                              <img
                                src={req.mediaUrls[0]}
                                alt={req.model}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                              <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-[10px] font-bold">
                                View Full
                              </div>
                            </div>
                            {req.mediaUrls.length > 1 && (
                              <p className="text-[10px] text-slate-400 text-center font-bold">
                                +{req.mediaUrls.length - 1} more media
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="w-28 h-20 rounded-2xl border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-slate-400">
                            <ImageIcon className="w-5 h-5 mb-0.5" />
                            <span className="text-[9px] font-bold">No Media</span>
                          </div>
                        )}
                      </div>

                      {/* Specs */}
                      <div className="space-y-1 flex-1 min-w-0">
                        <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wide">
                          {req.brand}
                        </span>
                        <h4 className="text-base font-extrabold text-slate-900 font-cinzel leading-tight truncate">
                          {req.year} {req.model}
                        </h4>

                        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-600">
                          <span className="flex items-center space-x-1 bg-slate-100 px-2 py-0.5 rounded-md font-semibold">
                            <Gauge className="w-3 h-3 text-slate-500" />
                            <span>{req.km ? `${Number(req.km).toLocaleString()} km` : '0 km'}</span>
                          </span>

                          <span className="flex items-center space-x-1 bg-slate-100 px-2 py-0.5 rounded-md font-semibold">
                            <Calendar className="w-3 h-3 text-slate-500" />
                            <span>{req.year}</span>
                          </span>

                          {req.expectedPrice && (
                            <span className="flex items-center space-x-1 bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-md font-bold">
                              <span>Expected: {formatINR(req.expectedPrice)}</span>
                            </span>
                          )}
                        </div>

                        {req.notes && (
                          <p className="text-xs text-slate-600 italic bg-white/70 p-2 rounded-xl border border-slate-200/60 mt-2">
                            "{req.notes}"
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Client Contact + Exchange Desired Vehicle (6 cols) */}
                  <div className="lg:col-span-6 space-y-2">
                    <div className="h-5 text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
                      <User className="w-3.5 h-3.5 text-amber-600" />
                      <span>VIP Client Contact</span>
                    </div>

                    {/* VIP Client Contact Info Box */}
                    <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs">
                            <User className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900 font-cinzel">{req.clientName}</p>
                            <p className="text-[11px] text-slate-500 font-medium">{req.clientPhone}</p>
                          </div>
                        </div>

                        <a
                          href={`tel:${req.clientPhone}`}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center space-x-1.5 shadow-2xs transition-all active:scale-95"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Call VIP</span>
                        </a>
                      </div>
                    </div>

                    {/* If Exchange: Desired Vehicle Upgrade Card */}
                    {isExchange && req.exchangePreferences && (
                      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-purple-500/10 to-indigo-500/5 border border-purple-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase tracking-wider text-purple-900 flex items-center space-x-1">
                            <Sparkles className="w-3 h-3 text-purple-600" />
                            <span>Desired Upgrade in Exchange</span>
                          </span>
                          <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">
                            Inventory Match
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-[10px] text-slate-400 font-medium">Desired Brand:</span>
                            <p className="font-bold text-slate-900">{req.exchangePreferences.desiredBrand || 'Any'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-medium">Desired Model:</span>
                            <p className="font-bold text-slate-900">{req.exchangePreferences.desiredModel || 'Any Curated Exotic'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-medium">Model Year Range:</span>
                            <p className="font-bold text-slate-900">{req.exchangePreferences.desiredYearRange || 'Recent'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-medium">Budget Range:</span>
                            <p className="font-extrabold text-amber-700">{req.exchangePreferences.desiredPriceRange || 'Flexible'}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Official Valuation & Status Action Desk */}
                <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center space-x-1.5 font-cinzel">
                      <IndianRupee className="w-3.5 h-3.5" />
                      <span>Official AutoVault Valuation & Desk Status</span>
                    </span>

                    {req.valuationOffer && (
                      <span className="text-sm font-extrabold text-amber-400 font-cinzel">
                        Offer: {formatINR(req.valuationOffer)}
                      </span>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Valuation Status</label>
                        <select
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value)}
                          className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-bold focus:outline-none focus:border-amber-500 cursor-pointer"
                        >
                          {STATUS_OPTIONS.map(opt => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Valuation Offer (₹ Numeric)</label>
                        <input
                          type="number"
                          value={editOffer}
                          onChange={(e) => setEditOffer(e.target.value)}
                          placeholder="e.g. 17500000 (1.75 Cr)"
                          className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                        />
                        {editOffer && (
                          <span className="text-[10px] text-amber-400 font-bold mt-0.5 block">
                            Formatted: {formatINR(Number(editOffer))}
                          </span>
                        )}
                      </div>

                      <div className="flex items-end space-x-2">
                        <button
                          type="button"
                          disabled={savingId === req.id}
                          onClick={() => handleSaveEvaluation(req.id)}
                          className="flex-1 bg-amber-500 hover:bg-amber-600 text-slate-950 px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{savingId === req.id ? 'Saving...' : 'Save Valuation'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between pt-1">
                      <div className="text-xs text-slate-300">
                        {req.valuationOffer ? (
                          <span>
                            Current Valued Offer: <strong className="text-amber-400 font-cinzel">{formatINR(req.valuationOffer)}</strong>
                            {' • '}
                            Status: <strong className="text-white">{req.status}</strong>
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">No formal valuation offer submitted yet.</span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleStartEdit(req)}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold transition-all cursor-pointer shadow-xs"
                      >
                        {req.valuationOffer ? 'Update Valuation & Status' : 'Provide Valuation Offer'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Media Inspection Full Page */}
      {selectedMedia && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 p-2 sm:p-6 animate-fadeIn">
          <div className="relative w-full h-full flex flex-col items-center justify-center p-2 space-y-3">
            <button
              type="button"
              onClick={() => setSelectedMedia(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-800/80 hover:bg-slate-700 text-white z-10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="max-h-[80vh] flex items-center justify-center overflow-hidden rounded-2xl">
              {selectedMedia.includes('video') ? (
                <video src={selectedMedia} controls autoPlay className="max-h-[80vh] w-auto rounded-2xl" />
              ) : (
                <img src={selectedMedia} alt="Vehicle Inspection" className="max-h-[80vh] w-auto object-contain rounded-2xl" />
              )}
            </div>
          </div>
        </div>
      )}
      {/* Razorpay Gateway Configuration Modal */}
      <RazorpayConfigModal
        isOpen={isRazorpayModalOpen}
        onClose={() => setIsRazorpayModalOpen(false)}
        onSettingsUpdated={(updatedSettings) => {
          if (updatedSettings.onlineListingFee !== undefined) {
            setOnlineListingFee(updatedSettings.onlineListingFee);
          }
          if (updatedSettings.onlineListingDurationDays !== undefined) {
            setOnlineListingDurationDays(updatedSettings.onlineListingDurationDays);
          }
          if (updatedSettings.enableOnlineSales !== undefined) {
            setEnableOnlineSales(updatedSettings.enableOnlineSales);
          }
        }}
      />
    </div>
  );
}
