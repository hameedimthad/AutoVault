import React, { useState, useEffect, useRef } from 'react';
import { 
  ChevronLeft, 
  Bookmark, 
  ShieldCheck, 
  Video, 
  Flame, 
  CheckCircle2, 
  PhoneCall,
  Building2,
  MapPin,
  Calendar,
  UserCheck,
  Sparkles,
  Phone,
  Navigation,
  MessageCircle,
  Play,
  Volume2,
  VolumeX,
  Camera,
  X,
  Maximize2,
  ChevronRight,
  Globe,
  Clock,
  Share2
} from 'lucide-react';
import { formatINR, maskName, getCarTitle } from '../utils/format';
import VideoTourSchedulerModal from './VideoTourSchedulerModal';

export default function CarDetailScreen({ 
  car, 
  showrooms = [],
  settings,
  currentUser,
  socket,
  onBack, 
  onStartLiveTour, 
  onShareCar,
  onOpenAuth,
  isSaved, 
  onToggleSave, 
  onRequestInquiry,
  onBookAppointment
}) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isPlayingVideo, setIsPlayingVideo] = useState(Boolean(car?.videoUrl));
  const [isMuted, setIsMuted] = useState(true);
  const [activeTab, setActiveTab] = useState('specs');
  const [isVideoSchedulerOpen, setIsVideoSchedulerOpen] = useState(false);
  const [isFullScreenMedia, setIsFullScreenMedia] = useState(false);
  const swipeStartRef = useRef(null);
  const justSwipedRef = useRef(false);

  const totalImages = car?.images?.length || 0;

  useEffect(() => {
    setActiveImageIndex(0);
    setIsPlayingVideo(Boolean(car?.videoUrl));
  }, [car?.id]);

  const goToNextImage = (e) => {
    if (e) e.stopPropagation();
    if (totalImages === 0) return;
    if (isPlayingVideo) {
      setIsPlayingVideo(false);
      setActiveImageIndex(0);
      return;
    }
    if (totalImages <= 1) return;
    setActiveImageIndex((prev) => (prev < totalImages - 1 ? prev + 1 : 0));
  };

  const goToPrevImage = (e) => {
    if (e) e.stopPropagation();
    if (totalImages === 0) return;
    if (isPlayingVideo) {
      setIsPlayingVideo(false);
      setActiveImageIndex(totalImages - 1);
      return;
    }
    if (totalImages <= 1) return;
    setActiveImageIndex((prev) => (prev > 0 ? prev - 1 : totalImages - 1));
  };

  const handleMediaTouchStart = (e) => {
    if (!e.touches || e.touches.length === 0) return;
    swipeStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, type: 'touch' };
  };

  const handleMediaTouchEnd = (e) => {
    if (!swipeStartRef.current || swipeStartRef.current.type !== 'touch') return;
    const touch = e.changedTouches?.[0];
    if (!touch) return;
    const dx = touch.clientX - swipeStartRef.current.x;
    const dy = touch.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;
    if (Math.abs(dx) >= 35 && Math.abs(dx) > Math.abs(dy) * 1.1) {
      justSwipedRef.current = true;
      setTimeout(() => { justSwipedRef.current = false; }, 120);
      if (dx < 0) goToNextImage();
      else goToPrevImage();
    }
  };

  const handleMediaPointerDown = (e) => {
    if (e.pointerType === 'touch') return;
    swipeStartRef.current = { x: e.clientX, y: e.clientY, type: 'pointer' };
  };

  const handleMediaPointerUp = (e) => {
    if (e.pointerType === 'touch' || !swipeStartRef.current || swipeStartRef.current.type !== 'pointer') return;
    const dx = e.clientX - swipeStartRef.current.x;
    const dy = e.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;
    if (Math.abs(dx) >= 35 && Math.abs(dx) > Math.abs(dy) * 1.1) {
      justSwipedRef.current = true;
      setTimeout(() => { justSwipedRef.current = false; }, 120);
      if (dx < 0) goToNextImage();
      else goToPrevImage();
    }
  };

  const showInspectionReport = settings?.enableInspectionReport !== false;
  const showEmiCalculator = settings?.enableEmiCalculator !== false;
  const showTabBar = showInspectionReport || showEmiCalculator;

  useEffect(() => {
    if (activeTab === 'inspection' && !showInspectionReport) {
      setActiveTab('specs');
    } else if (activeTab === 'finance' && !showEmiCalculator) {
      setActiveTab('specs');
    }
  }, [activeTab, showInspectionReport, showEmiCalculator]);

  const handleOpenVideoScheduler = () => {
    if (settings?.enableCustomerLogin !== false && (!currentUser || !currentUser.emailVerified)) {
      if (onOpenAuth) onOpenAuth();
      return;
    }
    setIsVideoSchedulerOpen(true);
  };

  const handleOpenTestDrive = () => {
    if (settings?.enableCustomerLogin !== false && (!currentUser || !currentUser.emailVerified)) {
      if (onOpenAuth) onOpenAuth();
      return;
    }
    onRequestInquiry(car);
  };

  // Auto-play video on load if available
  useEffect(() => {
    if (car?.videoUrl) {
      setIsPlayingVideo(true);
      setIsMuted(true);
    } else {
      setIsPlayingVideo(false);
    }
  }, [car?.id, car?.videoUrl]);
  
  // Check if this vehicle is an online direct owner listing
  const isOnlineListing = Boolean(
    car?.source === 'Online Sale' || 
    car?.listingType === 'online' || 
    car?.saleMethod === 'online'
  );

  // Resolve assigned showroom for showroom fleet cars
  const carShowroom = showrooms.find(
    s => (car?.showroomId && s.id === car.showroomId) || (car?.location && s.name === car.location)
  ) || (showrooms.length === 1 ? showrooms[0] : null);

  // Direct Customer/Owner contact details for online listings; Showroom phone/WhatsApp (with global concierge fallback) for showroom fleet
  const customerPhone = car?.ownerInfo?.phone || car?.sellerPhone || car?.phone;
  const customerWhatsApp = car?.ownerInfo?.phone || car?.sellerPhone || car?.phone;
  const customerName = car?.ownerInfo?.name || car?.sellerName || 'Verified Owner';

  // Dynamic Contact info: use customer's phone for online listings, or selected Showroom / Admin concierge for showroom fleet
  const rawPhone = isOnlineListing && customerPhone 
    ? customerPhone 
    : (carShowroom?.phone || settings?.conciergePhone || '+91 98201 44820');
    
  const rawWhatsApp = isOnlineListing && customerWhatsApp 
    ? customerWhatsApp 
    : (carShowroom?.whatsapp || carShowroom?.phone || settings?.conciergeWhatsApp || settings?.conciergePhone || '+91 98201 44820');

  const cleanPhoneLink = rawPhone.replace(/[^\d+]/g, '');
  const cleanWhatsAppDigits = rawWhatsApp.replace(/\D/g, '');
  
  // Finance Calculator State (in INR ₹)
  const [downPaymentPercent, setDownPaymentPercent] = useState(20);
  const [tenureYears, setTenureYears] = useState(5);
  const [annualRate, setAnnualRate] = useState(8.5); // Interactive annual interest rate (%)

  const loanAmount = car.price * (1 - downPaymentPercent / 100);
  const monthlyRate = (annualRate / 100) / 12;
  const numPayments = tenureYears * 12;
  const monthlyPayment = Math.round(
    monthlyRate > 0
      ? (loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, numPayments))) /
        (Math.pow(1 + monthlyRate, numPayments) - 1)
      : loanAmount / numPayments
  );

  const rawPillsToDisplay = car.highlightPills && car.highlightPills.length > 0
    ? car.highlightPills
    : [
        { label: 'POWER', value: `${car.horsepower || 500} HP` },
        { label: '0-100', value: car.acceleration || '3.2s' },
        { label: 'SCORE', value: `${car.inspectionScore || 98}/100` }
      ];
  const pillsToDisplay = showInspectionReport
    ? rawPillsToDisplay
    : rawPillsToDisplay.filter(p => !/score/i.test(p.label || ''));

  return (
    <div className="pb-28 bg-white min-h-screen">
      {/* Top Navigation Bar */}
      <div className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-100 shadow-2xs">
        <div className="max-w-5xl mx-auto px-2.5 sm:px-5 py-3 sm:py-3.5 flex items-center justify-between">
          <button
            onClick={onBack}
            className="p-1 -ml-1 text-slate-800 hover:text-slate-900 cursor-pointer transition-colors"
            title="Back"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <span className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wider font-cinzel truncate max-w-[65%]">
            {car.title?.trim() ? car.title.trim() : `${car.make} ${car.model}`}
          </span>

          <div className="flex items-center space-x-1.5">
            {onShareCar && (
              <button
                type="button"
                onClick={() => onShareCar(car)}
                className="p-1.5 rounded-full text-slate-700 hover:text-amber-600 hover:bg-amber-50 cursor-pointer transition-colors"
                title="Share Listing"
                aria-label="Share Listing"
              >
                <Share2 className="w-5 h-5" />
              </button>
            )}
            <button
              onClick={() => onToggleSave(car.id)}
              className="p-1 -mr-1 text-slate-700 hover:text-amber-600 cursor-pointer transition-colors"
              title="Save"
            >
              <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-amber-600 text-amber-600' : 'text-slate-600'}`} />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto">
      {/* Media Carousel / Video Walkaround Viewer */}
      <div className="relative aspect-[16/10] sm:aspect-[16/9] md:max-h-[520px] md:mx-5 md:mt-4 md:rounded-3xl bg-slate-950 overflow-hidden">
        {isPlayingVideo && car.videoUrl ? (
          <div
            className="w-full h-full relative group select-none touch-pan-y"
            onTouchStart={handleMediaTouchStart}
            onTouchEnd={handleMediaTouchEnd}
            onPointerDown={handleMediaPointerDown}
            onPointerUp={handleMediaPointerUp}
          >
            <video
              key={car.videoUrl}
              src={car.videoUrl}
              autoPlay
              muted={isMuted}
              playsInline
              loop
              onClick={() => {
                if (justSwipedRef.current) return;
                setIsFullScreenMedia(true);
              }}
              className="w-full h-full object-cover cursor-pointer"
            />

            {/* Top Right Controls: Fullscreen & Switch to Photos (Icons only) */}
            <div className="absolute top-3 right-3 flex items-center space-x-1.5 z-20">
              <button
                type="button"
                onClick={() => setIsFullScreenMedia(true)}
                className="p-2 rounded-full bg-black/60 hover:bg-black/90 backdrop-blur-md text-white border border-white/20 cursor-pointer shadow-md transition-all active:scale-95"
                title="Full Screen View"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsPlayingVideo(false)}
                className="p-2 rounded-full bg-black/60 hover:bg-black/90 backdrop-blur-md text-white border border-white/20 cursor-pointer shadow-md transition-all active:scale-95"
                title="Switch to Photos"
              >
                <Camera className="w-3.5 h-3.5 text-white" />
              </button>
            </div>

            {/* Bottom Right: Mute Symbol ONLY (No text, moved to bottom right!) */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsMuted(!isMuted);
              }}
              className="absolute bottom-3 right-3 z-20 p-2.5 rounded-full bg-black/70 hover:bg-black/90 backdrop-blur-md text-white border border-white/20 cursor-pointer shadow-lg transition-all active:scale-95"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-amber-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-emerald-400" />
              )}
            </button>
          </div>
        ) : (
          <div
            className="w-full h-full relative cursor-pointer select-none touch-pan-y"
            onTouchStart={handleMediaTouchStart}
            onTouchEnd={handleMediaTouchEnd}
            onPointerDown={handleMediaPointerDown}
            onPointerUp={handleMediaPointerUp}
            onClick={() => {
              if (justSwipedRef.current) return;
              setIsFullScreenMedia(true);
            }}
          >
            <img
              src={car.images[activeImageIndex]}
              alt={car.model}
              draggable={false}
              className="w-full h-full object-cover select-none"
            />

            {/* Previous / Next Image Arrows */}
            {totalImages > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={goToPrevImage}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/50 hover:bg-black/80 backdrop-blur-md text-white border border-white/20 cursor-pointer shadow-md transition-all active:scale-95"
                  title="Previous Photo"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={goToNextImage}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/50 hover:bg-black/80 backdrop-blur-md text-white border border-white/20 cursor-pointer shadow-md transition-all active:scale-95"
                  title="Next Photo"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </>
            )}

            {/* Top Right: Full Screen Icon */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsFullScreenMedia(true);
              }}
              className="absolute top-3 right-3 z-20 p-2 rounded-full bg-black/60 hover:bg-black/90 backdrop-blur-md text-white border border-white/20 cursor-pointer shadow-md transition-all active:scale-95"
              title="Full Screen View"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>

            {/* Video Play Symbol (Icon only, no bulky text) */}
            {car.videoUrl && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsPlayingVideo(true);
                }}
                className="absolute bottom-3 left-3 z-20 bg-red-600 hover:bg-red-700 text-white p-2.5 rounded-full shadow-lg shadow-red-600/30 cursor-pointer transition-all active:scale-95 flex items-center justify-center"
                title="Play Video"
              >
                <Play className="w-4 h-4 fill-white text-white ml-0.5" />
              </button>
            )}

            {/* Image Counter */}
            <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-xs px-2.5 py-1 rounded-lg text-[10px] font-mono text-white font-medium">
              {activeImageIndex + 1} / {car.images.length}
            </div>
          </div>
        )}
      </div>

      {/* Media Thumbnails Slider (Always available: Video + All Photos) */}
      <div className="flex space-x-2 px-2.5 sm:px-5 py-3 overflow-x-auto no-scrollbar bg-white border-b border-slate-100">
        {car.videoUrl && (
          <button
            type="button"
            onClick={() => setIsPlayingVideo(true)}
            className={`w-14 h-10 rounded-lg overflow-hidden border-2 flex-shrink-0 transition-all cursor-pointer relative bg-slate-900 ${
              isPlayingVideo ? 'border-red-600 scale-105 shadow-xs ring-2 ring-red-500/30' : 'border-slate-200 opacity-70 hover:opacity-100'
            }`}
            title="Play Walkaround Video"
          >
            <img src={car.images[0]} alt="Video Thumbnail" className="w-full h-full object-cover opacity-60" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow-xs">
                <Play className="w-2.5 h-2.5 fill-white text-white ml-0.5" />
              </div>
            </div>
          </button>
        )}
        {car.images.map((img, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              setIsPlayingVideo(false);
              setActiveImageIndex(idx);
            }}
            className={`w-14 h-10 rounded-lg overflow-hidden border-2 flex-shrink-0 transition-all cursor-pointer ${
              !isPlayingVideo && activeImageIndex === idx ? 'border-amber-500 scale-105 shadow-xs' : 'border-slate-200 opacity-60 hover:opacity-100'
            }`}
          >
            <img src={img} alt="" className="w-full h-full object-cover" />
          </button>
        ))}
      </div>

      {/* Main Car Header & Title */}
      <div className="px-2.5 sm:px-5 pt-4 sm:pt-5 space-y-3 bg-white pb-5">
        <div className="flex items-center justify-between">
          {!car.title?.trim() ? (
            <span className="text-xs font-bold text-amber-700 uppercase tracking-widest">
              {car.year} • {car.make}
            </span>
          ) : (
            <span />
          )}
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
            {car.status}
          </span>
        </div>

        <h1 className="text-2xl font-bold text-slate-900 font-cinzel leading-tight">
          {car.title?.trim() ? car.title.trim() : car.model}
        </h1>
        <p className="text-xs text-slate-500 font-medium">{car.variant}</p>

        {/* Price & Location in INR */}
        <div className="pt-2 flex items-baseline justify-between">
          <div>
            <p className="text-[11px] text-slate-400 font-medium">Showroom Valuation</p>
            <p className="text-2xl font-black text-amber-600">
              {formatINR(car.price)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-slate-400 font-medium">Odometer</p>
            <p className="text-sm font-bold text-slate-900 font-mono">
              {car.mileage?.toLocaleString()} {car.mileageUnit || 'km'}
            </p>
          </div>
        </div>

        {/* DYNAMIC TELEMETRY PILLS (Not fixed, configured per car!) */}
        <div className={`grid ${pillsToDisplay.length === 2 ? 'grid-cols-2' : 'grid-cols-3'} gap-2 pt-2`}>
          {pillsToDisplay.map((pill, idx) => (
            <div key={idx} className="p-2.5 rounded-xl bg-slate-50 text-center">
              <p className="text-[9px] font-bold text-slate-400 uppercase">{pill.label}</p>
              <p className="text-xs font-black text-slate-900 mt-0.5">{pill.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 4 REGISTRATION & OWNERSHIP FIELDS (Dedicated luxury section) */}
      <div className="px-5 pt-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5 shadow-2xs">
          <div className="flex items-center space-x-2">
            <UserCheck className="w-4 h-4 text-amber-600" />
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-cinzel">
              Registration & Ownership Telemetry
            </h4>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs pt-1">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-[10px] text-slate-400 block font-bold uppercase">No of Owners</span>
              <span className="font-extrabold text-slate-900">{car.numberOfOwners || (car.previousOwners ? `${car.previousOwners} Owner(s)` : '1st Owner')}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-[10px] text-slate-400 block font-bold uppercase">Manufactured Mo / Yr</span>
              <span className="font-extrabold text-slate-900">{car.manufacturedMonthYear || 'March 2023'}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-[10px] text-slate-400 block font-bold uppercase">Registration State</span>
              <span className="font-extrabold text-slate-900">{car.registrationState || 'Maharashtra (MH-01)'}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-[10px] text-slate-400 block font-bold uppercase">Registration Mo / Yr</span>
              <span className="font-extrabold text-slate-900">{car.registrationMonthYear || 'May 2023'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* DIRECT ONLINE LISTING BANNER (If online listed car) */}
      {isOnlineListing && (
        <div className="px-5 pt-4">
          <div className="p-4 rounded-3xl bg-gradient-to-br from-amber-500/10 via-white to-amber-500/5 border border-amber-200 space-y-2 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 flex items-center space-x-1.5">
                <Globe className="w-4 h-4 text-amber-600" />
                <span>Direct Verified Owner Listing</span>
              </span>
              <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full">
                30-Day Verified
              </span>
            </div>

            <div className="text-xs space-y-1 text-slate-700">
              <p className="flex items-center space-x-1.5 font-bold text-slate-900">
                <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Location: {car.location || `${car.city || 'City'}, ${car.state || 'India'}`}</span>
              </p>
              {car.locationAddress && (
                <p className="text-[11px] text-slate-500 pl-5">
                  {car.locationAddress}
                </p>
              )}
              {car.listedAt && (
                <p className="text-[11px] text-slate-500 flex items-center space-x-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Listed on: {new Date(car.listedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                </p>
              )}
              <div className="pt-1.5 mt-1 border-t border-amber-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-600">
                  Seller: <strong>{maskName(customerName)}</strong>
                </span>
                <span className="text-[11px] font-mono text-amber-900 font-bold">
                  {customerPhone}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Acoustic Exhaust Sound Bar */}
      {car.exhaustAudioNote && (
        <div className="px-5 pt-4">
          <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 flex items-center space-x-3 shadow-2xs">
            <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
              <Flame className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Acoustic Sound Profile</p>
              <p className="text-xs text-slate-700 mt-0.5 font-medium">{car.exhaustAudioNote}</p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs (Specs, 150-Point Inspection, Finance — hidden when both 150-Pt & EMI are disabled) */}
      {showTabBar && (
        <div className="px-5 pt-5">
          <div className={`grid ${showInspectionReport && showEmiCalculator ? 'grid-cols-3' : 'grid-cols-2'} bg-white p-1 rounded-2xl border border-slate-200 shadow-2xs`}>
            <button
              onClick={() => setActiveTab('specs')}
              className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === 'specs' ? 'bg-amber-500 text-white shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Specs & Tech
            </button>
            {showInspectionReport && (
              <button
                onClick={() => setActiveTab('inspection')}
                className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  activeTab === 'inspection' ? 'bg-amber-500 text-white shadow-xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                150-Pt Report
              </button>
            )}
            {showEmiCalculator && (
              <button
                onClick={() => setActiveTab('finance')}
                className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  activeTab === 'finance' ? 'bg-amber-500 text-white shadow-xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                EMI Calculator
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: SPECS & FEATURES (Rendered directly when both 150-Pt & EMI are disabled) */}
      {(activeTab === 'specs' || !showTabBar) && (
        <div className="px-5 pt-5 space-y-6">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-1 shadow-2xs">
              <p className="text-[10px] text-slate-400 uppercase font-bold">Engine</p>
              <p className="text-xs font-bold text-slate-900">{car.engine}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-1 shadow-2xs">
              <p className="text-[10px] text-slate-400 uppercase font-bold">Horsepower</p>
              <p className="text-xs font-bold text-amber-600">{car.horsepower} HP</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-1 shadow-2xs">
              <p className="text-[10px] text-slate-400 uppercase font-bold">0-100 km/h</p>
              <p className="text-xs font-bold text-slate-900">{car.acceleration}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-1 shadow-2xs">
              <p className="text-[10px] text-slate-400 uppercase font-bold">Top Speed</p>
              <p className="text-xs font-bold text-slate-900">{car.topSpeed}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-1 shadow-2xs">
              <p className="text-[10px] text-slate-400 uppercase font-bold">Transmission</p>
              <p className="text-xs font-bold text-slate-900">{car.transmission}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-1 shadow-2xs">
              <p className="text-[10px] text-slate-400 uppercase font-bold">Drivetrain</p>
              <p className="text-xs font-bold text-slate-900">{car.drivetrain}</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5 shadow-2xs">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-cinzel">
              Finishes & Tailoring
            </h4>
            <div className="text-xs space-y-1.5 text-slate-700 font-medium">
              <div><span className="text-slate-400">Exterior:</span> {car.exteriorColor}</div>
              <div><span className="text-slate-400">Interior:</span> {car.interiorColor}</div>
              <div><span className="text-slate-400">VIN:</span> <span className="font-mono">{car.vin}</span></div>
            </div>
          </div>

          {car.features && car.features.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-cinzel">
                Factory Options & Packages
              </h4>
              <div className="space-y-2">
                {car.features.map((feat, idx) => (
                  <div key={idx} className="flex items-center space-x-2 text-xs text-slate-700 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-amber-600 flex-shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: 150-POINT INSPECTION */}
      {showInspectionReport && activeTab === 'inspection' && (
        <div className="px-5 pt-5 space-y-5">
          <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-6 h-6 text-emerald-600" />
                <span className="text-sm font-bold text-slate-900 font-cinzel">150-Point Certified Score</span>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black text-emerald-700">{car.inspectionScore}</span>
                <span className="text-xs text-slate-500 font-semibold">/100</span>
              </div>
            </div>
            <p className="text-xs text-slate-700 italic leading-relaxed font-medium">
              "{car.inspectionSummary || 'Clean vehicle history, verified single owner, all OEM maintenance certified.'}"
            </p>
            <div className="pt-2 text-[11px] text-amber-800 font-bold border-t border-emerald-200">
              🛡️ {car.warranty}
            </div>
          </div>

          {car.inspectionDetails && (
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Detailed Component Diagnosis
              </h4>
              <div className="divide-y divide-slate-100 rounded-2xl bg-white border border-slate-200 p-4 space-y-3 text-xs shadow-2xs">
                <div className="pt-2">
                  <p className="font-bold text-slate-900">Engine & Transmission</p>
                  <p className="text-[11px] text-slate-600 font-medium">{car.inspectionDetails.engineAndTransmission}</p>
                </div>
                <div className="pt-2">
                  <p className="font-bold text-slate-900">Brakes & Chassis Suspension</p>
                  <p className="text-[11px] text-slate-600 font-medium">{car.inspectionDetails.brakesAndSuspension}</p>
                </div>
                <div className="pt-2">
                  <p className="font-bold text-slate-900">Interior & Electronics</p>
                  <p className="text-[11px] text-slate-600 font-medium">{car.inspectionDetails.interiorElectronics}</p>
                </div>
                <div className="pt-2">
                  <p className="font-bold text-slate-900">Bodywork & Paint Integrity</p>
                  <p className="text-[11px] text-slate-600 font-medium">{car.inspectionDetails.bodyAndChassis}</p>
                </div>
                <div className="pt-2">
                  <p className="font-bold text-slate-900">Tires & Alignment</p>
                  <p className="text-[11px] text-slate-600 font-medium">{car.inspectionDetails.tires}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: FINANCIAL EMI CALCULATOR (in INR) */}
      {showEmiCalculator && activeTab === 'finance' && (
        <div className="px-5 pt-5 space-y-5">
          <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4 shadow-2xs">
            <div>
              <p className="text-xs text-slate-500 font-medium">Estimated Monthly Installment (EMI)</p>
              <h3 className="text-2xl font-black text-amber-600">
                {formatINR(monthlyPayment)} <span className="text-xs font-semibold text-slate-500">/mo</span>
              </h3>
              <p className="text-[10px] text-slate-400 mt-1">
                Calculated at {annualRate}% annual rate with leading Indian private banks.
              </p>
            </div>

            {/* Interest Rate Selector */}
            <div className="space-y-2 pt-1 border-t border-slate-100">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 font-medium">Rate of Interest</span>
                <div className="flex items-center space-x-1.5 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-200">
                  <input
                    type="number"
                    min="4"
                    max="20"
                    step="0.1"
                    value={annualRate}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (!isNaN(val)) setAnnualRate(Math.max(1, Math.min(25, val)));
                    }}
                    className="w-12 text-right font-black text-amber-700 bg-transparent focus:outline-none text-xs"
                  />
                  <span className="font-bold text-slate-600 text-[11px]">% p.a.</span>
                </div>
              </div>
              <input
                type="range"
                min="5"
                max="18"
                step="0.25"
                value={annualRate}
                onChange={(e) => setAnnualRate(parseFloat(e.target.value))}
                className="w-full accent-amber-500"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-medium px-0.5">
                <span>5.0% (Subsidized)</span>
                <span>8.5% (Prime)</span>
                <span>15.0% (Standard)</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-medium">Down Payment ({downPaymentPercent}%)</span>
                <span className="text-slate-900 font-bold">{formatINR(car.price * (downPaymentPercent / 100))}</span>
              </div>
              <input
                type="range"
                min="10"
                max="50"
                step="5"
                value={downPaymentPercent}
                onChange={(e) => setDownPaymentPercent(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>

            <div className="space-y-2">
              <span className="text-xs text-slate-500 font-bold">Loan Tenure</span>
              <div className="grid grid-cols-4 gap-2">
                {[3, 4, 5, 7].map((yr) => (
                  <button
                    key={yr}
                    onClick={() => setTenureYears(yr)}
                    className={`py-2 text-xs font-bold rounded-xl border cursor-pointer ${
                      tenureYears === yr
                        ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    {yr} Yrs
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STICKY BOTTOM ACTION BAR */}
      <div
        className="fixed bottom-0 left-0 right-0 z-40 w-full bg-white/95 backdrop-blur-xl border-t border-slate-200/90 px-3 sm:px-6 py-2.5 shadow-xl flex items-center space-x-2"
        style={{ paddingBottom: 'max(0.6rem, env(safe-area-inset-bottom, 0px))' }}
      >
        {isOnlineListing ? (
          /* Online Listed Car: Video and Booking buttons removed; Call & WhatsApp route to Customer Phone Number */
          <>
            <a
              href={`tel:${cleanPhoneLink}`}
              className="flex-1 h-11 px-3 rounded-2xl bg-slate-900 hover:bg-slate-800 active:bg-black text-amber-400 text-xs font-black uppercase tracking-tight flex items-center justify-center space-x-2 shadow-md cursor-pointer transition-all active:scale-95"
            >
              <Phone className="w-4 h-4 shrink-0" />
              <span className="truncate">Call Owner</span>
            </a>

            <a
              href={`https://wa.me/${cleanWhatsAppDigits}?text=${encodeURIComponent(`Hello ${customerName}, I am contacting you directly regarding your online listing for the ${getCarTitle(car)} on AutoVault (${car.price ? formatINR(car.price) : ''}). Is it still available?`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 h-11 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-black uppercase tracking-tight flex items-center justify-center space-x-2 shadow-md shadow-emerald-600/20 cursor-pointer transition-all active:scale-95"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">WhatsApp Owner</span>
            </a>
          </>
        ) : (
          /* Official Showroom Fleet / Park n Sale Car */
          <>
            {/* 1. Video Button */}
            {car.enableVideoCalling === true && (
              <button
                type="button"
                onClick={handleOpenVideoScheduler}
                className="flex-1 h-10 px-2 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-tight flex items-center justify-center space-x-1.5 transition-all cursor-pointer bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-500 text-white shadow-md shadow-red-600/20 active:scale-95"
              >
                <Video className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Video</span>
              </button>
            )}

            {/* 2. Book Test Drive Button */}
            <button
              type="button"
              onClick={handleOpenTestDrive}
              className="flex-1 h-10 px-2 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-tight flex items-center justify-center space-x-1.5 transition-all cursor-pointer bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 text-white shadow-md shadow-amber-500/20 active:scale-95"
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Book Test Drive</span>
            </button>

            {/* 3. Call Icon Button */}
            <a
              href={`tel:${cleanPhoneLink}`}
              className="w-10 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 flex items-center justify-center shrink-0 shadow-xs active:scale-95 transition-all"
              title="Call Concierge"
            >
              <Phone className="w-5 h-5" />
            </a>

            {/* 4. WhatsApp Icon Button */}
            <a
              href={`https://wa.me/${cleanWhatsAppDigits}?text=${encodeURIComponent(`Hello ${carShowroom?.name || settings?.brandName || 'AutoVault'} Concierge, I would like to inquire about the ${getCarTitle(car)} (${car.price ? formatINR(car.price) : ''}).`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-xs shadow-emerald-600/20 active:scale-95 transition-all"
              title="WhatsApp Concierge"
            >
              <MessageCircle className="w-5 h-5" />
            </a>
          </>
        )}
      </div>

      {/* Fullscreen Media Viewer Modal (Click on Video or Image opens Full Page) */}
      {isFullScreenMedia && (
        <div className="fixed inset-0 z-50 bg-black text-white flex flex-col justify-between animate-fadeIn select-none">
          {/* Top Control Bar */}
          <div
            className="flex items-center justify-between px-4 py-3 z-10 bg-gradient-to-b from-black/90 to-transparent"
            style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top, 0px))' }}
          >
            <div className="flex items-center space-x-2 min-w-0">
              <button
                type="button"
                onClick={() => setIsFullScreenMedia(false)}
                className="p-1 text-white/80 hover:text-white cursor-pointer"
                title="Close"
              >
                <X className="w-6 h-6" />
              </button>
              <div className="min-w-0">
                <p className="text-xs font-bold font-cinzel text-white leading-tight truncate">
                  {getCarTitle(car)}
                </p>
                <p className="text-[10px] text-amber-400 font-medium">
                  {isPlayingVideo ? 'Walkaround Video Tour' : `Photo ${activeImageIndex + 1} of ${car.images.length}`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsFullScreenMedia(false)}
              className="text-xs text-white font-bold px-3 py-1 rounded-full bg-white/20 hover:bg-white/30 border border-white/30 cursor-pointer shrink-0"
            >
              Done
            </button>
          </div>

          {/* Main Display Area */}
          <div className="relative flex-1 flex items-center justify-center p-2 min-h-0">
            {isPlayingVideo && car.videoUrl ? (
              <video
                key={car.videoUrl}
                src={car.videoUrl}
                controls
                autoPlay
                playsInline
                className="w-full max-h-[80vh] object-contain rounded-xl shadow-2xl"
              />
            ) : (
              <div
                className="relative w-full h-full flex items-center justify-center select-none touch-pan-y"
                onTouchStart={handleMediaTouchStart}
                onTouchEnd={handleMediaTouchEnd}
                onPointerDown={handleMediaPointerDown}
                onPointerUp={handleMediaPointerUp}
              >
                <img
                  src={car.images[activeImageIndex]}
                  alt={car.model}
                  draggable={false}
                  className="max-h-[80vh] max-w-full object-contain mx-auto rounded-xl shadow-2xl select-none"
                />

                {car.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={goToPrevImage}
                      className="absolute left-2 p-2.5 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md border border-white/20 cursor-pointer shadow-lg active:scale-95"
                      title="Previous"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={goToNextImage}
                      className="absolute right-2 p-2.5 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md border border-white/20 cursor-pointer shadow-lg active:scale-95"
                      title="Next"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Bottom Thumbnails Strip */}
          <div
            className="px-4 py-3 bg-gradient-to-t from-black/90 to-transparent flex space-x-2 overflow-x-auto no-scrollbar justify-center shrink-0"
            style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))' }}
          >
            {car.videoUrl && (
              <button
                type="button"
                onClick={() => setIsPlayingVideo(true)}
                className={`w-14 h-10 rounded-lg overflow-hidden border-2 shrink-0 transition-all cursor-pointer relative ${
                  isPlayingVideo ? 'border-red-500 scale-105 shadow-md' : 'border-white/20 opacity-60'
                }`}
              >
                <img src={car.images[0]} alt="Video" className="w-full h-full object-cover opacity-60" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Play className="w-3 h-3 text-white fill-white" />
                </div>
              </button>
            )}
            {car.images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setIsPlayingVideo(false);
                  setActiveImageIndex(idx);
                }}
                className={`w-14 h-10 rounded-lg overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                  !isPlayingVideo && activeImageIndex === idx
                    ? 'border-amber-500 scale-105 shadow-md'
                    : 'border-white/20 opacity-50 hover:opacity-100'
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Video Tour Scheduler Modal */}
      <VideoTourSchedulerModal
        isOpen={isVideoSchedulerOpen}
        car={car}
        currentUser={currentUser}
        socket={socket}
        onClose={() => setIsVideoSchedulerOpen(false)}
        onBookAppointment={onBookAppointment}
      />
      </div>
    </div>
  );
}
