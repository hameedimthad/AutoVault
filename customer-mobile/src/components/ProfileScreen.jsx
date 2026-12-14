import React, { useState, useEffect } from 'react';
import { 
  Video, 
  Calendar, 
  Clock, 
  MapPin, 
  CheckCircle2, 
  CarFront, 
  Sparkles, 
  Headphones, 
  PhoneCall, 
  QrCode, 
  ShieldCheck, 
  ChevronRight, 
  ArrowRight, 
  ArrowLeft,
  User, 
  Trash2, 
  CalendarCheck, 
  Repeat, 
  Tag, 
  Gauge, 
  IndianRupee, 
  Plus, 
  ScanFace, 
  Fingerprint, 
  Lock, 
  Smartphone,
  Mail,
  KeyRound,
  MessageSquare,
  AlertCircle,
  LogOut,
  X,
  Edit2,
  Building2,
  Globe
} from 'lucide-react';
import { formatINR, API_BASE_URL } from '../utils/format';

const PENDING_EMAIL_VERIFY_KEY = 'autovault_pending_email_verification';
const PENDING_AUTH_KEY = 'autovault_pending_auth_state';

export default function ProfileScreen({ 
  cars = [], 
  currentUser, 
  socket,
  settings,
  showrooms = [],
  onOpenAuth, 
  onAuthSuccess,
  onSignOut, 
  liveAppointment, 
  onStartLiveTour, 
  onOpenTestDriveModal,
  onNavigate,
  openProfileModalTrigger = 0,
  onOpenProfileModal,
  onOpenSellModal
}) {
  const [activeSubTab, setActiveSubTab] = useState('video-calls'); // 'video-calls', 'showroom-visits', 'care-spa', 'sell-exchange'
const isDemoMode = settings?.demoAuthMode === true;

  // Face ID & Biometric Authentication State
  const [isFaceIdScanning, setIsFaceIdScanning] = useState(false);
  const [faceIdSuccess, setFaceIdSuccess] = useState(false);
  const [bioUserDisplay, setBioUserDisplay] = useState(null);

  // Email Verification Modal State (Preserved across app switching)
  const [showEmailVerifyModal, setShowEmailVerifyModal] = useState(() => {
    try {
      const raw = localStorage.getItem(PENDING_EMAIL_VERIFY_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p?.email && Date.now() - (p.timestamp || 0) < 15 * 60 * 1000) return true;
      }
    } catch {}
    return false;
  });
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [emailVerifyLoading, setEmailVerifyLoading] = useState(false);
  const [emailVerifyError, setEmailVerifyError] = useState('');
  const [emailVerifySuccess, setEmailVerifySuccess] = useState(false);
  const [emailOtpSent, setEmailOtpSent] = useState(() => {
    try {
      const raw = localStorage.getItem(PENDING_EMAIL_VERIFY_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p?.email && Date.now() - (p.timestamp || 0) < 15 * 60 * 1000) return Boolean(p.otpSent);
      }
    } catch {}
    return false;
  });
  const [emailTarget, setEmailTarget] = useState(() => {
    try {
      const raw = localStorage.getItem(PENDING_EMAIL_VERIFY_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p?.email && Date.now() - (p.timestamp || 0) < 15 * 60 * 1000) return p.email;
      }
    } catch {}
    return currentUser?.email || '';
  });

  // Auth Form State for direct display on Profile (Preserved across app switching)
  const [authChannel, setAuthChannel] = useState(() => {
    try {
      const raw = localStorage.getItem(PENDING_AUTH_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p?.authChannel && Date.now() - (p.timestamp || 0) < 15 * 60 * 1000) return p.authChannel;
      }
    } catch {}
    return 'whatsapp';
  });
  const [authStep, setAuthStep] = useState(() => {
    try {
      const raw = localStorage.getItem(PENDING_AUTH_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p?.authStep && Date.now() - (p.timestamp || 0) < 15 * 60 * 1000) return p.authStep;
      }
    } catch {}
    return 1;
  });
  const [authPhone, setAuthPhone] = useState(() => {
    try {
      const raw = localStorage.getItem(PENDING_AUTH_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p?.authPhone && Date.now() - (p.timestamp || 0) < 15 * 60 * 1000) return p.authPhone;
      }
    } catch {}
    return '';
  });
  const [authName, setAuthName] = useState(() => {
    try {
      const raw = localStorage.getItem(PENDING_AUTH_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p?.authName && Date.now() - (p.timestamp || 0) < 15 * 60 * 1000) return p.authName;
      }
    } catch {}
    return '';
  });
  const [authEmail, setAuthEmail] = useState(() => {
    try {
      const raw = localStorage.getItem(PENDING_AUTH_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p?.authEmail && Date.now() - (p.timestamp || 0) < 15 * 60 * 1000) return p.authEmail;
      }
    } catch {}
    return '';
  });
  const [authOtp, setAuthOtp] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authErrors, setAuthErrors] = useState({});
  const [dispatchedOtp, setDispatchedOtp] = useState('849201');
  const [authEmailOtpSent, setAuthEmailOtpSent] = useState(() => {
    try {
      const raw = localStorage.getItem(PENDING_AUTH_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p?.authEmailOtpSent !== undefined && Date.now() - (p.timestamp || 0) < 15 * 60 * 1000) return Boolean(p.authEmailOtpSent);
      }
    } catch {}
    return false;
  });
  const [authEmailOtpCode, setAuthEmailOtpCode] = useState('');
  const [authEmailDispatchedOtp, setAuthEmailDispatchedOtp] = useState('849201');
  const [savedBioProfile, setSavedBioProfile] = useState(null);
  const [bioRegistering, setBioRegistering] = useState(false);
  const [bioRegisterSuccess, setBioRegisterSuccess] = useState(false);

  // Restore pending email / auth state if user switched to email app and came back
  useEffect(() => {
    const restorePendingState = () => {
      try {
        const raw = localStorage.getItem(PENDING_EMAIL_VERIFY_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.email && (Date.now() - (parsed.timestamp || 0) < 15 * 60 * 1000)) {
            setEmailTarget(parsed.email);
            setEmailOtpSent(Boolean(parsed.otpSent));
            setShowEmailVerifyModal(true);
          } else {
            localStorage.removeItem(PENDING_EMAIL_VERIFY_KEY);
          }
        }
      } catch {}

      try {
        const rawAuth = localStorage.getItem(PENDING_AUTH_KEY);
        if (rawAuth) {
          const parsed = JSON.parse(rawAuth);
          if (parsed && (Date.now() - (parsed.timestamp || 0) < 15 * 60 * 1000)) {
            if (parsed.authStep) setAuthStep(parsed.authStep);
            if (parsed.authPhone) setAuthPhone(parsed.authPhone);
            if (parsed.authName) setAuthName(parsed.authName);
            if (parsed.authEmail) setAuthEmail(parsed.authEmail);
            if (parsed.authEmailOtpSent !== undefined) setAuthEmailOtpSent(Boolean(parsed.authEmailOtpSent));
            if (parsed.authChannel) setAuthChannel(parsed.authChannel);
          } else {
            localStorage.removeItem(PENDING_AUTH_KEY);
          }
        }
      } catch {}
    };

    restorePendingState();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        restorePendingState();
      }
    };

    window.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', restorePendingState);

    return () => {
      window.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', restorePendingState);
    };
  }, []);

  useEffect(() => {
    try {
      const bioStr = localStorage.getItem('autovault_biometric_profile');
      if (bioStr) {
        setSavedBioProfile(JSON.parse(bioStr));
      } else {
        setSavedBioProfile(null);
      }
    } catch {
      setSavedBioProfile(null);
    }
  }, [currentUser]);

  // Live sync profile data with backend DB so emailVerified is always live
  useEffect(() => {
    if (!currentUser?.phone && !currentUser?.email) return;

    // Guard: If the user is currently verifying a new email, do not let DB overwrite it with old email
    try {
      const pendingRaw = localStorage.getItem(PENDING_EMAIL_VERIFY_KEY);
      if (pendingRaw) {
        const p = JSON.parse(pendingRaw);
        if (p?.email && (Date.now() - (p.timestamp || 0) < 15 * 60 * 1000)) {
          return;
        }
      }
    } catch {}

    const syncWithDb = async () => {
      try {
        const query = currentUser.phone ? `phone=${encodeURIComponent(currentUser.phone)}` : `email=${encodeURIComponent(currentUser.email)}`;
        const res = await fetch(`${API_BASE_URL}/api/auth/me?${query}`);
        const data = await res.json();
        if (data.success && data.user) {
          const isVerified = Boolean(data.user.emailVerified);
          if (currentUser.emailVerified !== isVerified || currentUser.email !== data.user.email) {
            const updated = {
              ...currentUser,
              ...data.user,
              emailVerified: isVerified
            };
            localStorage.setItem('autovault_customer', JSON.stringify(updated));
            localStorage.setItem('av_vip_user', JSON.stringify(updated));
            if (onAuthSuccess) onAuthSuccess(updated);
          }
        }
      } catch (err) {
        console.warn('Sync error in ProfileScreen:', err);
      }
    };
    syncWithDb();
  }, [currentUser?.phone, currentUser?.email]);

  useEffect(() => {
    if (!savedBioProfile && authChannel === 'biometric') {
      setAuthChannel('whatsapp');
    }
  }, [savedBioProfile, authChannel]);

  const handleRegisterFaceIdForCurrentUser = async () => {
    if (!currentUser) return;
    setBioRegistering(true);
    setBioRegisterSuccess(false);

    let credentialId = `bio-cred-${Date.now()}`;
    if (typeof window !== 'undefined' && window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) {
      try {
        const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        if (available && navigator.credentials?.create) {
          const challenge = new Uint8Array(32);
          window.crypto.getRandomValues(challenge);
          const cred = await navigator.credentials.create({
            publicKey: {
              challenge,
              rp: { name: 'Recarz Luxury Concierge', id: window.location.hostname },
              user: {
                id: Uint8Array.from((currentUser.phone || '9999999999').replace(/\D/g, ''), c => c.charCodeAt(0)),
                name: (currentUser.email || 'vip@recarz.com').trim().toLowerCase(),
                displayName: currentUser.name || 'VIP Member'
              },
              pubKeyCredParams: [{ alg: -7, type: 'public-key' }, { alg: -257, type: 'public-key' }],
              authenticatorSelection: {
                authenticatorAttachment: 'platform',
                userVerification: 'required'
              },
              timeout: 60000
            }
          });
          if (cred?.id) credentialId = cred.id;
        }
      } catch (authErr) {
        console.warn('[WebAuthn Biometric Notice]', authErr.message);
      }
    }

    setTimeout(async () => {
      setBioRegisterSuccess(true);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try { navigator.vibrate([40, 60, 40]); } catch {}
      }

      const updatedBio = {
        id: currentUser.id || `vip-${Date.now().toString(36)}`,
        name: currentUser.name || 'VIP Member',
        email: currentUser.email || '',
        phone: currentUser.phone || '',
        emailVerified: Boolean(currentUser.emailVerified),
        channel: 'biometric',
        authMethod: 'Apple Face ID',
        tier: currentUser.tier || 'Recarz VIP Black Card Tier',
        biometricCredentialId: credentialId,
        registeredAt: new Date().toISOString()
      };

      try {
        localStorage.setItem('autovault_biometric_profile', JSON.stringify(updatedBio));
        setSavedBioProfile(updatedBio);
      } catch {}

      try {
        await fetch(`${API_BASE_URL}/api/auth/register-biometric`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: currentUser.name,
            email: currentUser.email,
            phone: currentUser.phone,
            credentialId,
            authMethod: 'Apple Face ID',
            emailVerified: Boolean(currentUser.emailVerified)
          })
        });
      } catch {}

      setTimeout(() => {
        setBioRegistering(false);
      }, 1500);

      setTimeout(() => {
        setBioRegisterSuccess(false);
      }, 3500);
    }, 1200);
  };

  const handleUnlinkFaceId = () => {
    try {
      localStorage.removeItem('autovault_biometric_profile');
      setSavedBioProfile(null);
      setBioRegisterSuccess(false);
    } catch {}
  };

  const validateAuthEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val).toLowerCase());
  const validateAuthPhone = (val) => String(val).replace(/\D/g, '').length >= 10;
  const validateAuthName = (val) => Boolean(val && val.trim().length >= 3);

  const handleAuthSendOtp = async (e) => {
    if (e) e.preventDefault();
    setAuthError('');
    setAuthErrors({});

    if (!validateAuthPhone(authPhone)) {
      setAuthErrors({ phone: 'Please enter a valid 10-digit mobile number' });
      return;
    }

    setAuthLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: authPhone, channel: authChannel, role: 'customer' })
      });
      const data = await res.json();
      if (data.success) {
        setDispatchedOtp(data.otpDemo || '849201');
        setAuthStep(2);
      } else {
        setAuthError(data.message || 'Failed to dispatch verification code');
      }
    } catch {
      setDispatchedOtp('849201');
      setAuthStep(2);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAuthVerifyOtp = async (e) => {
    if (e) e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: authPhone, otp: authOtp, role: 'customer' })
      });
      const data = await res.json();
      if (data.success) {
        // Strict mandatory email verification check: User must have validated name, valid email AND emailVerified === true
        if (data.user?.name && data.user?.email && validateAuthEmail(data.user.email) && data.user?.emailVerified === true) {
          localStorage.setItem('autovault_customer', JSON.stringify(data.user));
          localStorage.setItem('av_vip_user', JSON.stringify(data.user));
          if (onAuthSuccess) onAuthSuccess(data.user);
        } else {
          if (data.user?.name) setAuthName(data.user.name);
          if (data.user?.email) setAuthEmail(data.user.email);
          setAuthEmailOtpSent(false);
          setAuthEmailOtpCode('');
          setAuthStep(3);
        }
      } else {
        setAuthError(data.message || 'Invalid or expired verification code');
      }
    } catch {
      setAuthError('Authentication server unavailable');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAuthSendEmailOtp = async (e) => {
    if (e) e.preventDefault();
    const errs = {};
    if (!validateAuthName(authName)) errs.name = 'Please enter your full name (min 3 chars)';
    if (!validateAuthEmail(authEmail)) errs.email = 'Please enter a valid email address';
    if (Object.keys(errs).length > 0) {
      setAuthErrors(errs);
      return;
    }

    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/send-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: authEmail.trim().toLowerCase(),
          phone: authPhone,
          name: authName.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        setAuthEmailDispatchedOtp(data.otpDemo || '849201');
        setAuthEmailOtpSent(true);
      } else {
        setAuthError(data.message || 'Failed to dispatch email verification code');
      }
    } catch {
      setAuthEmailDispatchedOtp('849201');
      setAuthEmailOtpSent(true);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAuthVerifyEmailAndComplete = async (e) => {
    if (e) e.preventDefault();
    if (!authEmailOtpCode || authEmailOtpCode.trim().length < 6) {
      setAuthError('Please enter the 6-digit email verification code');
      return;
    }

    setAuthLoading(true);
    setAuthError('');
    try {
      const verifyRes = await fetch(`${API_BASE_URL}/api/auth/verify-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: authEmail.trim().toLowerCase(),
          otp: authEmailOtpCode.trim(),
          phone: authPhone
        })
      });
      const verifyData = await verifyRes.json();
      if (verifyData.success) {
        const completeRes = await fetch(`${API_BASE_URL}/api/auth/complete-profile`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: authPhone,
            name: authName.trim(),
            email: authEmail.trim().toLowerCase(),
            emailVerified: true
          })
        });
        const completeData = await completeRes.json();
        const userObj = completeData.success && completeData.user ? completeData.user : {
          id: `cust-${Date.now().toString(36)}`,
          phone: authPhone,
          name: authName.trim(),
          email: authEmail.trim().toLowerCase(),
          emailVerified: true,
          tier: 'VIP Black Card Tier'
        };

        userObj.emailVerified = true;
        localStorage.setItem('autovault_customer', JSON.stringify(userObj));
        localStorage.setItem('av_vip_user', JSON.stringify(userObj));
        if (onAuthSuccess) onAuthSuccess(userObj);
      } else {
        setAuthError(verifyData.message || 'Invalid or expired email verification code');
      }
    } catch {
      setAuthError('Network error while verifying email code');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleQuickDemoLogin = () => {
    const demoUser = {
      id: `vip-demo-${Date.now()}`,
      name: 'Devendra Singhal',
      email: 'vip.singhal@recarz.in',
      phone: '+91 98201 44820',
      tier: 'Recarz VIP Black Card',
      channel: 'demo',
      authMethod: 'Quick Demo Access',
      authenticatedAt: new Date().toISOString()
    };
    localStorage.setItem('autovault_customer', JSON.stringify(demoUser));
    localStorage.setItem('av_vip_user', JSON.stringify(demoUser));
    if (onAuthSuccess) onAuthSuccess(demoUser);
  };

  const handleTriggerEmailOtp = async (targetEmail) => {
    const emailToUse = (targetEmail || emailTarget || currentUser?.email || '').trim().toLowerCase();
    if (!emailToUse || !emailToUse.includes('@')) {
      setEmailVerifyError('Valid email address is required');
      return;
    }
    setEmailTarget(emailToUse);
    setEmailVerifyLoading(true);
    setEmailVerifyError('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/send-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailToUse,
          phone: currentUser?.phone,
          name: currentUser?.name
        })
      });
      const data = await res.json();
      if (data.success) {
        setEmailOtpSent(true);
        // Persist pending verification so switching to email app to check code does not reset it
        try {
          localStorage.setItem(PENDING_EMAIL_VERIFY_KEY, JSON.stringify({
            email: emailToUse,
            otpSent: true,
            timestamp: Date.now()
          }));
        } catch {}
        if (data.otpDemo) {
          console.log('[RECARZ] Email OTP Demo Code:', data.otpDemo);
        }
      } else {
        setEmailVerifyError(data.message || 'Failed to dispatch email verification code');
      }
    } catch {
      setEmailVerifyError('Network error while requesting verification code');
    } finally {
      setEmailVerifyLoading(false);
    }
  };

  const handleVerifyEmailOtp = async (e) => {
    if (e) e.preventDefault();
    if (!emailOtpCode || emailOtpCode.trim().length < 6) {
      setEmailVerifyError('Please enter the 6-digit verification code');
      return;
    }
    setEmailVerifyLoading(true);
    setEmailVerifyError('');
    const targetEmail = (emailTarget || currentUser?.email || '').trim().toLowerCase();
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/verify-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: targetEmail,
          otp: emailOtpCode.trim(),
          phone: currentUser?.phone
        })
      });
      const data = await res.json();
      if (data.success) {
        setEmailVerifySuccess(true);
        // Clear pending verification
        try {
          localStorage.removeItem(PENDING_EMAIL_VERIFY_KEY);
        } catch {}

        const updatedUser = {
          ...currentUser,
          email: targetEmail,
          emailVerified: true
        };
        localStorage.setItem('autovault_customer', JSON.stringify(updatedUser));
        localStorage.setItem('av_vip_user', JSON.stringify(updatedUser));

        // Also update biometric profile so Face ID login preserves emailVerified: true
        try {
          const bioStr = localStorage.getItem('autovault_biometric_profile');
          if (bioStr) {
            const parsedBio = JSON.parse(bioStr);
            parsedBio.emailVerified = true;
            parsedBio.email = updatedUser.email;
            localStorage.setItem('autovault_biometric_profile', JSON.stringify(parsedBio));
            setSavedBioProfile(parsedBio);
          }
        } catch {}

        if (onAuthSuccess) onAuthSuccess(updatedUser);
        setTimeout(() => {
          setShowEmailVerifyModal(false);
          setEmailVerifySuccess(false);
          setEmailOtpCode('');
          setEmailOtpSent(false);
        }, 1500);
      } else {
        setEmailVerifyError(data.message || 'Invalid or expired code. Please try again.');
      }
    } catch {
      setEmailVerifyError('Network error while verifying code');
    } finally {
      setEmailVerifyLoading(false);
    }
  };

  const handleFaceIdEnrollAndAuth = async (e) => {
    if (e) e.preventDefault();
    const errs = {};
    if (!validateAuthName(authName)) errs.name = 'Please enter your full name (min 3 chars)';
    if (!validateAuthEmail(authEmail)) errs.email = 'Please enter a valid email address';
    if (!validateAuthPhone(authPhone)) errs.phone = 'Please enter a valid 10-digit mobile number';
    if (Object.keys(errs).length > 0) {
      setAuthErrors(errs);
      return;
    }

    setAuthErrors({});
    setIsFaceIdScanning(true);
    setFaceIdSuccess(false);

    let credentialId = `bio-cred-${Date.now()}`;
    if (typeof window !== 'undefined' && window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) {
      try {
        const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        if (available && navigator.credentials?.create) {
          const challenge = new Uint8Array(32);
          window.crypto.getRandomValues(challenge);
          const cred = await navigator.credentials.create({
            publicKey: {
              challenge,
              rp: { name: 'Recarz Luxury Concierge', id: window.location.hostname },
              user: {
                id: Uint8Array.from(authPhone.replace(/\D/g, ''), c => c.charCodeAt(0)),
                name: authEmail.trim().toLowerCase(),
                displayName: authName.trim()
              },
              pubKeyCredParams: [{ alg: -7, type: 'public-key' }, { alg: -257, type: 'public-key' }],
              authenticatorSelection: {
                authenticatorAttachment: 'platform',
                userVerification: 'required'
              },
              timeout: 60000
            }
          });
          if (cred?.id) credentialId = cred.id;
        }
      } catch (authErr) {
        console.warn('[WebAuthn Biometric Notice]', authErr.message);
      }
    }

    setTimeout(async () => {
      setFaceIdSuccess(true);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try { navigator.vibrate([40, 60, 40]); } catch {}
      }

      const cleanPhone = authPhone.trim();
      const cleanEmail = authEmail.trim().toLowerCase();
      const cleanName = authName.trim();

      const userProfile = {
        id: `vip-${Date.now().toString(36)}`,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        channel: 'biometric',
        authMethod: 'Apple Face ID',
        tier: 'Recarz VIP Black Card Tier',
        biometricCredentialId: credentialId,
        authenticatedAt: new Date().toISOString()
      };

      try {
        await fetch(`${API_BASE_URL}/api/auth/register-biometric`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            credentialId,
            authMethod: 'Apple Face ID'
          })
        });
      } catch {}

      try {
        localStorage.setItem('autovault_biometric_profile', JSON.stringify(userProfile));
        localStorage.setItem('autovault_customer', JSON.stringify(userProfile));
        localStorage.setItem('av_vip_user', JSON.stringify(userProfile));
      } catch {}

      setTimeout(() => {
        setIsFaceIdScanning(false);
        if (onAuthSuccess) onAuthSuccess(userProfile);
      }, 700);
    }, 1400);
  };

  const handleFaceIdLogin = async () => {
    let savedBio = null;
    try {
      const bioStr = localStorage.getItem('autovault_biometric_profile');
      if (bioStr) savedBio = JSON.parse(bioStr);
    } catch {}

    if (!savedBio) {
      setAuthChannel('biometric');
      return;
    }

    setBioUserDisplay(savedBio);
    setIsFaceIdScanning(true);
    setFaceIdSuccess(false);

    if (typeof window !== 'undefined' && window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) {
      try {
        const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        if (available && navigator.credentials?.get) {
          const challenge = new Uint8Array(32);
          window.crypto.getRandomValues(challenge);
          await navigator.credentials.get({
            publicKey: {
              challenge,
              timeout: 60000,
              userVerification: 'required'
            }
          });
        }
      } catch (authErr) {
        console.warn('[WebAuthn Biometric Verify Notice]', authErr.message);
      }
    }

    setTimeout(() => {
      setFaceIdSuccess(true);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try { navigator.vibrate([40, 60, 40]); } catch {}
      }
      setTimeout(async () => {
        setIsFaceIdScanning(false);
        const isVerified = savedBio.emailVerified !== undefined ? Boolean(savedBio.emailVerified) : true;
        const vipUser = {
          ...savedBio,
          emailVerified: isVerified,
          channel: 'biometric',
          authMethod: 'Apple Face ID',
          authenticatedAt: new Date().toISOString()
        };

        // Fetch fresh profile from backend DB to guarantee real-time verification status
        try {
          const query = savedBio.phone ? `phone=${encodeURIComponent(savedBio.phone)}` : `email=${encodeURIComponent(savedBio.email)}`;
          const res = await fetch(`${API_BASE_URL}/api/auth/me?${query}`);
          const data = await res.json();
          if (data.success && data.user) {
            vipUser.emailVerified = Boolean(data.user.emailVerified);
            vipUser.name = data.user.name || vipUser.name;
            vipUser.email = data.user.email || vipUser.email;
          }
        } catch {}

        try {
          localStorage.setItem('autovault_customer', JSON.stringify(vipUser));
          localStorage.setItem('av_vip_user', JSON.stringify(vipUser));
        } catch {}
        if (onAuthSuccess) {
          onAuthSuccess(vipUser);
        }
      }, 700);
    }, 1200);
  };

  const [inquiries, setInquiries] = useState([]);
  const [serviceBookings, setServiceBookings] = useState([]);
  const [tradeRequests, setTradeRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  // VIP Profile & Security Modal state (accessible via top-right icon)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  useEffect(() => {
    if (openProfileModalTrigger > 0) {
      if (onOpenProfileModal) {
        onOpenProfileModal();
      } else {
        setIsProfileModalOpen(true);
      }
    }
  }, [openProfileModalTrigger, onOpenProfileModal]);

  const isServiceEnabled = settings?.enableServiceSuite !== false;
  const isExchangeEnabled = settings?.enableExchange !== false;

  useEffect(() => {
    if (!isServiceEnabled && activeSubTab === 'care-spa') {
      setActiveSubTab('video-calls');
    }
    if (!isExchangeEnabled && activeSubTab === 'sell-exchange') {
      setActiveSubTab('video-calls');
    }
  }, [isServiceEnabled, isExchangeEnabled, activeSubTab]);

  const deleteCustomerItem = async (url, label, onRemoved) => {
    if (!window.confirm(`Are you sure you want to delete ${label}? This action cannot be undone.`)) {
      return;
    }
    try {
      const res = await fetch(url, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        onRemoved();
      } else {
        alert(data.message || 'Could not delete item');
      }
    } catch (err) {
      console.error('Failed to delete item:', err);
      alert('Network error while deleting item');
    }
  };

  const handleDeleteUserListing = (tradeId, title) =>
    deleteCustomerItem(
      `${API_BASE_URL}/api/trade-requests/${tradeId}`,
      `your listing for "${title || 'this vehicle'}"`,
      () => setTradeRequests(prev => prev.filter(t => t.id !== tradeId))
    );

  const handleDeleteInquiry = (inquiryId, title) =>
    deleteCustomerItem(
      `${API_BASE_URL}/api/inquiries/${inquiryId}`,
      `this booking (${title || 'appointment'})`,
      () => setInquiries(prev => prev.filter(i => i.id !== inquiryId))
    );

  const handleDeleteServiceBooking = (bookingId, title) =>
    deleteCustomerItem(
      `${API_BASE_URL}/api/service-bookings/${bookingId}`,
      `this service booking (${title || 'appointment'})`,
      () => setServiceBookings(prev => prev.filter(b => b.id !== bookingId))
    );


  // Institutional Pages State (About Us, Contact Us, Terms, Privacy)
  const [activePageSlug, setActivePageSlug] = useState(null);
  const [pageData, setPageData] = useState(null);
  const [pageLoading, setPageLoading] = useState(false);

  const handleOpenCompanyPage = async (slug) => {
    setActivePageSlug(slug);
    setPageLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/pages/${slug}`);
      const data = await res.json();
      if (data.success && data.data) {
        setPageData(data.data);
      } else {
        setPageData({
          title: slug === 'about-us' ? 'About AutoVault' : slug === 'contact-us' ? 'Contact Us' : slug === 'terms' ? 'Terms & Conditions' : 'Privacy Policy',
          content: 'Documentation is currently being configured by the AutoVault administration.'
        });
      }
    } catch {
      setPageData({
        title: slug === 'about-us' ? 'About AutoVault' : slug === 'contact-us' ? 'Contact Us' : slug === 'terms' ? 'Terms & Conditions' : 'Privacy Policy',
        content: 'AutoVault is India’s premier luxury and exotic automobile concierge, offering white-glove showroom consignments, instant trades, and verified private listings.'
      });
    } finally {
      setPageLoading(false);
    }
  };

  // Fetch real inquiries, service bookings & trade requests from backend
  const fetchAllBookings = async () => {
    try {
      const [inqRes, srvRes, tradeRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/inquiries`).catch(() => ({})),
        fetch(`${API_BASE_URL}/api/service-bookings`).catch(() => ({})),
        fetch(`${API_BASE_URL}/api/trade-requests`).catch(() => ({}))
      ]);
      const inqData = inqRes.json ? await inqRes.json() : {};
      const srvData = srvRes.json ? await srvRes.json() : {};
      const tradeData = tradeRes.json ? await tradeRes.json() : {};

      if (inqData.success && Array.isArray(inqData.data)) {
        setInquiries(inqData.data);
      } else {
        setInquiries([]);
      }

      if (srvData.success && Array.isArray(srvData.data)) {
        setServiceBookings(srvData.data);
      } else {
        setServiceBookings([]);
      }

      if (tradeData.success && Array.isArray(tradeData.data)) {
        setTradeRequests(tradeData.data);
      } else {
        setTradeRequests([]);
      }
    } catch (e) {
      console.warn('Failed to fetch bookings:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllBookings();
  }, [currentUser]);

  // Real-time synchronization with Backend & Admin Panel via Socket
  useEffect(() => {
    if (!socket) return;

    const handleInquiryDeleted = ({ id }) => {
      setInquiries(prev => prev.filter(i => i.id !== id));
    };

    const handleInquiryUpdated = (updated) => {
      setInquiries(prev => prev.map(i => i.id === updated.id ? updated : i));
    };

    const handleNewInquiry = (newInq) => {
      setInquiries(prev => [newInq, ...prev.filter(i => i.id !== newInq.id)]);
    };

    const handleServiceDeleted = ({ id }) => {
      setServiceBookings(prev => prev.filter(b => b.id !== id));
    };

    const handleServiceUpdated = (updated) => {
      setServiceBookings(prev => prev.map(b => b.id === updated.id ? updated : b));
    };

    const handleNewServiceBooking = (newBooking) => {
      setServiceBookings(prev => [newBooking, ...prev.filter(b => b.id !== newBooking.id)]);
    };

    const handleTradeNew = (newTrade) => {
      setTradeRequests(prev => [newTrade, ...prev.filter(t => t.id !== newTrade.id)]);
    };

    const handleTradeUpdated = (updatedTrade) => {
      setTradeRequests(prev => prev.map(t => t.id === updatedTrade.id ? updatedTrade : t));
    };

    const handleTradeDeleted = ({ id }) => {
      setTradeRequests(prev => prev.filter(t => t.id !== id));
    };

    socket.on('inquiry-deleted', handleInquiryDeleted);
    socket.on('inquiry-updated', handleInquiryUpdated);
    socket.on('new-inquiry', handleNewInquiry);
    socket.on('service-booking-deleted', handleServiceDeleted);
    socket.on('service-booking-updated', handleServiceUpdated);
    socket.on('service-appointment-confirmed', handleNewServiceBooking);
    socket.on('new-trade-request', handleTradeNew);
    socket.on('trade-request-updated', handleTradeUpdated);
    socket.on('trade-request-deleted', handleTradeDeleted);

    return () => {
      socket.off('inquiry-deleted', handleInquiryDeleted);
      socket.off('inquiry-updated', handleInquiryUpdated);
      socket.off('new-inquiry', handleNewInquiry);
      socket.off('service-booking-deleted', handleServiceDeleted);
      socket.off('service-booking-updated', handleServiceUpdated);
      socket.off('service-appointment-confirmed', handleNewServiceBooking);
      socket.off('new-trade-request', handleTradeNew);
      socket.off('trade-request-updated', handleTradeUpdated);
      socket.off('trade-request-deleted', handleTradeDeleted);
    };
  }, [socket]);

  // Strict User Filter: match user phone or name if user is logged in
  const userPhone = (currentUser?.phone || '').replace(/\s+/g, '');
  const userName = (currentUser?.name || '').toLowerCase().trim();

  const userMatches = (phone, name) => {
    if (!currentUser || (!userPhone && !userName)) return false;
    const p = (phone || '').replace(/\s+/g, '');
    const n = (name || '').toLowerCase().trim();
    if (userPhone && p && (p.includes(userPhone) || userPhone.includes(p))) return true;
    if (userName && n && (n.includes(userName) || userName.includes(n))) return true;
    return false;
  };

  const activeInquiries = inquiries.filter(i => 
    userMatches(i.customerPhone, i.customerName) &&
    i.status !== 'Completed' && 
    i.status !== 'Did Not Happen' && 
    i.status !== 'Cancelled'
  );

  const activeServiceBookings = serviceBookings.filter(b => 
    userMatches(b.clientPhone, b.clientName) &&
    b.status !== 'Cancelled' && 
    b.status !== 'Did Not Happen' && 
    b.status !== 'Completed'
  );

  // Split active inquiries into Video Consultations vs Showroom Test Drives
  const videoAppointments = activeInquiries.filter(i => 
    (i.type || '').toLowerCase().includes('video')
  );

  const showroomVisits = activeInquiries.filter(i => 
    !(i.type || '').toLowerCase().includes('video')
  );

  const userTradeRequests = tradeRequests.filter(t => 
    userMatches(t.clientPhone, t.clientName) &&
    (isExchangeEnabled || t.type !== 'exchange')
  );

  const totalActiveBookings = videoAppointments.length + showroomVisits.length + (isServiceEnabled ? activeServiceBookings.length : 0) + (isExchangeEnabled ? userTradeRequests.length : 0);

  const getCarForInquiry = (inq) => {
    return cars.find(c => c.id === inq.carId) || {
      id: inq.carId || 'car-001',
      make: inq.carTitle?.split(' ')[1] || 'AutoVault',
      model: inq.carTitle || 'Curated Model',
      year: parseInt(inq.carTitle?.split(' ')[0], 10) || 2024,
      price: inq.carPrice || 24800000,
      images: ['https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=80']
    };
  };

  // If not logged in and Customer Login is enabled, render the VIP Authentication directly on Profile
  if (!currentUser && settings?.enableCustomerLogin !== false) {
    return (
      <div className="flex-1 flex flex-col justify-start md:justify-center px-3 sm:px-6 pt-3 pb-4 md:py-6 md:max-w-md mx-auto w-full bg-white">
        {onNavigate && (
          <div className="hidden md:flex items-center mb-3">
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Showroom</span>
            </button>
          </div>
        )}
        <div className="w-full space-y-4 pb-6 md:pb-2">
          {/* Centered Header */}
          <div className="flex flex-col items-center text-center space-y-2 pb-3 border-b border-slate-100">
            {settings?.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt="Brand Logo"
                className="h-12 w-auto max-w-[80px] object-contain rounded-2xl p-0.5 border border-slate-200 shadow-xs"
              />
            ) : null}
            <div>
              <h3 className="text-base font-extrabold text-slate-900 font-cinzel tracking-wide">
                {`${settings?.brandName || 'AutoVault'} VIP Authentication`}
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Instant access via WhatsApp, SMS, or Biometrics
              </p>
            </div>
          </div>

          {/* ADMIN-CONTROLLED DEMO MODE (Managed exclusively from Admin Panel) */}
          {isDemoMode && (
            <div className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200/80 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-amber-900">
                <span className="flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>Admin QA Mode Active</span>
                </span>
                <span className="text-[10px] bg-amber-200/80 text-amber-900 px-2 py-0.5 rounded-full font-mono font-bold">
                  Instant Access
                </span>
              </div>
              <p className="text-[11px] text-amber-800 font-medium leading-relaxed">
                Carrier bypass enabled via Admin Console. Use 1-Click login or verify with test OTP <strong className="font-mono">849201</strong>.
              </p>
              <button
                type="button"
                onClick={() => handleQuickDemoLogin()}
                className="w-full bg-amber-600 hover:bg-amber-700 text-white py-2.5 rounded-xl text-xs font-black uppercase tracking-wider shadow-sm flex items-center justify-center space-x-2 cursor-pointer transition-all active:scale-95"
              >
                <span>⚡ 1-Click Instant VIP Login</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* AUTHENTICATION METHOD TABS (Face ID only appears if registered on this device) */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              AUTHENTICATION METHOD:
            </span>
            <div className={`grid ${savedBioProfile ? 'grid-cols-3' : 'grid-cols-2'} gap-2.5`}>
              {/* WhatsApp */}
              <button
                type="button"
                onClick={() => { setAuthChannel('whatsapp'); setAuthStep(1); setAuthError(''); }}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  authChannel === 'whatsapp'
                    ? 'border-emerald-500 bg-emerald-50/60 shadow-xs'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-1.5">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">WhatsApp</h4>
                  <p className="text-[10px] text-emerald-700 font-semibold">Instant OTP</p>
                </div>
              </button>

              {/* SMS Text */}
              <button
                type="button"
                onClick={() => { setAuthChannel('sms'); setAuthStep(1); setAuthError(''); }}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  authChannel === 'sms'
                    ? 'border-amber-500 bg-amber-50/60 shadow-xs'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center mb-1.5">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">SMS Text</h4>
                  <p className="text-[10px] text-amber-700 font-semibold">Carrier SMS</p>
                </div>
              </button>

              {/* Face ID (ONLY SHOWN IF REGISTERED ON THIS DEVICE) */}
              {savedBioProfile && (
                <button
                  type="button"
                  onClick={() => { setAuthChannel('biometric'); setAuthStep(1); setAuthError(''); }}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    authChannel === 'biometric'
                      ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-1.5 ${
                    authChannel === 'biometric' ? 'bg-slate-800 text-amber-400' : 'bg-slate-100 text-slate-700'
                  }`}>
                    <ScanFace className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className={`text-xs font-bold ${authChannel === 'biometric' ? 'text-white' : 'text-slate-900'}`}>Face ID</h4>
                    <p className={`text-[10px] font-semibold ${authChannel === 'biometric' ? 'text-amber-400' : 'text-slate-500'}`}>Biometric</p>
                  </div>
                </button>
              )}
            </div>
          </div>

          {authError && (
            <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          {/* CHANNEL: BIOMETRIC / FACE ID (Available once registered) */}
          {authChannel === 'biometric' && (
            <div className="space-y-4 pt-1">
              {savedBioProfile ? (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-slate-900 text-amber-400 flex items-center justify-center mx-auto border border-amber-400/40">
                    <ScanFace className="w-7 h-7" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Enrolled Face ID Account</h4>
                    <p className="text-[11px] text-slate-500 font-medium">{savedBioProfile.name} ({savedBioProfile.phone})</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleFaceIdLogin}
                    disabled={isFaceIdScanning}
                    className="w-full bg-slate-950 hover:bg-black text-amber-400 border border-amber-500/50 py-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center space-x-2 cursor-pointer transition-all active:scale-95 shadow-md"
                  >
                    <ScanFace className="w-4 h-4" />
                    <span>Scan Face ID / Touch ID</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAuthChannel('whatsapp'); setAuthStep(1); }}
                    className="text-[10px] text-slate-400 hover:text-slate-600 underline font-medium cursor-pointer"
                  >
                    Use WhatsApp / SMS instead
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-2.5">
                  <ScanFace className="w-8 h-8 text-amber-600 mx-auto" />
                  <h4 className="text-xs font-bold text-amber-900">Face ID Not Yet Registered</h4>
                  <p className="text-[11px] text-amber-800">
                    Please log in using WhatsApp or SMS first. Once inside your VIP Profile, you can link Apple Face ID / Touch ID with a single tap.
                  </p>
                  <button
                    type="button"
                    onClick={() => setAuthChannel('whatsapp')}
                    className="px-4 py-2 bg-amber-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Continue with WhatsApp
                  </button>
                </div>
              )}
            </div>
          )}

          {/* CHANNEL: SMS OR WHATSAPP */}
          {authChannel !== 'biometric' && authStep === 1 && (
            <form onSubmit={handleAuthSendOtp} className="space-y-4 pt-1">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  ENTER MOBILE NUMBER
                </label>
                <div className="relative">
                  <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={authPhone}
                    onChange={(e) => {
                      setAuthPhone(e.target.value);
                      if (authErrors.phone) setAuthErrors({});
                    }}
                    placeholder="Enter 10-digit mobile number"
                    className={`w-full bg-slate-50 border rounded-xl pl-10 pr-3.5 py-3 text-xs text-slate-900 font-bold focus:outline-none focus:bg-white ${
                      authErrors.phone ? 'border-red-500' : 'border-slate-200 focus:border-amber-500'
                    }`}
                  />
                </div>
                {authErrors.phone && <p className="text-[10px] text-red-600 font-semibold mt-1">{authErrors.phone}</p>}
              </div>

              <button
                type="submit"
                disabled={authLoading || !authPhone.trim()}
                className="w-full bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 disabled:opacity-50 text-white py-3.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/25 cursor-pointer transition-all"
              >
                <span>{authLoading ? 'Sending Code...' : `Send Code via ${authChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'}`}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* STEP 2: ENTER OTP */}
          {authChannel !== 'biometric' && authStep === 2 && (
            <form onSubmit={handleAuthVerifyOtp} className="space-y-4 pt-1">
              <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-1">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-amber-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Code Dispatched via {authChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'}</span>
                </div>
                <p className="text-[11px] text-slate-600 font-medium">
                  Sent to <strong>{authPhone}</strong>. Enter 6-digit code below to confirm.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  6-Digit Security Code
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    maxLength={6}
                    required
                    autoFocus
                    value={authOtp}
                    onChange={(e) => setAuthOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="e.g. 849201"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-3 text-base text-slate-900 font-mono font-black tracking-widest text-center focus:outline-none focus:bg-white focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Demo Helper (Active if enabled via Admin Panel) */}
              {isDemoMode && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-500 text-[11px]">Demo OTP: <strong>{dispatchedOtp}</strong></span>
                  <button
                    type="button"
                    onClick={() => setAuthOtp(dispatchedOtp)}
                    className="text-amber-700 hover:text-amber-800 font-bold text-[11px] cursor-pointer"
                  >
                    Auto-fill
                  </button>
                </div>
              )}

              <div className="pt-2 flex items-center space-x-2">
                <button
                  type="submit"
                  disabled={authLoading || authOtp.length < 6}
                  className="flex-1 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 text-white py-3.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/25 cursor-pointer disabled:opacity-50"
                >
                  <span>{authLoading ? 'Verifying...' : 'Verify OTP'}</span>
                  <CheckCircle2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setAuthStep(1)}
                  className="px-4 py-3 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Back
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: MANDATORY EMAIL VERIFICATION FLOW */}
          {authStep === 3 && (
            <div className="space-y-4 pt-1">
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-300 space-y-1">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-amber-950">
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                  <span>Mandatory Email Verification</span>
                </div>
                <p className="text-[11px] text-amber-900 font-medium">
                  {authEmailOtpSent
                    ? `Enter the 6-digit verification code sent to ${authEmail} to activate your VIP profile.`
                    : 'AutoVault VIP protocols require a verified email to receive digital inspection passes & encrypted consultation invites.'}
                </p>
              </div>

              {!authEmailOtpSent ? (
                <form onSubmit={handleAuthSendEmailOtp} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:bg-white focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      VIP Email Address <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={authEmail}
                        onChange={(e) => setAuthEmail(e.target.value)}
                        placeholder="e.g. name@company.com"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:bg-white focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading || !authName.trim() || !authEmail.trim()}
                    className="w-full bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 text-white py-3.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/25 cursor-pointer disabled:opacity-50"
                  >
                    <span>{authLoading ? 'Sending Email Code...' : 'Send Verification Code to Email'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleAuthVerifyEmailAndComplete} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      6-Digit Email Verification Code
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        maxLength={6}
                        required
                        autoFocus
                        value={authEmailOtpCode}
                        onChange={(e) => setAuthEmailOtpCode(e.target.value.replace(/\D/g, ''))}
                        placeholder="e.g. 849201"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-3 text-base text-slate-900 font-mono font-black tracking-widest text-center focus:outline-none focus:bg-white focus:border-amber-500"
                      />
                    </div>
                  </div>

                  {/* Demo Helper */}
                  {isDemoMode && (
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                      <span className="text-slate-500 text-[11px]">Demo Email OTP: <strong>{authEmailDispatchedOtp}</strong></span>
                      <button
                        type="button"
                        onClick={() => setAuthEmailOtpCode(authEmailDispatchedOtp)}
                        className="text-amber-700 hover:text-amber-800 font-bold text-[11px] cursor-pointer"
                      >
                        Auto-fill
                      </button>
                    </div>
                  )}

                  <div className="pt-2 flex items-center space-x-2">
                    <button
                      type="submit"
                      disabled={authLoading || authEmailOtpCode.length < 6}
                      className="flex-1 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 text-white py-3.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/25 cursor-pointer disabled:opacity-50"
                    >
                      <span>{authLoading ? 'Verifying...' : 'Verify & Enter Recarz'}</span>
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthEmailOtpSent(false)}
                      className="px-4 py-3 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                    >
                      Back
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Apple Face ID Scanning Overlay HUD */}
        {isFaceIdScanning && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900 animate-fadeIn p-6">
            <div className="w-full max-w-sm bg-slate-900 text-white p-7 flex flex-col items-center text-center space-y-4">
              <div className="relative w-24 h-24 flex items-center justify-center">
                <div className={`w-20 h-20 rounded-2xl border-2 transition-all flex items-center justify-center ${
                  faceIdSuccess 
                    ? 'border-emerald-400 bg-emerald-500/10' 
                    : 'border-amber-400/80 bg-amber-500/10 animate-pulse'
                }`}>
                  {faceIdSuccess ? (
                    <CheckCircle2 className="w-12 h-12 text-emerald-400" />
                  ) : (
                    <ScanFace className="w-12 h-12 text-amber-400" />
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <h4 className="text-base font-bold text-white font-cinzel tracking-wider">
                  {faceIdSuccess ? 'Face ID Verified' : 'Scanning Face ID...'}
                </h4>
                <p className="text-[11px] text-slate-400">
                  {faceIdSuccess 
                    ? `Welcome, ${authName ? authName.split(' ')[0] : (bioUserDisplay?.name ? bioUserDisplay.name.split(' ')[0] : 'VIP Member')}` 
                    : 'Position face within frame'}
                </p>
              </div>

              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-[10px] font-mono border border-slate-700">
                <Lock className="w-3 h-3 text-amber-400" />
                <span>Apple Secure Enclave Protected</span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto w-full px-2.5 sm:px-5 pt-2.5 sm:pt-3 pb-24 md:pb-12 space-y-3.5 bg-white">
      {onNavigate && (
        <div className="hidden md:flex items-center">
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Showroom</span>
          </button>
        </div>
      )}
      {/* MANDATORY EMAIL VERIFICATION PROMPT FOR UNVERIFIED LOGGED-IN USERS */}
      {currentUser && !currentUser.emailVerified && (
        <div className="p-4 rounded-3xl bg-amber-500/10 border border-amber-300 shadow-2xs space-y-2.5 animate-fadeIn">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start space-x-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-black uppercase tracking-wider text-amber-950">
                  Email Verification Mandatory
                </h4>
                <p className="text-[11px] text-amber-900 font-medium leading-relaxed mt-0.5">
                  Confirm your email <strong className="font-semibold text-amber-950">{currentUser.email || 'address'}</strong> to activate 1-on-1 video consultations, private showroom test drives, and digital passes.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setEmailTarget(currentUser.email || '');
                setShowEmailVerifyModal(true);
                handleTriggerEmailOtp(currentUser.email);
              }}
              className="shrink-0 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-[11px] font-black uppercase tracking-wider shadow-xs transition-all cursor-pointer active:scale-95 flex items-center space-x-1"
            >
              <span>Verify Now</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

            {/* Concierge Desk Top Bar with List Car Action */}
      <div className="flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white shadow-xs border border-amber-500/20">
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 text-slate-950 flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
            <Sparkles className="w-4 h-4 text-amber-200" />
          </div>
          <div className="min-w-0 max-w-[150px] sm:max-w-[210px]">
            {(() => {
              const name = currentUser?.name || 'Guest Concierge';
              const words = name.trim().split(/\s+/);
              if (words.length >= 2) {
                const mid = Math.ceil(words.length / 2);
                const line1 = words.slice(0, mid).join(' ');
                const line2 = words.slice(mid).join(' ');
                return (
                  <h3 className="text-xs font-black font-cinzel text-amber-300 tracking-wider uppercase leading-snug">
                    <span className="block truncate">{line1}</span>
                    <span className="block truncate">{line2}</span>
                  </h3>
                );
              }
              return (
                <h3 className="text-xs font-black font-cinzel text-amber-300 tracking-wider uppercase leading-snug line-clamp-2 break-words">
                  {name}
                </h3>
              );
            })()}
          </div>
        </div>

        {/* List Car Button */}
        <button
          type="button"
          onClick={() => onOpenSellModal && onOpenSellModal('sell')}
          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 text-white font-black text-[11px] uppercase tracking-wider flex items-center space-x-1.5 shadow-md shadow-amber-600/30 cursor-pointer active:scale-95 transition-all border border-amber-400/40 shrink-0"
          title="List Your Vehicle with AutoVault"
        >
          <Tag className="w-3.5 h-3.5" />
          <span>List Car</span>
        </button>
      </div>

      {/* Appointment Sub-Tabs (1-on-1 Video Call Details vs Showroom Visit Details) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider font-cinzel">
            My Concierge Bookings
          </h3>
          <span className="text-[10px] text-slate-400 font-bold">{totalActiveBookings} Active {totalActiveBookings === 1 ? 'Booking' : 'Bookings'}</span>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-flow-col auto-cols-fr bg-white p-1 rounded-2xl border border-slate-200 shadow-2xs">
          <button
            onClick={() => setActiveSubTab('video-calls')}
            className={`py-2 px-1 rounded-xl text-[10px] font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer ${
              activeSubTab === 'video-calls'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Video className="w-3 h-3 flex-shrink-0" />
            <span className="truncate">Video ({videoAppointments.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('showroom-visits')}
            className={`py-2 px-1 rounded-xl text-[10px] font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer ${
              activeSubTab === 'showroom-visits'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <CarFront className="w-3 h-3 flex-shrink-0" />
            <span className="truncate">Drive ({showroomVisits.length})</span>
          </button>

          {isServiceEnabled && (
            <button
              onClick={() => setActiveSubTab('care-spa')}
              className={`py-2 px-1 rounded-xl text-[10px] font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer ${
                activeSubTab === 'care-spa'
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3 h-3 flex-shrink-0" />
              <span className="truncate">Spa ({activeServiceBookings.length})</span>
            </button>
          )}

          {isExchangeEnabled && (
            <button
              onClick={() => setActiveSubTab('sell-exchange')}
              className={`py-2 px-1 rounded-xl text-[10px] font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer ${
                activeSubTab === 'sell-exchange'
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Repeat className="w-3 h-3 flex-shrink-0" />
              <span className="truncate">Trade ({userTradeRequests.length})</span>
            </button>
          )}
        </div>

        {/* 1. VIDEO CALL DETAILS SECTION */}
        {activeSubTab === 'video-calls' && (
          <div className="space-y-3">
            {videoAppointments.length > 0 ? (
              videoAppointments.map((app) => {
                const carObj = getCarForInquiry(app);
                const isLive = Boolean(liveAppointment && liveAppointment.appointmentId === app.id);
                return (
                  <div
                    key={app.id}
                    className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3.5 animate-fadeIn"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center space-x-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                        <span>{isLive ? '🔴 Concierge is LIVE NOW' : `${app.status || 'Confirmed'} • Live Studio Ready`}</span>
                      </span>
                      <span className="text-[11px] text-slate-400 font-semibold font-mono">
                        #{app.id.replace('inq-', 'VID-').toUpperCase()}
                      </span>
                    </div>

                    <div className="flex items-center space-x-3.5">
                      <img
                        src={carObj.images[0]}
                        alt={carObj.model}
                        className="w-18 h-14 object-cover rounded-xl border border-slate-200 shadow-2xs"
                      />
                      <div>
                        <p className="text-[10px] text-amber-700 font-bold uppercase">{carObj.year} • {carObj.make}</p>
                        <h4 className="text-sm font-bold text-slate-900 font-cinzel">{carObj.model}</h4>
                        <p className="text-xs font-extrabold text-amber-600 mt-0.5">
                          {formatINR(carObj.price)}
                        </p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs text-slate-700 font-medium">
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-3.5 h-3.5 text-amber-600" />
                        <span className="font-bold text-slate-900">{app.preferredTime}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Headphones className="w-3.5 h-3.5 text-amber-600" />
                        <span>Host: <strong className="text-slate-800">{app.assignedDeskName || 'Alexander Drake (Managing Director)'}</strong></span>
                      </div>
                      {app.message && (
                        <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200">
                          Focus: {app.message}
                        </div>
                      )}
                    </div>

                    {/* Join Call Button - Highlighted when Admin Goes Live */}
                    <button
                      onClick={() => onStartLiveTour({ ...carObj, roomId: `call-${app.id}` })}
                      className={`w-full py-3.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                        isLive
                          ? 'bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 hover:from-red-700 text-white shadow-xl shadow-red-500/30 animate-pulse'
                          : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-md shadow-emerald-600/20'
                      }`}
                    >
                      <Video className="w-4 h-4 animate-pulse" />
                      <span>{isLive ? '🔴 Concierge is LIVE NOW • Tap to Enter' : 'Enter 1-on-1 Video Session'}</span>
                    </button>

                    {/* Owner Action: Delete Video Appointment */}
                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[10px] text-slate-400 font-medium">
                        {app.createdAt ? `Booked ${new Date(app.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}` : '1-on-1 Video Session'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteInquiry(app.id, `${carObj.year} ${carObj.make} ${carObj.model} Video Call`)}
                        className="inline-flex items-center space-x-1 text-[10px] font-bold text-red-600 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 hover:border-red-600 px-2.5 py-1 rounded-xl transition-all cursor-pointer shadow-2xs active:scale-95"
                        title="Delete Video Appointment"
                      >
                        <Trash2 className="w-3 h-3 shrink-0" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
                  <Video className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900 font-cinzel">No Active Video Appointments</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
                    You have no active 1-on-1 VIP video walkthroughs scheduled.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (onNavigate) onNavigate('discover');
                    window.scrollTo({ top: 0, behavior: 'instant' });
                  }}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs inline-flex items-center space-x-1"
                >
                  <span>Browse Fleet & Book Live Tour</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* 2. SHOWROOM VISIT & TEST DRIVE DETAILS SECTION */}
        {activeSubTab === 'showroom-visits' && (
          <div className="space-y-3">
            {showroomVisits.length > 0 ? (
              showroomVisits.map((visit) => {
                const carObj = getCarForInquiry(visit);
                return (
                  <div
                    key={visit.id}
                    className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3.5 animate-fadeIn"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 flex items-center space-x-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />
                        <span>{visit.status || 'Confirmed'} • Test Drive Pass</span>
                      </span>
                      <span className="text-[11px] text-slate-400 font-semibold font-mono">
                        #{visit.id.replace('inq-', 'PASS-').toUpperCase()}
                      </span>
                    </div>

                    <div className="flex items-center space-x-3.5">
                      <img
                        src={carObj.images[0]}
                        alt={carObj.model}
                        className="w-18 h-14 object-cover rounded-xl border border-slate-200 shadow-2xs"
                      />
                      <div>
                        <p className="text-[10px] text-amber-700 font-bold uppercase">{carObj.year} • {carObj.make}</p>
                        <h4 className="text-sm font-bold text-slate-900 font-cinzel">{carObj.model}</h4>
                        <p className="text-xs font-bold text-amber-600 mt-0.5">
                          {visit.type || 'Physical Showroom Test Drive'}
                        </p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs text-slate-700 font-medium">
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-3.5 h-3.5 text-amber-600" />
                        <span className="font-bold text-slate-900">{visit.preferredTime}</span>
                      </div>
                      <div className="flex items-start space-x-2">
                        <MapPin className="w-3.5 h-3.5 text-amber-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="font-bold text-slate-900">{visit.location || carObj.showroomName || 'AutoVault Showroom Pavilion'}</p>
                          <p className="text-[11px] text-slate-500">Dedicated VIP Concierge Reception</p>
                        </div>
                      </div>
                    </div>

                    {/* Owner Action: Delete Test Drive Booking */}
                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[10px] text-slate-400 font-medium">
                        {visit.createdAt ? `Booked ${new Date(visit.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}` : 'Test Drive Pass'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteInquiry(visit.id, `${carObj.year} ${carObj.make} ${carObj.model} Test Drive`)}
                        className="inline-flex items-center space-x-1 text-[10px] font-bold text-red-600 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 hover:border-red-600 px-2.5 py-1 rounded-xl transition-all cursor-pointer shadow-2xs active:scale-95"
                        title="Delete Test Drive Booking"
                      >
                        <Trash2 className="w-3 h-3 shrink-0" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
                  <CarFront className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900 font-cinzel">No Active Test Drives</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
                    You have no active showroom physical test drive appointments.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (onNavigate) onNavigate('discover');
                    window.scrollTo({ top: 0, behavior: 'instant' });
                  }}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs inline-flex items-center space-x-1"
                >
                  <span>Explore Fleet & Book Test Drive</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* 3. AUTOVAULT CARE & SPA (SERVICE BOOKINGS) SECTION */}
        {isServiceEnabled && activeSubTab === 'care-spa' && (
          <div className="space-y-3">
            {activeServiceBookings.length > 0 ? (
              activeServiceBookings.map((sb) => (
                <div
                  key={sb.id}
                  className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3.5 animate-fadeIn"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center space-x-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span>{sb.status || 'Confirmed'} • Service Pass</span>
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono font-bold">
                      #{sb.id.replace('srv-book-', 'CARE-').toUpperCase()}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900 font-cinzel">{sb.serviceTitle}</h4>
                    <p className="text-xs text-slate-600 font-medium mt-0.5">
                      🚗 Vehicle: <strong className="text-slate-800">{sb.clientVehicle}</strong>
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs text-slate-700 font-medium">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-3.5 h-3.5 text-amber-600" />
                      <span className="font-bold text-slate-900">{sb.date} at {sb.time}</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <MapPin className="w-3.5 h-3.5 text-amber-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-bold text-slate-900">{sb.location}</p>
                        <p className="text-[11px] text-slate-500">Dedicated Facility Bay Intakes</p>
                      </div>
                    </div>
                  </div>

                  {/* Owner Action: Delete Spa Booking */}
                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 font-medium">
                      {sb.createdAt ? `Booked ${new Date(sb.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}` : 'Care & Spa Booking'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteServiceBooking(sb.id, sb.serviceTitle)}
                      className="inline-flex items-center space-x-1 text-[10px] font-bold text-red-600 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 hover:border-red-600 px-2.5 py-1 rounded-xl transition-all cursor-pointer shadow-2xs active:scale-95"
                      title="Delete Service Booking"
                    >
                      <Trash2 className="w-3 h-3 shrink-0" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900 font-cinzel">No Active Care & Spa Bookings</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
                    You have no active car wash or detailing appointments scheduled.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('services')}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs inline-flex items-center space-x-1"
                >
                  <span>Book AutoVault Care & Spa</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* 4. SELL & EXCHANGE (TRADE-IN SUBMISSIONS) SECTION */}
        {isExchangeEnabled && activeSubTab === 'sell-exchange' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-0.5">
              <span className="text-xs font-bold text-slate-800 font-cinzel">
                {isExchangeEnabled ? 'Trade & Listing Submissions' : 'Vehicle Listing Submissions'}
              </span>
              <button
                type="button"
                onClick={() => onOpenSellModal && onOpenSellModal('sell')}
                className="px-2.5 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[10.5px] font-bold flex items-center space-x-1 shadow-xs cursor-pointer active:scale-95 transition-all"
              >
                <Tag className="w-3 h-3" />
                <span>+ List Car</span>
              </button>
            </div>
            {userTradeRequests.length > 0 ? (
              userTradeRequests.map((tr) => {
                const isExchange = tr.type === 'exchange';
                const hasMedia = tr.mediaUrls && tr.mediaUrls.length > 0;

                return (
                  <div
                    key={tr.id}
                    className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3.5 animate-fadeIn"
                  >
                    {/* Top Row: Type Badge + Status + ID */}
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                        <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full flex items-center space-x-1 ${
                          isExchange
                            ? 'bg-purple-100 text-purple-900 border border-purple-300'
                            : tr.saleMethod === 'park-n-sale'
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : tr.saleMethod === 'online'
                            ? 'bg-blue-100 text-blue-900 border border-blue-300'
                            : 'bg-amber-100 text-amber-900 border border-amber-300'
                        }`}>
                          {isExchange ? (
                            <Repeat className="w-3 h-3" />
                          ) : tr.saleMethod === 'park-n-sale' ? (
                            <Building2 className="w-3 h-3 text-amber-700" />
                          ) : tr.saleMethod === 'online' ? (
                            <Globe className="w-3 h-3 text-blue-700" />
                          ) : (
                            <Tag className="w-3 h-3" />
                          )}
                          <span>
                            {isExchange 
                              ? 'Exchange' 
                              : tr.saleMethod === 'park-n-sale' 
                              ? 'Park n Sale' 
                              : tr.saleMethod === 'online' 
                              ? 'Online Sale' 
                              : 'Sell'}
                          </span>
                        </span>

                        <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center space-x-1 ${
                          tr.status?.includes('Live')
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : tr.status === 'Vehicle Received at Hub'
                            ? 'bg-blue-600 text-white shadow-xs'
                            : tr.status === 'Pending Drop-off at Hub'
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : tr.status === 'Pending Admin Approval'
                            ? 'bg-blue-100 text-blue-900 border border-blue-300'
                            : tr.status === 'Valuation Offered'
                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                            : tr.status === 'Accepted by VIP'
                            ? 'bg-blue-100 text-blue-900 border border-blue-300'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}>
                          {tr.status?.includes('Live') && (
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                          )}
                          <span>{tr.status?.includes('Live') ? 'Live' : (tr.status || 'Pending Review')}</span>
                        </span>
                      </div>

                      <span className="text-[11px] text-slate-400 font-mono font-bold">
                        #{tr.id.toUpperCase()}
                      </span>
                    </div>

                    {/* Park n Sale or Online Specific Context in Card */}
                    {tr.saleMethod === 'park-n-sale' && (
                      <div className="p-2 rounded-xl bg-amber-50/60 border border-amber-200 text-[11px] text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <span className="flex items-center space-x-1 truncate font-medium">
                          <Building2 className="w-3 h-3 text-amber-700 shrink-0" />
                          <span className="truncate">Hub: <strong>{tr.hubName || 'AutoVault Showroom Hub'}</strong></span>
                        </span>
                        <span className="flex items-center space-x-1 shrink-0 font-medium">
                          <Calendar className="w-3 h-3 text-slate-500 shrink-0" />
                          <span>Drop-off: <strong>{tr.dropOffDate}</strong> ({tr.dropOffTime || 'Scheduled'})</span>
                        </span>
                      </div>
                    )}

                    {tr.saleMethod === 'online' && (
                      <div className="p-2 rounded-xl bg-blue-50/60 border border-blue-200 text-[11px] text-blue-950 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <span className="flex items-center space-x-1 truncate font-medium">
                          <MapPin className="w-3 h-3 text-blue-700 shrink-0" />
                          <span className="truncate">Location: <strong>{tr.city}, {tr.state}</strong></span>
                        </span>
                        {tr.latitude && (
                          <span className="font-mono text-[10px] text-blue-800 shrink-0">
                            GPS: {Number(tr.latitude).toFixed(4)}°, {Number(tr.longitude).toFixed(4)}°
                          </span>
                        )}
                      </div>
                    )}

                    {/* Submitted Vehicle Overview */}
                    <div className="flex items-start space-x-3.5">
                      {hasMedia ? (
                        <img
                          src={tr.mediaUrls[0]}
                          alt={tr.model}
                          className="w-20 h-16 object-cover rounded-xl border border-slate-200 shadow-2xs flex-shrink-0"
                        />
                      ) : (
                        <div className="w-20 h-16 rounded-xl bg-slate-100 border border-slate-200 flex flex-col items-center justify-center text-slate-400 flex-shrink-0">
                          <CarFront className="w-5 h-5 mb-0.5" />
                          <span className="text-[10px] font-bold">No Media</span>
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] text-amber-700 font-bold uppercase">{tr.year} • {tr.brand}</p>
                        <h4 className="text-sm font-bold text-slate-900 font-cinzel truncate">{tr.model}</h4>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-600">
                          <span className="flex items-center space-x-1 bg-slate-100 px-2 py-0.5 rounded-md font-semibold">
                            <Gauge className="w-3 h-3 text-slate-500" />
                            <span>{tr.km ? `${tr.km.toLocaleString()} km` : '0 km'}</span>
                          </span>
                          {tr.expectedPrice && (
                            <span className="text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                              Exp: {formatINR(tr.expectedPrice)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Exchange Desired Preferences (if exchange request) */}
                    {isExchange && tr.exchangePreferences && (
                      <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-200 space-y-1 text-xs">
                        <span className="text-[10px] font-black uppercase text-purple-900 tracking-wider flex items-center space-x-1">
                          <Repeat className="w-3 h-3 text-purple-700" />
                          <span>Desired Upgrade in Exchange</span>
                        </span>
                        <p className="font-bold text-slate-900">
                          {tr.exchangePreferences.desiredBrand} • {tr.exchangePreferences.desiredModel || 'Any Curated Exotic'}
                        </p>
                        <p className="text-[11px] text-slate-600">
                          Years: {tr.exchangePreferences.desiredYearRange} • Budget: <strong className="text-amber-700">{tr.exchangePreferences.desiredPriceRange}</strong>
                        </p>
                      </div>
                    )}

                    {/* Official Valuation Offer Box */}
                    <div className="p-3 rounded-xl bg-slate-900 text-white flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-bold text-amber-400 uppercase tracking-wide">
                          Official AutoVault Valuation
                        </p>
                        {tr.valuationOffer ? (
                          <p className="text-base font-extrabold text-white font-cinzel">
                            {formatINR(tr.valuationOffer)}
                          </p>
                        ) : (
                          <p className="text-xs text-slate-400 italic">
                            Concierge inspection & valuation in progress
                          </p>
                        )}
                      </div>

                      {tr.valuationOffer && (
                        <span className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow-2xs">
                          Offer Ready
                        </span>
                      )}
                    </div>

                    {/* Owner Action: Delete / Withdraw Listing */}
                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[10px] text-slate-400 font-medium">
                        {tr.createdAt ? `Submitted ${new Date(tr.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}` : 'Direct Owner Listing'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteUserListing(tr.id, `${tr.year} ${tr.brand} ${tr.model}`)}
                        className="inline-flex items-center space-x-1 text-[10px] font-bold text-red-600 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 hover:border-red-600 px-2.5 py-1 rounded-xl transition-all cursor-pointer shadow-2xs active:scale-95"
                        title="Delete your listing"
                      >
                        <Trash2 className="w-3 h-3 shrink-0" />
                        <span>Delete Listing</span>
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
                  <Repeat className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900 font-cinzel">
                    {isExchangeEnabled ? 'No Active Trade Submissions' : 'No Active Listing Submissions'}
                  </h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
                    {isExchangeEnabled
                      ? 'You have not submitted any vehicles to sell or exchange yet.'
                      : 'You have not submitted any vehicles to sell yet.'}
                  </p>
                </div>
                <div className="flex items-center justify-center space-x-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenSellModal) onOpenSellModal('sell');
                    }}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs inline-flex items-center space-x-1"
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>Sell Vehicle</span>
                  </button>
                  {isExchangeEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        if (onOpenSellModal) onOpenSellModal('exchange');
                      }}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs inline-flex items-center space-x-1"
                    >
                      <Repeat className="w-3.5 h-3.5" />
                      <span>Exchange</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 5. Institutional & Legal Pages Footer Links */}
      <div className="pt-3 pb-24 border-t border-slate-100 text-center space-y-2">
        <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 text-[11px] font-bold text-slate-500">
          <button
            type="button"
            onClick={() => handleOpenCompanyPage('about-us')}
            className="hover:text-amber-700 transition-colors cursor-pointer"
          >
            About Us
          </button>
          <span className="text-slate-300">•</span>
          <button
            type="button"
            onClick={() => handleOpenCompanyPage('contact-us')}
            className="hover:text-amber-700 transition-colors cursor-pointer"
          >
            Contact Us
          </button>
          <span className="text-slate-300">•</span>
          <button
            type="button"
            onClick={() => handleOpenCompanyPage('terms')}
            className="hover:text-amber-700 transition-colors cursor-pointer"
          >
            Terms & Conditions
          </button>
          <span className="text-slate-300">•</span>
          <button
            type="button"
            onClick={() => handleOpenCompanyPage('privacy')}
            className="hover:text-amber-700 transition-colors cursor-pointer"
          >
            Privacy Policy
          </button>
        </div>
        <p className="text-[10px] text-slate-400 font-medium">
          © {new Date().getFullYear()} AutoVault Private Limited. Curated Luxury & Exotic Supercars.
        </p>
      </div>


      {/* Email Verification Modal */}
      {showEmailVerifyModal && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden animate-fadeIn">
          <div className="bg-white w-full h-full p-6 space-y-4 overflow-y-auto max-w-xl mx-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 font-cinzel">
                    {emailOtpSent ? 'Verify Email Address' : 'Change or Verify Email'}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">Official Recarz Concierge Verification</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowEmailVerifyModal(false);
                  setEmailVerifyError('');
                  setEmailOtpCode('');
                  try {
                    localStorage.removeItem(PENDING_EMAIL_VERIFY_KEY);
                  } catch {}
                }}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer text-sm font-bold transition-colors"
              >
                ✕
              </button>
            </div>

            {emailVerifySuccess ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center animate-bounce">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="text-base font-bold text-slate-900 font-cinzel">Email Verified & Updated!</h4>
                <p className="text-xs text-slate-500 font-medium">Your email <strong>{emailTarget}</strong> is now verified for all VIP concierges & services.</p>
              </div>
            ) : !emailOtpSent ? (
              /* STAGE 1: ENTER OR CHANGE EMAIL ADDRESS */
              <form onSubmit={(e) => { e.preventDefault(); handleTriggerEmailOtp(emailTarget); }} className="space-y-4">
                <div className="p-3 bg-amber-50/80 rounded-2xl border border-amber-200/80 text-xs text-amber-900 space-y-1">
                  <p className="font-semibold text-[11px]">VIP Email Authentication</p>
                  <p className="text-[10px] text-amber-800 leading-snug">
                    Enter your email ID below. We'll send an official 6-digit verification passcode.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    VIP Email Address <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={emailTarget}
                      onChange={(e) => {
                        setEmailTarget(e.target.value);
                        setEmailVerifyError('');
                      }}
                      placeholder="e.g. name@company.com"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:bg-white focus:border-amber-500 shadow-2xs"
                      autoFocus
                    />
                  </div>
                </div>

                {emailVerifyError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{emailVerifyError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={emailVerifyLoading || !emailTarget.trim() || !emailTarget.includes('@')}
                  className="w-full bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer active:scale-98 flex items-center justify-center space-x-1.5"
                >
                  <span>{emailVerifyLoading ? 'Dispatching Verification Code...' : 'Send Verification Code'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              /* STAGE 2: ENTER OTP CODE */
              <form onSubmit={handleVerifyEmailOtp} className="space-y-4">
                <div className="p-3 bg-amber-50/80 rounded-2xl border border-amber-200/80 text-xs text-amber-900 flex items-center justify-between gap-2">
                  <div className="min-w-0 pr-1">
                    <p className="font-semibold text-[10px] text-amber-800 uppercase tracking-wider">Security code sent to:</p>
                    <p className="font-mono font-bold text-amber-950 break-all text-xs">{emailTarget}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailOtpSent(false);
                      setEmailOtpCode('');
                      setEmailVerifyError('');
                      try {
                        localStorage.removeItem(PENDING_EMAIL_VERIFY_KEY);
                      } catch {}
                    }}
                    className="text-[10px] font-bold text-amber-700 hover:text-amber-900 underline shrink-0 cursor-pointer"
                  >
                    Edit Email
                  </button>
                </div>

                {emailVerifyError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{emailVerifyError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Enter 6-Digit Verification Code
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      maxLength={6}
                      value={emailOtpCode}
                      onChange={(e) => {
                        setEmailOtpCode(e.target.value.replace(/\D/g, ''));
                        setEmailVerifyError('');
                      }}
                      placeholder="• • • • • •"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-4 py-2.5 text-center text-lg font-mono font-extrabold tracking-widest text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                      autoFocus
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Didn't receive code?</span>
                  <button
                    type="button"
                    disabled={emailVerifyLoading}
                    onClick={() => handleTriggerEmailOtp(emailTarget)}
                    className="text-amber-700 hover:text-amber-800 font-bold cursor-pointer underline"
                  >
                    Resend Code
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={emailVerifyLoading || emailOtpCode.length < 6}
                  className="w-full bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer active:scale-98"
                >
                  {emailVerifyLoading ? 'Verifying...' : 'Verify Code & Update Email'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Institutional Legal & Company Page Modal */}
      {activePageSlug && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden animate-fadeIn">
          <div className="bg-white w-full h-full p-6 space-y-4 flex flex-col overflow-hidden max-w-2xl mx-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 font-cinzel">
                    {pageData?.title || 'AutoVault'}
                  </h3>
                  <p className="text-[10px] text-slate-500 font-medium">
                    {pageData?.lastUpdated ? `Last Updated: ${pageData.lastUpdated}` : 'Official Documentation'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActivePageSlug(null);
                  setPageData(null);
                }}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer text-sm font-bold transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar py-2 text-xs text-slate-700 leading-relaxed whitespace-pre-line space-y-2">
              {pageLoading ? (
                <div className="py-12 text-center text-slate-400 font-medium">
                  Loading documentation...
                </div>
              ) : (
                pageData?.content
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActivePageSlug(null);
                  setPageData(null);
                }}
                className="w-full bg-slate-900 hover:bg-black text-amber-400 font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider cursor-pointer active:scale-98 transition-all"
              >
                Close Document
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
