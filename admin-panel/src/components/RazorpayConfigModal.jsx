import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  X, 
  ShieldCheck, 
  Zap, 
  Check, 
  Copy, 
  ExternalLink, 
  Eye, 
  EyeOff, 
  AlertCircle,
  Clock,
  Sparkles,
  DollarSign,
  Radio,
  CheckCircle2,
  Lock
} from 'lucide-react';
import { API_BASE_URL } from '../utils/format';

export default function RazorpayConfigModal({ isOpen, onClose, onSettingsUpdated }) {
  const [keyId, setKeyId] = useState('rzp_test_AutoVaultOnlineListing');
  const [keySecret, setKeySecret] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [mode, setMode] = useState('test');
  const [onlineListingFee, setOnlineListingFee] = useState(2999);
  const [onlineListingDurationDays, setOnlineListingDurationDays] = useState(30);
  const [enableOnlineSales, setEnableOnlineSales] = useState(true);
  const [autoPublish, setAutoPublish] = useState(false);

  const [showSecret, setShowSecret] = useState(false);
  const [showWebhookSecret, setShowWebhookSecret] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedWebhookUrl, setCopiedWebhookUrl] = useState(false);

  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Fetch current platform settings on mount / open
  useEffect(() => {
    if (!isOpen) return;

    const fetchConfig = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/settings`);
        const json = await res.json();
        if (json.success && json.data) {
          const s = json.data;
          if (s.razorpayKeyId) setKeyId(s.razorpayKeyId);
          if (s.razorpayKeySecret !== undefined) setKeySecret(s.razorpayKeySecret);
          if (s.razorpayWebhookSecret !== undefined) setWebhookSecret(s.razorpayWebhookSecret);
          if (s.razorpayMode) setMode(s.razorpayMode);
          if (s.onlineListingFee !== undefined) setOnlineListingFee(Number(s.onlineListingFee));
          if (s.onlineListingDurationDays !== undefined) setOnlineListingDurationDays(Number(s.onlineListingDurationDays));
          if (s.enableOnlineSales !== undefined) setEnableOnlineSales(Boolean(s.enableOnlineSales));
          if (s.onlineListingAutoPublish !== undefined) setAutoPublish(Boolean(s.onlineListingAutoPublish));
        }
      } catch (err) {
        console.error('Failed to load Razorpay settings:', err);
      }
    };

    fetchConfig();
    setTestResult(null);
    setSaveSuccess(false);
  }, [isOpen]);

  if (!isOpen) return null;

  const webhookUrl = `${API_BASE_URL}/api/online-listings/razorpay-webhook`;

  const handleCopy = (text, type) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      if (type === 'key') {
        setCopiedKey(true);
        setTimeout(() => setCopiedKey(false), 2000);
      } else if (type === 'webhook') {
        setCopiedWebhookUrl(true);
        setTimeout(() => setCopiedWebhookUrl(false), 2000);
      }
    }
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/settings/test-razorpay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keyId,
          keySecret,
          mode
        })
      });
      const data = await res.json();
      setTestResult(data);
    } catch (err) {
      setTestResult({
        success: false,
        message: 'Network error connecting to test server.'
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = async (e) => {
    e?.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      const payload = {
        razorpayKeyId: keyId,
        razorpayKeySecret: keySecret,
        razorpayWebhookSecret: webhookSecret,
        razorpayMode: mode,
        onlineListingFee: Number(onlineListingFee) || 2999,
        onlineListingDurationDays: Number(onlineListingDurationDays) || 30,
        enableOnlineSales,
        onlineListingAutoPublish: autoPublish
      };

      const res = await fetch(`${API_BASE_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (data.success) {
        setSaveSuccess(true);
        if (onSettingsUpdated) {
          onSettingsUpdated(data.data);
        }
        setTimeout(() => {
          setSaveSuccess(false);
          onClose();
        }, 1200);
      } else {
        alert(data.message || 'Failed to save Razorpay settings');
      }
    } catch (err) {
      console.error('Error saving settings:', err);
      alert('Network error while saving settings');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div 
        className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header: Razorpay & Luxury Theme */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-500/30 text-white font-black">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold font-cinzel text-white">
                  Razorpay Payment Gateway
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  Online Listings
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Configure Razorpay checkout API keys, listing charges & payment verification
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-slate-800 text-xs">
          {/* Status & Mode Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Master Enablement */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-900 text-xs">Online Listing Submissions</p>
                <p className="text-[11px] text-slate-500">Allow customers to submit and pay online</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const nextVal = !enableOnlineSales;
                  setEnableOnlineSales(nextVal);
                  try {
                    await fetch(`${API_BASE_URL}/api/settings`, {
                      method: 'PUT',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ enableOnlineSales: nextVal })
                    });
                  } catch (err) {
                    console.error('Failed to sync enableOnlineSales:', err);
                  }
                }}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                  enableOnlineSales ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    enableOnlineSales ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Environment Mode: Test vs Live */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-900 text-xs">Gateway Environment</p>
                <p className="text-[11px] text-slate-500">
                  {mode === 'live' ? 'Live Production (Real Money)' : 'Sandbox Test Mode (Safe)'}
                </p>
              </div>
              <div className="flex items-center space-x-1 bg-white p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setMode('test')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all ${
                    mode === 'test' 
                      ? 'bg-amber-500 text-white shadow-xs' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Test
                </button>
                <button
                  type="button"
                  onClick={() => setMode('live')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all ${
                    mode === 'live' 
                      ? 'bg-emerald-600 text-white shadow-xs' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Live
                </button>
              </div>
            </div>
          </div>

          {/* SECTION 1: API CREDENTIALS */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-900 flex items-center space-x-1.5 font-cinzel">
                <Lock className="w-3.5 h-3.5 text-blue-600" />
                <span>Razorpay API Credentials</span>
              </span>
              <a
                href="https://dashboard.razorpay.com/#/access/api_keys"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center space-x-1"
              >
                <span>Razorpay Dashboard</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {/* Key ID Input */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  Razorpay Key ID *
                </label>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-md ${
                  keyId.startsWith('rzp_live_') 
                    ? 'bg-emerald-100 text-emerald-800 font-bold' 
                    : keyId.startsWith('rzp_test_') 
                      ? 'bg-amber-100 text-amber-800 font-bold' 
                      : 'bg-slate-100 text-slate-500'
                }`}>
                  {keyId.startsWith('rzp_live_') ? '● LIVE KEY' : '● TEST KEY'}
                </span>
              </div>
              <div className="relative">
                <input
                  type="text"
                  value={keyId}
                  onChange={(e) => setKeyId(e.target.value.trim())}
                  placeholder="e.g. rzp_test_..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500 pr-10"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(keyId, 'key')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  title="Copy Key ID"
                >
                  {copiedKey ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Key Secret Input */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  Razorpay Key Secret (Server Verification)
                </label>
                <button
                  type="button"
                  onClick={() => setShowSecret(!showSecret)}
                  className="text-[10px] text-slate-500 hover:text-slate-800 flex items-center space-x-1"
                >
                  {showSecret ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{showSecret ? 'Hide' : 'Reveal'}</span>
                </button>
              </div>
              <input
                type={showSecret ? 'text' : 'password'}
                value={keySecret}
                onChange={(e) => setKeySecret(e.target.value.trim())}
                placeholder="Paste your Razorpay Key Secret..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500"
              />
            </div>

            {/* Webhook Secret Input */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  Razorpay Webhook Secret (Optional)
                </label>
                <button
                  type="button"
                  onClick={() => setShowWebhookSecret(!showWebhookSecret)}
                  className="text-[10px] text-slate-500 hover:text-slate-800 flex items-center space-x-1"
                >
                  {showWebhookSecret ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{showWebhookSecret ? 'Hide' : 'Reveal'}</span>
                </button>
              </div>
              <input
                type={showWebhookSecret ? 'text' : 'password'}
                value={webhookSecret}
                onChange={(e) => setWebhookSecret(e.target.value.trim())}
                placeholder="Razorpay Webhook Secret for signature validation..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500"
              />
            </div>
          </div>

          {/* SECTION 2: COMMERCIAL CHARGES & EXPIRY */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3.5 shadow-2xs">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-900 flex items-center space-x-1.5 font-cinzel">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Online Listing Pricing & Duration</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Listing Fee */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Single Listing Fee Amount (₹ INR) *
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-500">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={onlineListingFee}
                    onChange={(e) => setOnlineListingFee(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-8 pr-3.5 py-2 text-xs font-black text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  Charged to customer at checkout before publishing online
                </p>
              </div>

              {/* Listing Duration */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Listing Active Duration (Days) *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={onlineListingDurationDays}
                    onChange={(e) => setOnlineListingDurationDays(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-black text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 pr-14"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-[11px]">
                    Days
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  Listing can be deleted after this period (Default: 30 days)
                </p>
              </div>
            </div>

            {/* Approval Mode */}
            <div className="pt-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Post-Payment Publishing Policy
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div
                  onClick={() => setAutoPublish(false)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    !autoPublish 
                      ? 'bg-amber-50 border-amber-300 ring-1 ring-amber-400' 
                      : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="font-bold text-slate-900 text-[11px] flex items-center space-x-1">
                    <CheckCircle2 className={`w-3.5 h-3.5 ${!autoPublish ? 'text-amber-600' : 'text-slate-400'}`} />
                    <span>Admin Approval Required</span>
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Recommended: Payment is verified, but car awaits review before going live.
                  </p>
                </div>

                <div
                  onClick={() => setAutoPublish(true)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    autoPublish 
                      ? 'bg-blue-50 border-blue-300 ring-1 ring-blue-400' 
                      : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="font-bold text-slate-900 text-[11px] flex items-center space-x-1">
                    <Zap className={`w-3.5 h-3.5 ${autoPublish ? 'text-blue-600' : 'text-slate-400'}`} />
                    <span>Instant Auto-Publish</span>
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Car immediately goes live on Online Marketplace upon Razorpay capture.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 3: WEBHOOK ENDPOINT HELPER */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                Razorpay Webhook Callback URL
              </span>
              <button
                type="button"
                onClick={() => handleCopy(webhookUrl, 'webhook')}
                className="text-[10px] text-blue-600 hover:text-blue-800 font-bold flex items-center space-x-1"
              >
                {copiedWebhookUrl ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copiedWebhookUrl ? 'Copied' : 'Copy URL'}</span>
              </button>
            </div>
            <p className="font-mono text-[10.5px] text-slate-800 bg-white p-2 rounded-xl border border-slate-200 truncate select-all">
              {webhookUrl}
            </p>
            <p className="text-[10px] text-slate-400">
              Paste this in Razorpay Dashboard → Settings → Webhooks. Subscribe to: <code className="font-mono text-slate-600">order.paid</code>, <code className="font-mono text-slate-600">payment.captured</code>.
            </p>
          </div>

          {/* SECTION 4: TEST CONNECTION BENCH */}
          <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-blue-950 text-xs">Verify Razorpay Gateway Connection</p>
                <p className="text-[10.5px] text-blue-800/80">Test Key ID formatting and API communication</p>
              </div>
              <button
                type="button"
                disabled={isTesting}
                onClick={handleTestConnection}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold cursor-pointer transition-all shadow-xs disabled:opacity-50"
              >
                {isTesting ? 'Verifying...' : 'Test Connection'}
              </button>
            </div>

            {testResult && (
              <div className={`p-2.5 rounded-xl text-xs flex items-start space-x-2 ${
                testResult.success 
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}>
                {testResult.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                )}
                <div className="leading-tight">
                  <p className="font-bold">{testResult.message}</p>
                  {testResult.keyType && (
                    <p className="text-[10px] mt-0.5 opacity-80 font-mono">
                      Detected Key Type: {testResult.keyType}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Payments encrypted via TLS 1.3 & Razorpay AES-256</span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 active:scale-95 text-white text-xs font-black uppercase tracking-wider shadow-md shadow-amber-600/30 cursor-pointer transition-all border border-amber-400/40"
            >
              {isSaving ? 'Saving...' : saveSuccess ? '✓ Saved!' : 'Save Razorpay Config'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}