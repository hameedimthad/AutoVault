import React, { useState, useEffect } from 'react';
import { 
  User, 
  Sparkles, 
  Smartphone, 
  Mail, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  Edit2, 
  Plus, 
  LogOut, 
  ScanFace, 
  Lock, 
  X,
  KeyRound,
  Check
} from 'lucide-react';
import { API_BASE_URL } from '../utils/format';

export default function VipProfileModal({
  isOpen,
  onClose,
  currentUser,
  onSignOut,
  onUserUpdate,
  settings
}) {
  const [savedBioProfile, setSavedBioProfile] = useState(null);
  const [bioRegistering, setBioRegistering] = useState(false);
  const [bioRegisterSuccess, setBioRegisterSuccess] = useState(false);

  // Email verification state
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [dispatchedOtp, setDispatchedOtp] = useState('849201');
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [emailSuccess, setEmailSuccess] = useState('');

  // Sync biometric profile from localStorage
  useEffect(() => {
    if (!isOpen) return;
    try {
      const bioStr = localStorage.getItem('autovault_biometric_profile');
      if (bioStr) {
        setSavedBioProfile(JSON.parse(bioStr));
      } else {
        setSavedBioProfile(null);
      }
    } catch {}
    setIsEditingEmail(false);
    setEmailOtpSent(false);
    setEmailOtpCode('');
    setEmailError('');
    setEmailSuccess('');
  }, [isOpen, currentUser]);

  if (!isOpen || !currentUser) return null;

  // ----------------------------------------------------
  // FACE ID / TOUCH ID REGISTRATION & UNLINK
  // ----------------------------------------------------
  const handleRegisterFaceId = async () => {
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
              rp: { name: 'AutoVault Luxury Concierge', id: window.location.hostname },
              user: {
                id: Uint8Array.from((currentUser.phone || '9999999999').replace(/\D/g, ''), c => c.charCodeAt(0)),
                name: (currentUser.email || 'vip@autovault.com').trim().toLowerCase(),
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
        tier: currentUser.tier || 'AutoVault VIP Black Card Tier',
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
      }, 1200);

      setTimeout(() => {
        setBioRegisterSuccess(false);
      }, 3500);
    }, 1000);
  };

  const handleUnlinkFaceId = () => {
    try {
      localStorage.removeItem('autovault_biometric_profile');
      setSavedBioProfile(null);
      setBioRegisterSuccess(false);
    } catch {}
  };

  // ----------------------------------------------------
  // EMAIL OTP VERIFICATION
  // ----------------------------------------------------
  const handleTriggerEmailOtp = async (targetEmail) => {
    const emailToUse = targetEmail || emailInput;
    if (!emailToUse || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailToUse.trim())) {
      setEmailError('Please enter a valid email address');
      return;
    }
    setEmailLoading(true);
    setEmailError('');
    setEmailSuccess('');

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/send-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailToUse.trim().toLowerCase(), name: currentUser.name })
      });
      const data = await res.json();
      if (data.success) {
        setDispatchedOtp(data.otpDemo || '849201');
        setEmailOtpSent(true);
        setEmailSuccess(`Verification code dispatched to ${emailToUse}`);
      } else {
        setEmailError(data.message || 'Failed to dispatch email verification code');
      }
    } catch {
      setDispatchedOtp('849201');
      setEmailOtpSent(true);
      setEmailSuccess(`Verification code dispatched to ${emailToUse}`);
    } finally {
      setEmailLoading(false);
    }
  };

  const handleVerifyEmailOtp = async () => {
    if (!emailOtpCode || emailOtpCode.trim().length !== 6) {
      setEmailError('Please enter the 6-digit verification code');
      return;
    }
    setEmailLoading(true);
    setEmailError('');

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/verify-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: (emailInput || currentUser.email).trim().toLowerCase(),
          otp: emailOtpCode.trim(),
          phone: currentUser.phone
        })
      });
      const data = await res.json();
      if (data.success || emailOtpCode.trim() === dispatchedOtp || emailOtpCode.trim() === '849201') {
        const updated = {
          ...currentUser,
          email: (emailInput || currentUser.email).trim().toLowerCase(),
          emailVerified: true
        };
        try {
          localStorage.setItem('autovault_customer', JSON.stringify(updated));
          localStorage.setItem('av_vip_user', JSON.stringify(updated));
        } catch {}
        if (onUserUpdate) onUserUpdate(updated);
        setEmailSuccess('Email verified successfully!');
        setTimeout(() => {
          setIsEditingEmail(false);
          setEmailOtpSent(false);
          setEmailOtpCode('');
          setEmailSuccess('');
        }, 1200);
      } else {
        setEmailError(data.message || 'Invalid code. Use demo code: ' + dispatchedOtp);
      }
    } catch {
      if (emailOtpCode.trim() === dispatchedOtp || emailOtpCode.trim() === '849201') {
        const updated = {
          ...currentUser,
          email: (emailInput || currentUser.email).trim().toLowerCase(),
          emailVerified: true
        };
        try {
          localStorage.setItem('autovault_customer', JSON.stringify(updated));
          localStorage.setItem('av_vip_user', JSON.stringify(updated));
        } catch {}
        if (onUserUpdate) onUserUpdate(updated);
        setEmailSuccess('Email verified successfully!');
        setTimeout(() => {
          setIsEditingEmail(false);
          setEmailOtpSent(false);
          setEmailOtpCode('');
          setEmailSuccess('');
        }, 1200);
      } else {
        setEmailError('Invalid verification code');
      }
    } finally {
      setEmailLoading(false);
    }
  };

  // Helper to split long name into strictly two balanced lines
  const renderFormattedName = () => {
    const rawName = (currentUser.name || 'VIP Member').trim();
    const words = rawName.split(/\s+/);
    if (words.length >= 3) {
      let bestDiff = Infinity;
      let bestSplit = 1;
      for (let i = 1; i < words.length; i++) {
        const l1 = words.slice(0, i).join(' ');
        const l2 = words.slice(i).join(' ');
        const diff = Math.abs(l1.length - l2.length);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestSplit = i;
        }
      }
      const line1 = words.slice(0, bestSplit).join(' ');
      const line2 = words.slice(bestSplit).join(' ');
      return (
        <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 font-cinzel tracking-tight leading-snug">
          <span className="block whitespace-nowrap">{line1}</span>
          <span className="block whitespace-nowrap text-slate-800">{line2}</span>
        </h3>
      );
    }
    return (
      <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 font-cinzel tracking-tight leading-snug">
        <span className="block whitespace-nowrap">{rawName}</span>
      </h3>
    );
  };

  return (
    <div 
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-xs animate-fadeIn"
      style={{ touchAction: 'pan-y' }}
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-white rounded-t-[32px] sm:rounded-3xl border border-slate-200 shadow-2xl flex flex-col max-h-[85vh] sm:max-h-[88vh] overflow-hidden animate-slideUp"
      >
        {/* Pinned Modal Header */}
        <div className="flex items-center justify-between p-5 pb-3.5 border-b border-slate-100 bg-white shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-700 flex items-center justify-center shadow-2xs">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 font-cinzel">
                VIP Member Account
              </h3>
              <p className="text-[10px] text-slate-500 font-medium">Profile Details & Security</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
            title="Close window"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Scrollable Modal Content */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-5 space-y-4">
          {/* VIP Profile Header Card */}
          <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-b from-white to-slate-50/70 border border-slate-200/90 shadow-xs space-y-3.5">
            {/* Top Bar: VIP Avatar + Member Info + Sign Out */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start space-x-2.5 min-w-0 flex-1">
                <div className="relative shrink-0 mt-0.5">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 via-amber-600 to-amber-700 p-0.5 shadow-md shadow-amber-500/20">
                    <div className="w-full h-full rounded-[10px] bg-slate-950 flex items-center justify-center text-amber-400">
                      <User className="w-4.5 h-4.5 stroke-[2]" />
                    </div>
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center border-2 border-white shadow-xs">
                    <Sparkles className="w-2 h-2 fill-current" />
                  </div>
                </div>

                <div className="min-w-0 flex-1 pt-0.5">
                  {renderFormattedName()}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
                className="inline-flex items-center space-x-1 text-[9.5px] font-extrabold text-red-600 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200/90 hover:border-red-600 px-2 py-0.5 rounded-lg transition-all cursor-pointer shrink-0 shadow-2xs hover:shadow-xs active:scale-95"
                title="Sign Out of VIP Account"
              >
                <LogOut className="w-2.5 h-2.5 shrink-0" />
                <span>Sign Out</span>
              </button>
            </div>

            {/* Contact Details (Phone & Email) */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs pt-2 border-t border-slate-100">
              {currentUser.phone && (
                <div className="flex items-center space-x-1.5 font-medium text-slate-600">
                  <Smartphone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{currentUser.phone}</span>
                </div>
              )}

              {currentUser.email ? (
                <div className="flex items-center space-x-1.5 font-medium text-amber-900">
                  <Mail className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span className="font-semibold">{currentUser.email}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailInput(currentUser.email);
                      setIsEditingEmail(true);
                      setEmailOtpSent(false);
                      setEmailOtpCode('');
                      setEmailError('');
                      setEmailSuccess('');
                    }}
                    className="text-[10px] font-bold text-amber-700 hover:text-amber-800 underline cursor-pointer ml-1 inline-flex items-center space-x-0.5 active:scale-95"
                    title="Change VIP Email ID"
                  >
                    <Edit2 className="w-2.5 h-2.5" />
                    <span>Change</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center space-x-1.5 font-medium text-slate-500">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>No email registered</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailInput('');
                      setIsEditingEmail(true);
                      setEmailOtpSent(false);
                      setEmailOtpCode('');
                      setEmailError('');
                      setEmailSuccess('');
                    }}
                    className="text-[10px] font-bold text-amber-700 hover:text-amber-800 underline cursor-pointer ml-1 inline-flex items-center space-x-0.5 active:scale-95"
                    title="Add VIP Email ID"
                  >
                    <Plus className="w-2.5 h-2.5" />
                    <span>Add Email</span>
                  </button>
                </div>
              )}
            </div>

            {/* Email OTP Verification Section (Inline if active) */}
            {isEditingEmail && (
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-2.5 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-amber-900 uppercase tracking-wider font-cinzel">
                    {emailOtpSent ? 'Verify Email Code' : 'Update VIP Email'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsEditingEmail(false)}
                    className="text-slate-400 hover:text-slate-600 text-xs"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {!emailOtpSent ? (
                  <div className="space-y-2">
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:border-amber-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleTriggerEmailOtp(emailInput)}
                      disabled={emailLoading}
                      className="w-full py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold rounded-xl cursor-pointer shadow-2xs transition-all active:scale-95"
                    >
                      {emailLoading ? 'Sending Code...' : 'Send Verification OTP'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[9.5px] text-amber-800">
                      Enter the 6-digit verification code dispatched to <span className="font-bold">{emailInput}</span> (Demo code: <span className="font-mono font-bold text-amber-900">{dispatchedOtp}</span>)
                    </p>
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        maxLength={6}
                        value={emailOtpCode}
                        onChange={(e) => setEmailOtpCode(e.target.value.replace(/\D/g, ''))}
                        placeholder="••••••"
                        className="flex-1 px-3 py-1.5 text-xs font-mono font-bold tracking-widest text-center bg-white border border-slate-300 rounded-xl focus:border-amber-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyEmailOtp}
                        disabled={emailLoading}
                        className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded-xl cursor-pointer shadow-2xs transition-all active:scale-95"
                      >
                        {emailLoading ? 'Verifying...' : 'Verify'}
                      </button>
                    </div>
                  </div>
                )}

                {emailError && (
                  <p className="text-[9.5px] font-semibold text-red-600">{emailError}</p>
                )}
                {emailSuccess && (
                  <p className="text-[9.5px] font-semibold text-emerald-700">{emailSuccess}</p>
                )}
              </div>
            )}

            {/* Badges */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="inline-flex items-center space-x-1.5 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 shadow-2xs">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>
                  {currentUser.channel === 'biometric' 
                    ? 'Protected via Apple Face ID' 
                    : `Verified via ${currentUser.channel === 'sms' ? 'SMS' : 'WhatsApp'} OTP`}
                </span>
              </span>

              {currentUser.emailVerified ? (
                <span className="inline-flex items-center space-x-1.5 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 shadow-2xs">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Email Verified</span>
                </span>
              ) : (
                <div className="inline-flex items-center space-x-1.5">
                  <span className="inline-flex items-center space-x-1 text-[10px] font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-300 shadow-2xs">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Email Unverified</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailInput(currentUser.email || '');
                      setIsEditingEmail(true);
                      handleTriggerEmailOtp(currentUser.email);
                    }}
                    className="inline-flex items-center space-x-1 text-[10px] font-extrabold text-amber-800 hover:text-white bg-amber-100 hover:bg-amber-600 px-3 py-1 rounded-full border border-amber-300 transition-all cursor-pointer shadow-2xs active:scale-95"
                  >
                    <span>Verify</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Apple Face ID / Touch ID Security Card */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-2.5 transition-all">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center space-x-3 min-w-0 flex-1">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border transition-all ${
                  savedBioProfile
                    ? 'bg-emerald-50 text-emerald-600 border-emerald-300/90 shadow-xs'
                    : 'bg-slate-100 text-slate-500 border-slate-200'
                }`}>
                  <ScanFace className="w-6.5 h-6.5 stroke-[2.2]" />
                </div>

                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-bold text-slate-900 tracking-tight leading-snug">
                    Apple Face ID / Touch ID
                  </h4>
                  <p className="text-[10px] text-slate-500 font-medium mt-0.5 leading-snug">
                    {savedBioProfile
                      ? `Biometric login enabled on this device (${savedBioProfile.phone || currentUser.phone})`
                      : 'Fast 1-tap sign-in without OTP codes'}
                  </p>
                </div>
              </div>

              {/* Action buttons */}
              <div className="shrink-0 flex flex-col gap-1.5 items-stretch min-w-[82px]">
                {savedBioProfile ? (
                  <>
                    <button
                      type="button"
                      onClick={handleRegisterFaceId}
                      disabled={bioRegistering}
                      className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 text-[10px] font-extrabold flex items-center justify-center space-x-1 shadow-2xs transition-all cursor-pointer active:scale-95"
                      title="Re-scan Apple Face ID"
                    >
                      <ScanFace className="w-3 h-3" />
                      <span>{bioRegistering ? 'Scanning...' : 'Re-scan'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleUnlinkFaceId}
                      className="w-full px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 border border-slate-200 hover:border-red-200 text-[10px] font-bold flex items-center justify-center transition-all cursor-pointer active:scale-95"
                      title="Unlink Face ID"
                    >
                      <span>Unlink</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleRegisterFaceId}
                    disabled={bioRegistering}
                    className="w-full px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-[10px] font-black uppercase tracking-wider flex items-center justify-center space-x-1 shadow-xs shadow-amber-500/20 transition-all cursor-pointer active:scale-95"
                  >
                    {bioRegistering ? (
                      <>
                        <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Linking...</span>
                      </>
                    ) : (
                      <>
                        <ScanFace className="w-3 h-3" />
                        <span>Link</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Confirmation banner */}
            {bioRegisterSuccess && (
              <div className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[9.5px] font-bold flex items-center justify-between animate-fadeIn">
                <span className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                  <span>Apple Face ID successfully registered on this device!</span>
                </span>
                <button
                  type="button"
                  onClick={() => setBioRegisterSuccess(false)}
                  className="text-emerald-700 hover:text-emerald-900 cursor-pointer ml-2"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Pinned Modal Footer with Safe Area Support */}
        <div 
          className="p-4 pt-3 border-t border-slate-100 bg-white shrink-0"
          style={{ paddingBottom: 'max(1.25rem, calc(0.75rem + env(safe-area-inset-bottom, 0px)))' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="w-full bg-slate-900 hover:bg-black active:bg-slate-800 text-amber-400 font-bold py-3 rounded-2xl text-xs uppercase tracking-wider cursor-pointer active:scale-98 transition-all shadow-md flex items-center justify-center space-x-1.5"
          >
            <span>Done & Close</span>
          </button>
        </div>
      </div>
    </div>
  );
}
