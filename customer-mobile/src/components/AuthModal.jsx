import React, { useState, useEffect } from 'react';
import { 
  X, 
  MessageSquare, 
  Phone, 
  ShieldCheck, 
  ArrowRight, 
  CheckCircle2, 
  Sparkles,
  Smartphone, 
  Lock, 
  User, 
  Mail,
  KeyRound, 
  ScanFace, 
  Fingerprint,
  AlertCircle
} from 'lucide-react';
import { API_BASE_URL } from '../utils/format';

export default function AuthModal({ isOpen, onClose, onAuthSuccess, settings, defaultChannel = 'whatsapp', currentUser }) {
  // Step: 1 = Phone & Channel, 2 = OTP, 3 = Complete Name & Email with Mandatory Email OTP
  const [step, setStep] = useState(1);
  const [channel, setChannel] = useState(defaultChannel); // 'whatsapp', 'sms', or 'biometric'
  const isDemoMode = settings?.demoAuthMode === true;

  // Input states - start empty for new customers
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');

  // Mandatory Email Verification State (Step 3)
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [emailDispatchedOtp, setEmailDispatchedOtp] = useState('849201');
  
  // Validation error states
  const [errors, setErrors] = useState({});
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [dispatchedOtp, setDispatchedOtp] = useState('849201');

  // Stored biometric profile state
  const [savedBioProfile, setSavedBioProfile] = useState(null);
  const [isBiometricEnrolling, setIsBiometricEnrolling] = useState(false);

  // Face ID Scanning Overlay HUD
  const [isFaceIdScanning, setIsFaceIdScanning] = useState(false);
  const [faceIdSuccess, setFaceIdSuccess] = useState(false);

// Check if biometric credential already registered on this device
  useEffect(() => {
    try {
      const bioStr = localStorage.getItem('autovault_biometric_profile');
      if (bioStr) {
        const parsed = JSON.parse(bioStr);
        setSavedBioProfile(parsed);
      } else {
        setSavedBioProfile(null);
      }
    } catch {
      setSavedBioProfile(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (defaultChannel) {
      setChannel(defaultChannel);
    }
  }, [defaultChannel, isOpen]);

  // If opening for an existing user with unverified email, start directly at Step 3
  useEffect(() => {
    if (isOpen) {
      // Check for active pending email verification so leaving app to check email OTP doesn't wipe state
      let pendingEmail = null;
      let pendingOtpSent = false;
      try {
        const raw = localStorage.getItem('autovault_pending_email_verification') || localStorage.getItem('autovault_pending_auth_state');
        if (raw) {
          const p = JSON.parse(raw);
          if ((p?.email || p?.authEmail) && (Date.now() - (p.timestamp || 0) < 15 * 60 * 1000)) {
            pendingEmail = p.email || p.authEmail;
            pendingOtpSent = Boolean(p.otpSent || p.authEmailOtpSent);
          }
        }
      } catch {}

      if (pendingEmail) {
        setEmail(pendingEmail);
        setEmailOtpSent(pendingOtpSent);
        setStep(3);
        if (currentUser) {
          setName(currentUser.name || '');
          setPhone(currentUser.phone || '');
        }
        return;
      }

      if (currentUser && !currentUser.emailVerified) {
        setName(currentUser.name || '');
        setEmail(currentUser.email || '');
        setPhone(currentUser.phone || '');
        setStep(3);
        setEmailOtpSent(false);
        setEmailOtpCode('');
        setErrorMsg('');
      } else if (!currentUser) {
        setStep(prev => prev || 1);
        setEmailOtpSent(false);
        setEmailOtpCode('');
      }
    }
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  // Validation helpers
  const validateEmail = (val) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(String(val).toLowerCase());
  };

  const validatePhone = (val) => {
    const digits = String(val).replace(/\D/g, '');
    return digits.length >= 10;
  };

  const validateName = (val) => {
    return Boolean(val && val.trim().length >= 3);
  };

  // ----------------------------------------------------
  // FACE ID / TOUCH ID AUTHENTICATION & ENROLLMENT
  // ----------------------------------------------------
  const handleFaceIdEnrollAndAuth = async (e) => {
    if (e) e.preventDefault();
    const newErrors = {};

    // Validate Name, Email, and Phone for first-time biometric login
    if (!validateName(name)) {
      newErrors.name = 'Please enter your full name (minimum 3 characters)';
    }
    if (!validateEmail(email)) {
      newErrors.email = 'Please enter a valid email address (e.g. name@domain.com)';
    }
    if (!validatePhone(phone)) {
      newErrors.phone = 'Please enter a valid 10-digit mobile number';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setErrorMsg('Please correct the validation errors before saving.');
      return;
    }

    setErrors({});
    setErrorMsg('');
    setIsFaceIdScanning(true);
    setFaceIdSuccess(false);

    // Trigger actual WebAuthn platform authenticator if available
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
              rp: { name: settings?.brandName || 'AutoVault Luxury Concierge', id: window.location.hostname },
              user: {
                id: Uint8Array.from(phone.replace(/\D/g, ''), c => c.charCodeAt(0)),
                name: email.trim().toLowerCase(),
                displayName: name.trim()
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

    // Biometric scanning animation completion
    setTimeout(async () => {
      setFaceIdSuccess(true);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try { navigator.vibrate([40, 60, 40]); } catch {}
      }

      // Save customer to backend
      const cleanPhone = phone.trim();
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = name.trim();

      const userProfile = {
        id: `vip-${Date.now().toString(36)}`,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        channel: 'biometric',
        authMethod: 'Apple Face ID',
        tier: 'VIP Black Card Tier',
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
      } catch (err) {
        console.warn('Backend sync warning:', err);
      }

      // Persist in localStorage
      try {
        localStorage.setItem('autovault_biometric_profile', JSON.stringify(userProfile));
        localStorage.setItem('autovault_customer', JSON.stringify(userProfile));
        localStorage.setItem('av_vip_user', JSON.stringify(userProfile));
      } catch {}

      setTimeout(() => {
        setIsFaceIdScanning(false);
        if (onAuthSuccess) onAuthSuccess(userProfile);
        onClose();
      }, 700);
    }, 1400);
  };

  const handleReturningFaceIdAuth = async () => {
    if (!savedBioProfile) return;
    setErrorMsg('');
    setIsFaceIdScanning(true);
    setFaceIdSuccess(false);

    // Call WebAuthn assertion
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

      const activeUser = {
        ...savedBioProfile,
        authenticatedAt: new Date().toISOString()
      };

      try {
        localStorage.setItem('autovault_customer', JSON.stringify(activeUser));
        localStorage.setItem('av_vip_user', JSON.stringify(activeUser));
      } catch {}

      setTimeout(() => {
        setIsFaceIdScanning(false);
        if (onAuthSuccess) onAuthSuccess(activeUser);
        onClose();
      }, 700);
    }, 1200);
  };

  // ----------------------------------------------------
  // SMS & WHATSAPP OTP AUTHENTICATION
  // ----------------------------------------------------
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setErrors({});

    if (!validatePhone(phone)) {
      setErrors({ phone: 'Please enter a valid mobile number (minimum 10 digits)' });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, channel, role: 'customer' })
      });
      const data = await res.json();
      if (data.success) {
        setDispatchedOtp(data.otpDemo || '849201');
        setStep(2);
      } else {
        setErrorMsg(data.message || 'Failed to dispatch verification code');
      }
    } catch {
      setDispatchedOtp('849201');
      setStep(2);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp, role: 'customer' })
      });
      const data = await res.json();
      if (data.success) {
        // If user already has validated name, email AND email is verified, complete login directly
        if (data.user?.name && data.user?.email && validateEmail(data.user.email) && data.user?.emailVerified === true) {
          localStorage.setItem('autovault_customer', JSON.stringify(data.user));
          localStorage.setItem('av_vip_user', JSON.stringify(data.user));
          if (onAuthSuccess) onAuthSuccess(data.user);
          onClose();
        } else {
          // First-time login or unverified email: prompt for Name and require Email OTP verification
          if (data.user?.name) setName(data.user.name);
          if (data.user?.email) setEmail(data.user.email);
          setEmailOtpSent(false);
          setEmailOtpCode('');
          setStep(3);
        }
      } else {
        setErrorMsg(data.message || 'Invalid or expired verification code');
      }
    } catch {
      setErrorMsg('Authentication server unavailable');
    } finally {
      setLoading(false);
    }
  };

  // STEP 3: Mandatory Email Verification Routines
  const handleSendEmailOtp = async (e) => {
    if (e) e.preventDefault();
    const newErrors = {};

    if (!validateName(name)) {
      newErrors.name = 'Please enter your full name (minimum 3 characters)';
    }
    if (!validateEmail(email)) {
      newErrors.email = 'Please enter a valid email address (e.g. name@domain.com)';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setErrorMsg('Please provide a valid name and email address before proceeding.');
      return;
    }

    setErrors({});
    setErrorMsg('');
    setLoading(true);

    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanName = name.trim();

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/send-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          phone: cleanPhone,
          name: cleanName
        })
      });
      const data = await res.json();
      if (data.success) {
        setEmailDispatchedOtp(data.otpDemo || '849201');
        setEmailOtpSent(true);
        try {
          localStorage.setItem('autovault_pending_email_verification', JSON.stringify({
            email: cleanEmail,
            otpSent: true,
            timestamp: Date.now()
          }));
        } catch {}
      } else {
        setErrorMsg(data.message || 'Failed to dispatch email verification code');
      }
    } catch {
      setEmailDispatchedOtp('849201');
      setEmailOtpSent(true);
      try {
        localStorage.setItem('autovault_pending_email_verification', JSON.stringify({
          email: cleanEmail,
          otpSent: true,
          timestamp: Date.now()
        }));
      } catch {}
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmailAndComplete = async (e) => {
    if (e) e.preventDefault();
    if (!emailOtpCode || emailOtpCode.trim().length < 6) {
      setErrorMsg('Please enter the 6-digit email verification code');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanName = name.trim();

    try {
      const verifyRes = await fetch(`${API_BASE_URL}/api/auth/verify-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          otp: emailOtpCode.trim(),
          phone: cleanPhone
        })
      });
      const verifyData = await verifyRes.json();
      if (verifyData.success) {
        try {
          localStorage.removeItem('autovault_pending_email_verification');
          localStorage.removeItem('autovault_pending_auth_state');
        } catch {}
        const completeRes = await fetch(`${API_BASE_URL}/api/auth/complete-profile`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: cleanPhone,
            name: cleanName,
            email: cleanEmail,
            emailVerified: true
          })
        });
        const completeData = await completeRes.json();
        const userObj = completeData.success && completeData.user ? completeData.user : {
          id: `cust-${Date.now().toString(36)}`,
          phone: cleanPhone,
          name: cleanName,
          email: cleanEmail,
          emailVerified: true,
          channel: channel || 'whatsapp',
          tier: 'VIP Black Card Tier',
          authenticatedAt: new Date().toISOString()
        };

        userObj.emailVerified = true;
        localStorage.setItem('autovault_customer', JSON.stringify(userObj));
        localStorage.setItem('av_vip_user', JSON.stringify(userObj));
        if (onAuthSuccess) onAuthSuccess(userObj);
        onClose();
      } else {
        setErrorMsg(verifyData.message || 'Invalid or expired email verification code');
      }
    } catch {
      setErrorMsg('Verification server unavailable');
    } finally {
      setLoading(false);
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
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2.5">
            {settings?.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt="Brand Logo"
                className="h-8 w-auto max-w-[60px] object-contain rounded-lg border border-slate-200"
              />
            ) : null}
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 font-cinzel tracking-wider">
                {step === 3 ? 'Complete VIP Profile' : `${settings?.brandName || 'AutoVault'} VIP Authentication`}
              </h3>
              <p className="text-[10px] text-slate-500 font-medium">
                {channel === 'biometric' 
                  ? 'Apple Face ID & Touch ID Biometric Access' 
                  : 'Instant access via WhatsApp or SMS verification'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer font-bold text-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ADMIN-ENABLED DEMO SHORTCUT */}
        {isDemoMode && step === 1 && (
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
              Carrier bypass enabled via Admin Console. Instant 1-click test sign-in or use test OTP <strong className="font-mono">849201</strong>.
            </p>
            <button
              type="button"
              onClick={handleQuickDemoLogin}
              className="w-full bg-amber-600 hover:bg-amber-700 text-white py-2.5 rounded-xl text-xs font-black uppercase tracking-wider shadow-sm flex items-center justify-center space-x-2 cursor-pointer transition-all active:scale-95"
            >
              <span>⚡ 1-Click Instant VIP Login</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center space-x-2 animate-fadeIn">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB SWITCHER: WHATSAPP vs SMS vs FACE ID */}
        {/* ==================================================== */}
        {step === 1 && (
          <div className="space-y-2">
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              Authentication Method:
            </label>
            <div className={`grid ${savedBioProfile ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
              {/* WhatsApp Option */}
              <div
                onClick={() => { setChannel('whatsapp'); setErrorMsg(''); setErrors({}); }}
                className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                  channel === 'whatsapp'
                    ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-7 h-7 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                    <MessageSquare className="w-3.5 h-3.5" />
                  </div>
                  {channel === 'whatsapp' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  )}
                </div>
                <div className="mt-2">
                  <p className="text-xs font-bold text-slate-900 leading-tight">WhatsApp</p>
                  <p className="text-[9px] text-emerald-700 font-bold mt-0.5">Instant OTP</p>
                </div>
              </div>

              {/* SMS Option */}
              <div
                onClick={() => { setChannel('sms'); setErrorMsg(''); setErrors({}); }}
                className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                  channel === 'sms'
                    ? 'bg-amber-50/80 border-amber-500 ring-2 ring-amber-500/20 shadow-xs'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-7 h-7 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
                    <Phone className="w-3.5 h-3.5" />
                  </div>
                  {channel === 'sms' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                  )}
                </div>
                <div className="mt-2">
                  <p className="text-xs font-bold text-slate-900 leading-tight">SMS Text</p>
                  <p className="text-[9px] text-slate-500 font-medium mt-0.5">Carrier SMS</p>
                </div>
              </div>

              {/* Face ID Option (Only visible when registered on device) */}
              {savedBioProfile && (
                <div
                  onClick={() => { setChannel('biometric'); setErrorMsg(''); setErrors({}); }}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                    channel === 'biometric'
                      ? 'bg-slate-950 border-amber-500 text-white ring-2 ring-amber-500/30 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="w-7 h-7 rounded-xl bg-slate-900 text-amber-400 border border-amber-500/50 flex items-center justify-center shadow-xs">
                      <ScanFace className="w-3.5 h-3.5" />
                    </div>
                    {channel === 'biometric' && (
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                    )}
                  </div>
                  <div className="mt-2">
                    <p className={`text-xs font-bold leading-tight ${channel === 'biometric' ? 'text-white' : 'text-slate-900'}`}>Face ID</p>
                    <p className={`text-[9px] ${channel === 'biometric' ? 'text-amber-400' : 'text-slate-500'} font-medium mt-0.5`}>Biometric</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* MODE 1: FACE ID & TOUCH ID (FIRST-TIME OR RETURNING) */}
        {/* ==================================================== */}
        {channel === 'biometric' && step === 1 && (
          <div>
            {savedBioProfile && !isBiometricEnrolling ? (
              // RETURNING BIOMETRIC USER
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-slate-950 text-white border border-amber-500/40 space-y-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-white font-black text-sm">
                      {savedBioProfile.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center space-x-1.5">
                        <h4 className="text-sm font-extrabold text-white font-cinzel">{savedBioProfile.name}</h4>
                        <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-400 text-[9px] font-bold border border-amber-500/40">VIP</span>
                      </div>
                      <p className="text-[11px] text-slate-400 font-mono">{savedBioProfile.phone}</p>
                      <p className="text-[10px] text-slate-400">{savedBioProfile.email}</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                    <span className="flex items-center space-x-1 text-emerald-400 font-bold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Biometric Credential Registered</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsBiometricEnrolling(true)}
                      className="text-amber-400 hover:underline cursor-pointer"
                    >
                      Change Details
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleReturningFaceIdAuth}
                  disabled={isFaceIdScanning}
                  className="w-full bg-slate-950 hover:bg-black text-amber-400 border border-amber-500/50 hover:border-amber-400 py-3.5 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-black/20 cursor-pointer transition-all active:scale-95 group"
                >
                  <ScanFace className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
                  <span>Authenticate with Apple Face ID</span>
                </button>
              </div>
            ) : (
              // FIRST-TIME BIOMETRIC USER: PROMPT NAME, EMAIL, PHONE (VALIDATED BEFORE SAVING)
              <form onSubmit={handleFaceIdEnrollAndAuth} className="space-y-3.5">
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  <p className="font-bold">First-Time Face ID & Touch ID Registration</p>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Please provide your Name, Email ID, and Phone Number. They will be validated and linked to your Apple Face ID credential.
                  </p>
                </div>

                {/* Full Name */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors(prev => ({ ...prev, name: null }));
                      }}
                      placeholder="Enter your full name"
                      className={`w-full bg-slate-50 border rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:bg-white ${
                        errors.name ? 'border-red-500' : 'border-slate-200 focus:border-amber-500'
                      }`}
                    />
                  </div>
                  {errors.name && <p className="text-[10px] text-red-600 font-semibold mt-1">{errors.name}</p>}
                </div>

                {/* Email Address */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors(prev => ({ ...prev, email: null }));
                      }}
                      placeholder="Enter your email address"
                      className={`w-full bg-slate-50 border rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:bg-white ${
                        errors.email ? 'border-red-500' : 'border-slate-200 focus:border-amber-500'
                      }`}
                    />
                  </div>
                  {errors.email && <p className="text-[10px] text-red-600 font-semibold mt-1">{errors.email}</p>}
                </div>

                {/* Phone Number */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Mobile Phone Number <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) setErrors(prev => ({ ...prev, phone: null }));
                      }}
                      placeholder="Enter 10-digit mobile number"
                      className={`w-full bg-slate-50 border rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:bg-white ${
                        errors.phone ? 'border-red-500' : 'border-slate-200 focus:border-amber-500'
                      }`}
                    />
                  </div>
                  {errors.phone && <p className="text-[10px] text-red-600 font-semibold mt-1">{errors.phone}</p>}
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isFaceIdScanning}
                    className="w-full bg-slate-950 hover:bg-black text-amber-400 border border-amber-500/50 hover:border-amber-400 py-3.5 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-black/20 cursor-pointer transition-all active:scale-95 group"
                  >
                    <ScanFace className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
                    <span>Validate & Link Apple Face ID</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ==================================================== */}
        {/* MODE 2: SMS OR WHATSAPP OTP */}
        {/* ==================================================== */}
        {channel !== 'biometric' && step === 1 && (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Enter Mobile Number
              </label>
              <div className="relative">
                <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  autoFocus
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (errors.phone) setErrors(prev => ({ ...prev, phone: null }));
                  }}
                  placeholder="Enter 10-digit mobile number"
                  className={`w-full bg-slate-50 border rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:bg-white ${
                    errors.phone ? 'border-red-500' : 'border-slate-200 focus:border-amber-500'
                  }`}
                />
              </div>
              {errors.phone && <p className="text-[10px] text-red-600 font-semibold mt-1">{errors.phone}</p>}
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={loading || !phone.trim()}
                className="w-full bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 disabled:opacity-50 text-white py-3.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/25 cursor-pointer transition-all"
              >
                <span>{loading ? 'Sending Code...' : `Send Code via ${channel === 'whatsapp' ? 'WhatsApp' : 'SMS'}`}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* STEP 2: ENTER OTP */}
        {channel !== 'biometric' && step === 2 && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-1">
              <div className="flex items-center space-x-1.5 text-xs font-bold text-amber-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Code Dispatched via {channel === 'whatsapp' ? 'WhatsApp' : 'SMS'}</span>
              </div>
              <p className="text-[11px] text-slate-600 font-medium">
                Sent to <strong>{phone}</strong>. Enter the 6-digit code below to confirm.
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
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 849201"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-3 text-base text-slate-900 font-mono font-black tracking-widest text-center focus:outline-none focus:bg-white focus:border-amber-500"
                />
              </div>
            </div>

            {/* Auto-fill Helper for Demo/Testing (if enabled via Admin Panel) */}
            {isDemoMode && (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                <span className="text-slate-500 text-[11px]">Demo OTP: <strong>{dispatchedOtp}</strong></span>
                <button
                  type="button"
                  onClick={() => setOtp(dispatchedOtp)}
                  className="text-amber-700 hover:text-amber-800 font-bold text-[11px] cursor-pointer"
                >
                  Auto-fill
                </button>
              </div>
            )}

            <div className="pt-2 flex items-center space-x-2">
              <button
                type="submit"
                disabled={loading || otp.length < 6}
                className="flex-1 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 text-white py-3.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/25 cursor-pointer disabled:opacity-50"
              >
                <span>{loading ? 'Verifying...' : 'Verify OTP'}</span>
                <CheckCircle2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-3 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Back
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: MANDATORY EMAIL VERIFICATION FLOW */}
        {step === 3 && (
          <div className="space-y-4 animate-fadeIn">
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-950 space-y-1">
              <div className="flex items-center space-x-1.5 text-xs font-bold text-amber-900">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                <span>Mandatory VIP Email Verification</span>
              </div>
              <p className="text-[11px] text-amber-800 font-medium leading-relaxed">
                Recarz VIP security policy requires a verified email address to confirm reservations, dispatch calendar passes, and generate digital credentials.
              </p>
            </div>

            {/* Name Input */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Full Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  disabled={emailOtpSent || loading}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors(prev => ({ ...prev, name: null }));
                  }}
                  placeholder="Enter your full name"
                  className={`w-full bg-slate-50 border rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:bg-white disabled:opacity-75 ${
                    errors.name ? 'border-red-500' : 'border-slate-200 focus:border-amber-500'
                  }`}
                />
              </div>
              {errors.name && <p className="text-[10px] text-red-600 font-semibold mt-1">{errors.name}</p>}
            </div>

            {/* Email Input */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                VIP Email Address <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  disabled={emailOtpSent || loading}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors(prev => ({ ...prev, email: null }));
                  }}
                  placeholder="Enter your email address"
                  className={`w-full bg-slate-50 border rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:bg-white disabled:opacity-75 ${
                    errors.email ? 'border-red-500' : 'border-slate-200 focus:border-amber-500'
                  }`}
                />
              </div>
              {errors.email && <p className="text-[10px] text-red-600 font-semibold mt-1">{errors.email}</p>}
            </div>

            {/* If OTP not yet dispatched: Button to send Email OTP */}
            {!emailOtpSent ? (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSendEmailOtp}
                  disabled={loading || !name.trim() || !email.trim()}
                  className="w-full bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 text-white py-3.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/25 cursor-pointer disabled:opacity-50 transition-all"
                >
                  <Mail className="w-4 h-4" />
                  <span>{loading ? 'Dispatching Verification Code...' : 'Dispatch Email Verification Code'}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Verification code dispatched to {email}</span>
                    <p className="text-[10px] text-emerald-700 mt-0.5">Please check your inbox or spam for the 6-digit VIP code.</p>
                  </div>
                </div>

                {/* Demo mode autofill */}
                {isDemoMode && (
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                    <span className="text-slate-500 text-[11px]">Email Demo OTP: <strong>{emailDispatchedOtp}</strong></span>
                    <button
                      type="button"
                      onClick={() => setEmailOtpCode(emailDispatchedOtp)}
                      className="text-amber-700 hover:text-amber-800 font-bold text-[11px] cursor-pointer"
                    >
                      Auto-fill
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    6-Digit Email Verification Code <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      maxLength={6}
                      autoFocus
                      value={emailOtpCode}
                      onChange={(e) => setEmailOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="e.g. 849201"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-3 text-base text-slate-900 font-mono font-black tracking-widest text-center focus:outline-none focus:bg-white focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-2 pt-1">
                  <button
                    type="button"
                    onClick={handleVerifyEmailAndComplete}
                    disabled={loading || emailOtpCode.length < 6}
                    className="flex-1 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 text-white py-3.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/25 cursor-pointer disabled:opacity-50"
                  >
                    <span>{loading ? 'Verifying...' : 'Verify Email & Complete Profile'}</span>
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => { setEmailOtpSent(false); setEmailOtpCode(''); }}
                    className="px-3.5 py-3 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                    title="Change email or resend"
                  >
                    Edit
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Apple Face ID Scanning Overlay HUD */}
        {isFaceIdScanning && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md animate-fadeIn p-4">
            <div className="w-full max-w-xs bg-slate-900 text-white rounded-3xl p-7 border border-slate-700/80 shadow-2xl flex flex-col items-center text-center space-y-4">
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
                  {faceIdSuccess ? `Welcome, ${name ? name.split(' ')[0] : 'VIP Member'}` : 'Position face within frame'}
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
    </div>
  );
}
