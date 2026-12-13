import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, 
  Send, 
  Key, 
  CheckCircle2, 
  Sparkles, 
  Smartphone, 
  ExternalLink, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  Zap, 
  Info, 
  Mail, 
  Lock, 
  Globe, 
  CreditCard, 
  Copy, 
  Check, 
  AlertCircle, 
  Clock,
  Layers,
  Settings2,
  Radio,
  SlidersHorizontal,
  Flame,
  Activity,
  FileText,
  Trash2
} from 'lucide-react';
import { API_BASE_URL } from '../utils/format';

function GatewayStatusButton({ enabled, onToggle, title }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      title={title}
      className={`inline-flex items-center justify-between gap-2 min-w-[136px] px-3 py-1.5 rounded-full border text-[11px] font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40 ${
        enabled
          ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
          : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
      }`}
    >
      <span className={`relative inline-flex h-4 w-7 items-center rounded-full shrink-0 transition-colors ${enabled ? 'bg-emerald-500' : 'bg-slate-300'}`}>
        <span className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
      </span>
      <span className="flex-1 text-center">{enabled ? 'Active Service' : 'Disabled'}</span>
    </button>
  );
}

export default function NotificationGatewaysManager() {
  const [gateways, setGateways] = useState({
    activeSmsProvider: 'fast2sms',
    activeWhatsappProvider: 'msg91',
    enableLiveDispatch: true,
    fast2sms: {
      enabled: true,
      apiKey: '',
      senderId: 'BBYAMR',
      route: 'dlt',
      dltId: '224854',
      entityId: '',
      templateId: '224854'
    },
    msg91: {
      enabled: true,
      authKey: '',
      senderId: 'AUTOVLT',
      smsTemplateId: 'otpauto',
      whatsappIntegratedNumber: '918838495661',
      whatsappTemplateName: 'otpauto',
      whatsappNamespace: ''
    },
    gmail: {
      enabled: true,
      senderEmail: 'concierge@autovaultluxury.com',
      clientId: '',
      clientSecret: '',
      refreshToken: '',
      accessToken: '',
      apiKey: '',
      defaultSubject: 'AutoVault VIP Concierge Confirmation'
    }
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showFastKey, setShowFastKey] = useState(false);
  const [showMsgKey, setShowMsgKey] = useState(false);
  const [showGmailSecret, setShowGmailSecret] = useState(false);
  const [showGmailToken, setShowGmailToken] = useState(false);

  // Dedicated Gmail Card Inline Test Email State
  const [inlineEmailTarget, setInlineEmailTarget] = useState('concierge.client@autovault.com');
  const [isSendingInlineEmail, setIsSendingInlineEmail] = useState(false);
  const [inlineEmailResult, setInlineEmailResult] = useState(null);

  // Test bench state
  const [testPhone, setTestPhone] = useState('9820144820');
  const [testEmail, setTestEmail] = useState('concierge.client@autovault.com');
  const [testChannel, setTestChannel] = useState('sms');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  // Customer App Authentication & Demo Mode
  const [demoAuthMode, setDemoAuthMode] = useState(false);
  const [isUpdatingDemoMode, setIsUpdatingDemoMode] = useState(false);

  // Dedicated Razorpay Gateway State
  const [razorpayKeyId, setRazorpayKeyId] = useState('rzp_test_AutoVaultOnlineListing');
  const [razorpayKeySecret, setRazorpayKeySecret] = useState('');
  const [razorpayWebhookSecret, setRazorpayWebhookSecret] = useState('');
  const [razorpayMode, setRazorpayMode] = useState('test');
  const [onlineListingFee, setOnlineListingFee] = useState(2999);
  const [onlineListingDurationDays, setOnlineListingDurationDays] = useState(30);
  const [enableOnlineSales, setEnableOnlineSales] = useState(true);
  const [onlineListingAutoPublish, setOnlineListingAutoPublish] = useState(false);
  const [onlineListingFeeEnabled, setOnlineListingFeeEnabled] = useState(true);
  const [onlineListingPerks, setOnlineListingPerks] = useState([
    "Direct Buyer Inquiries — No dealer brokerage or middleman fee",
    "Verified Direct Owner Badge across entire platform & search",
    "360° Walkaround Video Showcase & 14-Angle HD photo gallery",
    "Multi-Day VIP Push Notification Broadcast to 25,000+ exotic collectors",
    "30-Day Active Listing Visibility with priority regional spotlight",
    "Complimentary Concierge Guidance for RC transfer & documentation"
  ]);
  const [newPerkText, setNewPerkText] = useState('');

  const [showRzpSecret, setShowRzpSecret] = useState(false);
  const [showRzpWebhookSecret, setShowRzpWebhookSecret] = useState(false);
  const [testingRazorpay, setTestingRazorpay] = useState(false);
  const [razorpayTestResult, setRazorpayTestResult] = useState(null);
  const [savingRazorpay, setSavingRazorpay] = useState(false);
  const [razorpaySaveSuccess, setRazorpaySaveSuccess] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  // Institutional Pages Management State (About Us, Contact Us, Terms, Privacy Policy)
  const [companyPages, setCompanyPages] = useState({});
  const [selectedPageSlug, setSelectedPageSlug] = useState('about-us');
  const [pageTitle, setPageTitle] = useState('');
  const [pageContent, setPageContent] = useState('');
  const [savingPage, setSavingPage] = useState(false);
  const [pageSaveSuccess, setPageSaveSuccess] = useState(false);

  const fetchSettings = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/settings`);
      const data = await res.json();
      if (data.success && data.data) {
        setDemoAuthMode(Boolean(data.data.demoAuthMode));
        if (data.data.razorpayKeyId) setRazorpayKeyId(data.data.razorpayKeyId);
        if (data.data.razorpayKeySecret !== undefined) setRazorpayKeySecret(data.data.razorpayKeySecret);
        if (data.data.razorpayWebhookSecret !== undefined) setRazorpayWebhookSecret(data.data.razorpayWebhookSecret);
        if (data.data.razorpayMode) setRazorpayMode(data.data.razorpayMode);
        if (data.data.onlineListingFee !== undefined) setOnlineListingFee(Number(data.data.onlineListingFee));
        if (data.data.onlineListingDurationDays !== undefined) setOnlineListingDurationDays(Number(data.data.onlineListingDurationDays));
        if (data.data.enableOnlineSales !== undefined) setEnableOnlineSales(Boolean(data.data.enableOnlineSales));
        if (data.data.onlineListingAutoPublish !== undefined) setOnlineListingAutoPublish(Boolean(data.data.onlineListingAutoPublish));
        if (data.data.onlineListingFeeEnabled !== undefined) setOnlineListingFeeEnabled(Boolean(data.data.onlineListingFeeEnabled));
        if (Array.isArray(data.data.onlineListingPerks) && data.data.onlineListingPerks.length > 0) {
          setOnlineListingPerks(data.data.onlineListingPerks);
        }
      }
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
  };

  const fetchCompanyPages = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/pages`);
      const data = await res.json();
      if (data.success && data.data) {
        setCompanyPages(data.data);
        const cur = data.data[selectedPageSlug] || data.data['about-us'];
        if (cur) {
          setPageTitle(cur.title || '');
          setPageContent(cur.content || '');
        }
      }
    } catch (e) {
      console.error('Failed to load company pages:', e);
    }
  };

  const handleSelectPage = (slug) => {
    setSelectedPageSlug(slug);
    const p = companyPages[slug];
    if (p) {
      setPageTitle(p.title || '');
      setPageContent(p.content || '');
    }
  };

  const handleSavePage = async () => {
    setSavingPage(true);
    setPageSaveSuccess(false);
    try {
      const res = await fetch(`${API_BASE_URL}/api/pages/${selectedPageSlug}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: pageTitle,
          content: pageContent
        })
      });
      const data = await res.json();
      if (data.success) {
        setCompanyPages(prev => ({
          ...prev,
          [selectedPageSlug]: data.data
        }));
        setPageSaveSuccess(true);
        setTimeout(() => setPageSaveSuccess(false), 3000);
      } else {
        alert(data.message || 'Failed to save page');
      }
    } catch (err) {
      console.error('Failed to save page:', err);
    } finally {
      setSavingPage(false);
    }
  };

  const handleToggleDemoMode = async (newValue) => {
    setIsUpdatingDemoMode(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ demoAuthMode: newValue })
      });
      const data = await res.json();
      if (data.success) {
        setDemoAuthMode(Boolean(data.data.demoAuthMode));
      }
    } catch (err) {
      console.error('Failed to update demo mode:', err);
    } finally {
      setIsUpdatingDemoMode(false);
    }
  };

  const handleSaveRazorpay = async () => {
    setSavingRazorpay(true);
    setRazorpaySaveSuccess(false);
    try {
      const res = await fetch(`${API_BASE_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpayKeyId,
          razorpayKeySecret,
          razorpayWebhookSecret,
          razorpayMode,
          onlineListingFee: Number(onlineListingFee) || 2999,
          onlineListingDurationDays: Number(onlineListingDurationDays) || 30,
          enableOnlineSales,
          onlineListingAutoPublish,
          onlineListingFeeEnabled,
          onlineListingPerks
        })
      });
      const data = await res.json();
      if (data.success) {
        setRazorpaySaveSuccess(true);
        setTimeout(() => setRazorpaySaveSuccess(false), 3000);
      } else {
        alert(data.message || 'Failed to save Razorpay settings');
      }
    } catch (err) {
      console.error('Failed to save Razorpay config:', err);
    } finally {
      setSavingRazorpay(false);
    }
  };

  const handleTestRazorpay = async () => {
    setTestingRazorpay(true);
    setRazorpayTestResult(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/settings/test-razorpay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keyId: razorpayKeyId,
          keySecret: razorpayKeySecret,
          mode: razorpayMode
        })
      });
      const data = await res.json();
      setRazorpayTestResult(data);
    } catch (err) {
      setRazorpayTestResult({ success: false, message: 'Network error communicating with test server.' });
    } finally {
      setTestingRazorpay(false);
    }
  };

  const fetchGateways = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/notifications/gateways`);
      const data = await res.json();
      if (data.success && data.data) {
        setGateways(data.data);
      }
    } catch (err) {
      console.error('Failed to load gateways:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGateways();
    fetchSettings();
    fetchCompanyPages();
  }, []);

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);
    try {
      // 1. Save Notification Gateways
      const resGateways = await fetch(`${API_BASE_URL}/api/notifications/gateways`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(gateways)
      });
      const dataGateways = await resGateways.json();

      // 2. Save Razorpay & Platform Settings
      const resSettings = await fetch(`${API_BASE_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpayKeyId,
          razorpayKeySecret,
          razorpayWebhookSecret,
          razorpayMode,
          onlineListingFee: Number(onlineListingFee) || 2999,
          onlineListingDurationDays: Number(onlineListingDurationDays) || 30,
          enableOnlineSales,
          onlineListingAutoPublish
        })
      });
      const dataSettings = await resSettings.json();

      if (dataGateways.success && dataSettings.success) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3500);
      }
    } catch (err) {
      console.error('Failed to save gateway config:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleSendInlineTestEmail = async () => {
    if (!inlineEmailTarget || !inlineEmailTarget.includes('@')) return;
    setIsSendingInlineEmail(true);
    setInlineEmailResult(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/notifications/gateways/test-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: inlineEmailTarget,
          subject: gateways.gmail?.defaultSubject || 'AutoVault VIP Concierge • Test Notification',
          message: 'Live test email dispatched from AutoVault Executive Console via Google Gmail REST API service.'
        })
      });
      const data = await res.json();
      setInlineEmailResult(data);
    } catch (err) {
      setInlineEmailResult({ success: false, message: err.message });
    } finally {
      setIsSendingInlineEmail(false);
    }
  };

  const handleTestDispatch = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      if (testChannel === 'email') {
        const res = await fetch(`${API_BASE_URL}/api/notifications/gateways/test-email`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: testEmail,
            subject: 'AutoVault VIP Concierge • Gmail REST API Test',
            message: 'Live test email dispatched from AutoVault Executive Console via Google Gmail REST API.'
          })
        });
        const data = await res.json();
        setTestResult({
          ...data,
          channel: 'email',
          to: testEmail,
          subject: 'AutoVault VIP Concierge • Gmail REST API Test'
        });
      } else {
        const res = await fetch(`${API_BASE_URL}/api/notifications/gateways/test`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: testPhone,
            channel: testChannel
          })
        });
        const data = await res.json();
        setTestResult(data);
      }
    } catch (err) {
      setTestResult({ success: false, message: err.message, channel: testChannel });
    } finally {
      setTesting(false);
    }
  };

  const webhookUrl = `${API_BASE_URL}/api/online-listings/razorpay-webhook`;

  return (
    <div className="p-2 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-5 sm:space-y-6 animate-fadeIn w-full">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-200/90 gap-3 sm:gap-4">
        <div className="flex items-start sm:items-center space-x-3.5 min-w-0">
          <div className="w-11 h-11 rounded-full bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center text-amber-400 shadow-md shadow-slate-900/15 border-2 border-amber-400/30 shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 font-cinzel tracking-tight leading-snug">
              Payment & API Gateways Configuration
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5 leading-relaxed">
              Configure Razorpay payment gateway credentials, SMS/WhatsApp carrier OTP dispatch, and Gmail concierge services.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3 self-stretch sm:self-auto shrink-0">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="w-full sm:w-auto justify-center px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 text-white text-xs font-bold uppercase tracking-wider shadow-md shadow-amber-600/20 cursor-pointer flex items-center space-x-2 transition-all active:scale-95 border border-amber-400/40 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-amber-200 shrink-0" />
            <span>{saving ? 'Saving...' : 'Save All Settings'}</span>
          </button>
        </div>
      </div>

      {/* Global Save Feedback */}
      {saveSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center space-x-2.5 shadow-xs animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>All gateway credentials, Razorpay pricing, and dispatch routes updated successfully!</span>
        </div>
      )}

      {/* Quick Status Metrics Ribbon */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="p-3.5 rounded-2xl border bg-white border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Razorpay Gateway</span>
            <span className={`w-2 h-2 rounded-full ${enableOnlineSales ? 'bg-emerald-500 animate-pulse' : 'bg-red-400'}`} />
          </div>
          <p className="text-sm font-extrabold text-slate-900 font-cinzel mt-1">
            ₹{onlineListingFee.toLocaleString('en-IN')}
          </p>
          <p className="text-[10px] text-slate-500 font-medium">
            {razorpayMode === 'live' ? 'Live Production' : 'Sandbox Test'} • {onlineListingDurationDays}d
          </p>
        </div>

        <div className="p-3.5 rounded-2xl border bg-white border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Carrier SMS</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
          </div>
          <p className="text-sm font-extrabold text-slate-900 font-cinzel mt-1 truncate">
            {gateways.activeSmsProvider === 'fast2sms' ? 'Fast2SMS V2' : gateways.activeSmsProvider === 'msg91' ? 'MSG91 Flow' : 'Demo Mode'}
          </p>
          <p className="text-[10px] text-slate-500 font-medium">
            DLT {gateways.fast2sms?.senderId || 'BBYAMR'}
          </p>
        </div>

        <div className="p-3.5 rounded-2xl border bg-white border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">WhatsApp API</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
          </div>
          <p className="text-sm font-extrabold text-slate-900 font-cinzel mt-1 truncate">
            {gateways.activeWhatsappProvider === 'msg91' ? 'MSG91 Direct' : 'Demo Mode'}
          </p>
          <p className="text-[10px] text-slate-500 font-medium">
            Template: {gateways.msg91?.whatsappTemplateName || 'otpauto'}
          </p>
        </div>

        <div className="p-3.5 rounded-2xl border bg-white border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Concierge Mailer</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
          </div>
          <p className="text-sm font-extrabold text-slate-900 font-cinzel mt-1 truncate">
            Gmail REST API
          </p>
          <p className="text-[10px] text-slate-500 font-medium truncate">
            {gateways.gmail?.senderEmail || 'concierge@autovault.in'}
          </p>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 1: RAZORPAY PAYMENT GATEWAY */}
      {/* ========================================================================= */}
      <div className="p-4 sm:p-7 bg-gradient-to-b from-white to-slate-50/40 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm space-y-5 sm:space-y-6 animate-fadeIn">
          {/* Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3.5">
            <div className="flex items-start space-x-3.5 min-w-0">
              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-blue-600/25 ring-4 ring-blue-50 shrink-0">
                <CreditCard className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm sm:text-base font-extrabold uppercase text-slate-900 tracking-wider font-cinzel leading-snug">
                    Razorpay Payment Gateway (Online Car Listings)
                  </h3>
                  <span className={`px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider whitespace-nowrap shrink-0 ${
                    razorpayMode === 'live' 
                      ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' 
                      : 'bg-amber-100 text-amber-900 border border-amber-300'
                  }`}>
                    {razorpayMode === 'live' ? '● LIVE PRODUCTION' : '● SANDBOX TEST'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  Collect listing fees from vehicle owners before publishing direct online exotics.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
              <a
                href="https://dashboard.razorpay.com/#/access/api_keys"
                target="_blank"
                rel="noreferrer"
                className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center space-x-1 whitespace-nowrap"
              >
                <span>Razorpay Dashboard</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>

              <button
                type="button"
                disabled={savingRazorpay}
                onClick={handleSaveRazorpay}
                className="px-4 py-2 rounded-full bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white text-xs font-black uppercase tracking-wider shadow-md shadow-amber-600/20 hover:from-amber-600 hover:to-amber-800 transition-all active:scale-95 cursor-pointer border border-amber-400/40 whitespace-nowrap"
              >
                {savingRazorpay ? 'Saving...' : razorpaySaveSuccess ? '✓ Saved!' : 'Save Razorpay'}
              </button>
            </div>
          </div>

          {/* Quick Success Alert */}
          {razorpaySaveSuccess && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center space-x-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Razorpay payment gateway credentials and listing fees updated successfully!</span>
            </div>
          )}

          {/* Master Toggles & Mode Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Online Listing Provision Switch */}
            <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200 flex items-center justify-between">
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

            {/* Environment Mode Switch */}
            <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200 flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-900 text-xs">Gateway Environment</p>
                <p className="text-[11px] text-slate-500">
                  {razorpayMode === 'live' ? 'Live Production (Real Money)' : 'Sandbox Test Mode (Safe)'}
                </p>
              </div>
              <div className="flex items-center space-x-1 bg-white p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setRazorpayMode('test')}
                  className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all ${
                    razorpayMode === 'test' 
                      ? 'bg-amber-500 text-white shadow-xs' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Test
                </button>
                <button
                  type="button"
                  onClick={() => setRazorpayMode('live')}
                  className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all ${
                    razorpayMode === 'live' 
                      ? 'bg-emerald-600 text-white shadow-xs' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Live
                </button>
              </div>
            </div>
          </div>

          {/* Credentials Inputs Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Key ID */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Razorpay Key ID *
                </label>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-md ${
                  razorpayKeyId.startsWith('rzp_live_') 
                    ? 'bg-emerald-100 text-emerald-800 font-bold' 
                    : 'bg-amber-100 text-amber-800 font-bold'
                }`}>
                  {razorpayKeyId.startsWith('rzp_live_') ? 'LIVE KEY' : 'TEST KEY'}
                </span>
              </div>
              <div className="relative">
                <input
                  type="text"
                  value={razorpayKeyId}
                  onChange={(e) => setRazorpayKeyId(e.target.value.trim())}
                  placeholder="rzp_test_... or rzp_live_..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500 pr-10"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (typeof navigator !== 'undefined' && navigator.clipboard) {
                      navigator.clipboard.writeText(razorpayKeyId);
                      setCopiedKey(true);
                      setTimeout(() => setCopiedKey(false), 2000);
                    }
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  title="Copy Key ID"
                >
                  {copiedKey ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Key Secret */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Razorpay Key Secret (Server Verification)
                </label>
                <button
                  type="button"
                  onClick={() => setShowRzpSecret(!showRzpSecret)}
                  className="text-[10px] text-slate-500 hover:text-slate-800 flex items-center space-x-1 cursor-pointer"
                >
                  {showRzpSecret ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{showRzpSecret ? 'Hide' : 'Reveal'}</span>
                </button>
              </div>
              <input
                type={showRzpSecret ? 'text' : 'password'}
                value={razorpayKeySecret}
                onChange={(e) => setRazorpayKeySecret(e.target.value.trim())}
                placeholder="Paste your Razorpay Key Secret..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Webhook Secret */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Webhook Secret (Signature Verification)
                </label>
                <button
                  type="button"
                  onClick={() => setShowRzpWebhookSecret(!showRzpWebhookSecret)}
                  className="text-[10px] text-slate-500 hover:text-slate-800 flex items-center space-x-1 cursor-pointer"
                >
                  {showRzpWebhookSecret ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{showRzpWebhookSecret ? 'Hide' : 'Reveal'}</span>
                </button>
              </div>
              <input
                type={showRzpWebhookSecret ? 'text' : 'password'}
                value={razorpayWebhookSecret}
                onChange={(e) => setRazorpayWebhookSecret(e.target.value.trim())}
                placeholder="Razorpay Webhook Secret..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Online Listing Fee Model: Paid vs Free */}
            <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/90 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                    Online Vehicle Listing Pricing Model
                  </h4>
                  <p className="text-[11px] text-slate-600 font-medium">
                    Choose whether public sellers are charged a listing fee or can list vehicles 100% free.
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setOnlineListingFeeEnabled(true)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      onlineListingFeeEnabled 
                        ? 'bg-amber-600 text-white shadow-xs' 
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Paid Listing (₹{onlineListingFee.toLocaleString('en-IN')})
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnlineListingFeeEnabled(false)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      !onlineListingFeeEnabled 
                        ? 'bg-emerald-600 text-white shadow-xs' 
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    100% Free (₹0)
                  </button>
                </div>
              </div>

              {/* When Paid: Fee & Duration Inputs */}
              {onlineListingFeeEnabled ? (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Listing Fee (₹ INR) *
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-500 text-xs">
                        ₹
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="100"
                        value={onlineListingFee}
                        onChange={(e) => setOnlineListingFee(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-xl pl-7 pr-3 py-2 text-xs font-black text-slate-900 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Validity (Days) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="365"
                      value={onlineListingDurationDays}
                      onChange={(e) => setOnlineListingDurationDays(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-black text-slate-900 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-bold flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Free Online Listings active! Public sellers can list directly without Razorpay payment.</span>
                </div>
              )}
            </div>
          </div>

          {/* Webhook Endpoint & Connection Test Bench */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            {/* Webhook Callback Box */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  Webhook Callback Endpoint
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof navigator !== 'undefined' && navigator.clipboard) {
                      navigator.clipboard.writeText(webhookUrl);
                      setCopiedWebhook(true);
                      setTimeout(() => setCopiedWebhook(false), 2000);
                    }
                  }}
                  className="text-[10px] text-amber-800 hover:text-amber-950 font-bold flex items-center space-x-1 cursor-pointer"
                >
                  {copiedWebhook ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedWebhook ? 'Copied' : 'Copy URL'}</span>
                </button>
              </div>
              <p className="font-mono text-[10.5px] text-slate-800 bg-white p-2 rounded-xl border border-slate-200 select-all truncate">
                {webhookUrl}
              </p>
              <p className="text-[10px] text-slate-400">
                Paste in Razorpay Dashboard → Webhooks. Events: <code className="text-slate-600 font-mono">order.paid</code>, <code className="text-slate-600 font-mono">payment.captured</code>
              </p>
            </div>

            {/* Test Connection Bench */}
            <div className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-2 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <p className="font-bold text-slate-900 text-xs">Verify Gateway Connection</p>
                  <button
                    type="button"
                    disabled={testingRazorpay}
                    onClick={handleTestRazorpay}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-95 text-amber-400 text-xs font-bold cursor-pointer transition-all shadow-xs disabled:opacity-50 border border-amber-400/30"
                  >
                    {testingRazorpay ? 'Verifying...' : 'Test Connection'}
                  </button>
                </div>
                <p className="text-[10.5px] text-slate-600 mt-0.5">
                  Tests Key ID format and verifies API authorization.
                </p>
              </div>

              {razorpayTestResult && (
                <div className={`p-2.5 rounded-xl text-xs flex items-start space-x-2 ${
                  razorpayTestResult.success 
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
                    : 'bg-red-50 text-red-800 border border-red-200'
                }`}>
                  {razorpayTestResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <div className="leading-tight">
                    <p className="font-bold">{razorpayTestResult.message}</p>
                    {razorpayTestResult.keyType && (
                      <p className="text-[10px] mt-0.5 opacity-80 font-mono">
                        Mode: {razorpayTestResult.keyType}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

      {/* ========================================================================= */}
      {/* SECTION 2: SMS & WHATSAPP OTP */}
      {/* ========================================================================= */}
      <div className="space-y-6 animate-fadeIn">
          {/* CUSTOMER APP AUTHENTICATION & DEMO MODE CARD */}
          <div className="p-4 sm:p-6 bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center space-x-3 min-w-0">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shadow-xs shrink-0 ${
                  demoAuthMode ? 'bg-amber-100 text-amber-700 ring-4 ring-amber-50' : 'bg-emerald-100 text-emerald-700 ring-4 ring-emerald-50'
                }`}>
                  {demoAuthMode ? <Sparkles className="w-5 h-5 text-amber-600" /> : <ShieldCheck className="w-5 h-5 text-emerald-600" />}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold uppercase text-slate-900 tracking-wider font-cinzel leading-snug">
                    Customer Mobile App Authentication Mode
                  </h3>
                  <p className="text-xs text-slate-500 font-medium leading-relaxed">
                    Admin control for Customer App login flow (switches live carrier dispatch vs quick QA testing mode).
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end space-x-3 shrink-0">
                <span className={`text-xs font-bold px-3 py-1 rounded-full border whitespace-nowrap ${
                  demoAuthMode 
                    ? 'bg-amber-50 text-amber-800 border-amber-200' 
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}>
                  {demoAuthMode ? '🧪 Quick Demo Mode' : '🟢 Live Carrier SMS / WA'}
                </span>
                <button
                  type="button"
                  disabled={isUpdatingDemoMode}
                  onClick={() => handleToggleDemoMode(!demoAuthMode)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    demoAuthMode ? 'bg-amber-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      demoAuthMode ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              <div 
                onClick={() => handleToggleDemoMode(false)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                  !demoAuthMode 
                    ? 'bg-emerald-50/50 border-emerald-300 ring-2 ring-emerald-500/20' 
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center space-x-2 mb-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <h4 className="text-xs font-bold text-slate-900 uppercase">Live Carrier Dispatch (Production)</h4>
                </div>
                <p className="text-[11px] text-slate-600 font-medium leading-relaxed">
                  Customers receive real SMS/WhatsApp OTP verification codes on their mobile phones. Customer UI has no testing toggles.
                </p>
              </div>

              <div 
                onClick={() => handleToggleDemoMode(true)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                  demoAuthMode 
                    ? 'bg-amber-50/70 border-amber-300 ring-2 ring-amber-500/20' 
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center space-x-2 mb-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <h4 className="text-xs font-bold text-slate-900 uppercase">Quick Demo Mode (Testing / QA)</h4>
                </div>
                <p className="text-[11px] text-slate-600 font-medium leading-relaxed">
                  Enables instant 1-Click VIP test sign-in and bypasses carrier wait times using test OTP <strong className="font-mono">849201</strong>.
                </p>
              </div>
            </div>
          </div>

          {/* ACTIVE PROVIDER ROUTING */}
          <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center space-x-2.5">
              <Zap className="w-5 h-5 text-amber-600" />
              <div>
                <h3 className="text-sm font-extrabold uppercase text-slate-900 tracking-wider font-cinzel">
                  Primary Dispatch Routing
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Choose which gateway handles carrier SMS text and WhatsApp template messaging.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Active SMS Provider
                </label>
                <select
                  value={gateways.activeSmsProvider}
                  onChange={(e) => setGateways(prev => ({ ...prev, activeSmsProvider: e.target.value }))}
                  className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  <option value="fast2sms">⚡ Fast2SMS (India Bulk V2 API)</option>
                  <option value="msg91">📱 MSG91 (Enterprise SMS Flow)</option>
                  <option value="demo">🧪 Demo Mode (Console & In-App Simulation)</option>
                </select>
                <p className="text-[11px] text-slate-500 font-medium">
                  Used when customers select "SMS Text" for OTP verification.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Active WhatsApp Provider
                </label>
                <select
                  value={gateways.activeWhatsappProvider}
                  onChange={(e) => setGateways(prev => ({ ...prev, activeWhatsappProvider: e.target.value }))}
                  className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  <option value="msg91">💬 MSG91 WhatsApp Outbound API</option>
                  <option value="demo">🧪 Demo Mode (Console & In-App Simulation)</option>
                </select>
                <p className="text-[11px] text-slate-500 font-medium">
                  Used when customers select "WhatsApp" for instant OTP dispatch.
                </p>
              </div>
            </div>
          </div>

          {/* GATEWAY CONFIGURATIONS (GRID: FAST2SMS & MSG91) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* FAST2SMS CARD */}
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-7 shadow-xs space-y-5 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="space-y-3 pb-3 border-b border-slate-100">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-amber-500/15 text-amber-700 flex items-center justify-center font-black text-base ring-4 ring-amber-50 shrink-0">
                        ⚡
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 font-cinzel truncate">Fast2SMS Gateway</h3>
                        <span className="inline-block text-[10px] text-amber-800 font-semibold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 whitespace-nowrap">
                          Carrier SMS & OTP
                        </span>
                      </div>
                    </div>
                    <a 
                      href="https://www.fast2sms.com/dashboard/dev-api" 
                      target="_blank" 
                      rel="noreferrer"
                      className="text-[11px] font-bold text-amber-700 hover:text-amber-800 flex items-center space-x-1 whitespace-nowrap shrink-0 pt-1"
                    >
                      <span>Dashboard</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="flex items-center justify-between">
                    <GatewayStatusButton
                      enabled={gateways.fast2sms?.enabled !== false}
                      title="Enable or Disable Fast2SMS SMS Service"
                      onToggle={() => setGateways(prev => ({
                        ...prev,
                        fast2sms: { ...(prev.fast2sms || {}), enabled: !(prev.fast2sms?.enabled !== false) }
                      }))}
                    />
                  </div>
                </div>

                <div className="space-y-3.5">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                        Fast2SMS Authorization / API Key *
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowFastKey(!showFastKey)}
                        className="text-[10px] text-slate-500 hover:text-slate-800 flex items-center space-x-1 cursor-pointer"
                      >
                        {showFastKey ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        <span>{showFastKey ? 'Hide' : 'Reveal'}</span>
                      </button>
                    </div>
                    <input
                      type={showFastKey ? 'text' : 'password'}
                      value={gateways.fast2sms?.apiKey || ''}
                      onChange={(e) => setGateways(prev => ({
                        ...prev,
                        fast2sms: { ...(prev.fast2sms || {}), apiKey: e.target.value }
                      }))}
                      placeholder="Paste Fast2SMS API Key..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Route Type
                      </label>
                      <select
                        value={gateways.fast2sms?.route || 'dlt'}
                        onChange={(e) => setGateways(prev => ({
                          ...prev,
                          fast2sms: { ...(prev.fast2sms || {}), route: e.target.value }
                        }))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                      >
                        <option value="dlt">DLT Approved SMS (Fast2SMS V2)</option>
                        <option value="otp">Quick OTP (variables_values)</option>
                        <option value="q">Quick Transactional (q)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Sender ID (Header)
                      </label>
                      <input
                        type="text"
                        value={gateways.fast2sms?.senderId || 'BBYAMR'}
                        onChange={(e) => setGateways(prev => ({
                          ...prev,
                          fast2sms: { ...(prev.fast2sms || {}), senderId: e.target.value }
                        }))}
                        placeholder="e.g. BBYAMR"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        DLT Template ID
                      </label>
                      <input
                        type="text"
                        value={gateways.fast2sms?.dltId || gateways.fast2sms?.templateId || '224854'}
                        onChange={(e) => setGateways(prev => ({
                          ...prev,
                          fast2sms: { 
                            ...(prev.fast2sms || {}), 
                            dltId: e.target.value,
                            templateId: e.target.value 
                          }
                        }))}
                        placeholder="e.g. 224854"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        DLT Entity ID
                      </label>
                      <input
                        type="text"
                        value={gateways.fast2sms?.entityId || ''}
                        onChange={(e) => setGateways(prev => ({
                          ...prev,
                          fast2sms: { ...(prev.fast2sms || {}), entityId: e.target.value }
                        }))}
                        placeholder="Optional Entity ID..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Fast2SMS POST /v2/</span>
                <span className="font-semibold text-emerald-600 flex items-center space-x-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>DLT Carrier Certified</span>
                </span>
              </div>
            </div>

            {/* MSG91 CARD */}
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-7 shadow-xs space-y-5 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="space-y-3 pb-3 border-b border-slate-100">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-purple-500/15 text-purple-700 flex items-center justify-center font-black text-base ring-4 ring-purple-50 shrink-0">
                        📱
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 font-cinzel truncate">MSG91 Enterprise</h3>
                        <span className="inline-block text-[10px] text-purple-800 font-semibold bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200 whitespace-nowrap">
                          WhatsApp & High-Speed SMS
                        </span>
                      </div>
                    </div>
                    <a 
                      href="https://control.msg91.com/app/flow" 
                      target="_blank" 
                      rel="noreferrer"
                      className="text-[11px] font-bold text-purple-700 hover:text-purple-800 flex items-center space-x-1 whitespace-nowrap shrink-0 pt-1"
                    >
                      <span>MSG91 Portal</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="flex items-center justify-between">
                    <GatewayStatusButton
                      enabled={gateways.msg91?.enabled !== false}
                      title="Enable or Disable MSG91 WhatsApp & SMS Service"
                      onToggle={() => setGateways(prev => ({
                        ...prev,
                        msg91: { ...(prev.msg91 || {}), enabled: !(prev.msg91?.enabled !== false) }
                      }))}
                    />
                  </div>
                </div>

                <div className="space-y-3.5">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                        MSG91 AuthKey (Secret Token) *
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowMsgKey(!showMsgKey)}
                        className="text-[10px] text-slate-500 hover:text-slate-800 flex items-center space-x-1 cursor-pointer"
                      >
                        {showMsgKey ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        <span>{showMsgKey ? 'Hide' : 'Reveal'}</span>
                      </button>
                    </div>
                    <input
                      type={showMsgKey ? 'text' : 'password'}
                      value={gateways.msg91?.authKey || ''}
                      onChange={(e) => setGateways(prev => ({
                        ...prev,
                        msg91: { ...(prev.msg91 || {}), authKey: e.target.value }
                      }))}
                      placeholder="Paste MSG91 AuthKey..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        MSG91 Sender ID
                      </label>
                      <input
                        type="text"
                        value={gateways.msg91?.senderId || 'AUTOVLT'}
                        onChange={(e) => setGateways(prev => ({
                          ...prev,
                          msg91: { ...(prev.msg91 || {}), senderId: e.target.value }
                        }))}
                        placeholder="e.g. AUTOVLT"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Flow / SMS Template ID
                      </label>
                      <input
                        type="text"
                        value={gateways.msg91?.smsTemplateId || 'otpauto'}
                        onChange={(e) => setGateways(prev => ({
                          ...prev,
                          msg91: { ...(prev.msg91 || {}), smsTemplateId: e.target.value }
                        }))}
                        placeholder="e.g. otpauto"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        WhatsApp Sender Number
                      </label>
                      <input
                        type="text"
                        value={gateways.msg91?.whatsappIntegratedNumber || '918838495661'}
                        onChange={(e) => setGateways(prev => ({
                          ...prev,
                          msg91: { ...(prev.msg91 || {}), whatsappIntegratedNumber: e.target.value }
                        }))}
                        placeholder="e.g. 918838495661"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        WhatsApp Template Name
                      </label>
                      <input
                        type="text"
                        value={gateways.msg91?.whatsappTemplateName || 'otpauto'}
                        onChange={(e) => setGateways(prev => ({
                          ...prev,
                          msg91: { ...(prev.msg91 || {}), whatsappTemplateName: e.target.value }
                        }))}
                        placeholder="e.g. otpauto"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>MSG91 Flow API</span>
                <span className="font-semibold text-purple-600 flex items-center space-x-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Meta WhatsApp Business Ready</span>
                </span>
              </div>
            </div>
          </div>

          {/* LIVE GATEWAY DISPATCH TEST BENCH - Positioned under Fast2SMS & MSG91 */}
          <div className="p-6 sm:p-7 bg-amber-50/60 rounded-3xl border border-amber-200/90 shadow-2xs space-y-4">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-200/60 text-amber-900 flex items-center justify-center">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold uppercase text-amber-950 tracking-wider font-cinzel">
                  Live Gateway Dispatch Test Bench
                </h3>
                <p className="text-xs text-amber-800 font-medium">
                  Trigger an instantaneous test to confirm SMS or WhatsApp OTP delivery.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
              <div className="w-full sm:w-60">
                <label className="block text-[11px] font-bold text-amber-900 uppercase tracking-wider mb-1">
                  Test Channel
                </label>
                <select
                  value={testChannel}
                  onChange={(e) => setTestChannel(e.target.value)}
                  className="w-full bg-white border border-amber-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none cursor-pointer"
                >
                  <option value="sms">📱 SMS Text (Fast2SMS / MSG91)</option>
                  <option value="whatsapp">💬 WhatsApp (MSG91 Template)</option>
                </select>
              </div>

              {testChannel === 'email' ? (
                <div className="w-full sm:flex-1">
                  <label className="block text-[11px] font-bold text-amber-900 uppercase tracking-wider mb-1">
                    Recipient Email Address
                  </label>
                  <input
                    type="email"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="e.g. client@autovault.com"
                    className="w-full bg-white border border-amber-300 rounded-xl px-4 py-2.5 text-xs font-medium text-slate-900 focus:outline-none font-bold"
                  />
                </div>
              ) : (
                <div className="w-full sm:flex-1">
                  <label className="block text-[11px] font-bold text-amber-900 uppercase tracking-wider mb-1">
                    Recipient 10-Digit Mobile Number
                  </label>
                  <input
                    type="text"
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="e.g. 9820144820"
                    className="w-full bg-white border border-amber-300 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-900 focus:outline-none font-bold"
                  />
                </div>
              )}

              <div className="w-full sm:w-auto pt-5 sm:pt-6">
                <button
                  type="button"
                  onClick={handleTestDispatch}
                  disabled={testing || (testChannel === 'email' ? !testEmail.includes('@') : !testPhone.trim())}
                  className="w-full sm:w-auto bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm cursor-pointer flex items-center justify-center space-x-2 shrink-0 transition-all active:scale-95"
                >
                  <Send className="w-4 h-4" />
                  <span>{testing ? 'Dispatching...' : testChannel === 'email' ? 'Send Test Email' : 'Send Live Test OTP'}</span>
                </button>
              </div>
            </div>

            {testResult && (
              <div className={`p-4 rounded-2xl text-xs font-medium border animate-fadeIn ${
                testResult.success 
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900' 
                  : 'bg-red-50 border-red-300 text-red-900'
              }`}>
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <p className="font-bold text-sm">
                    {testResult.success ? 'Gateway Dispatched Successfully' : 'Gateway Dispatch Encountered Error'}
                  </p>
                </div>
                <div className="mt-2 space-y-1 font-mono text-[11px] text-slate-800 bg-white/80 p-3 rounded-xl border border-slate-200">
                  {testResult.channel === 'email' ? (
                    <>
                      <p>Target Email: <strong>{testResult.to}</strong></p>
                      <p>Subject: <strong>{testResult.subject}</strong></p>
                      <p>Provider: <strong>GMAIL REST API</strong></p>
                      {testResult.result?.message && (
                        <p>Status: <span className="text-emerald-700 font-bold">{testResult.result.message}</span></p>
                      )}
                    </>
                  ) : (
                    <>
                      <p>Target Mobile: <strong>+91 {testResult.phone}</strong></p>
                      <p>Test OTP Code: <strong>{testResult.otp}</strong></p>
                      <p>Channel: <strong>{testResult.channel?.toUpperCase()}</strong></p>
                      {testResult.result?.message && (
                        <p>Status: <span className="text-emerald-700 font-bold">{testResult.result.message}</span></p>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

      {/* ========================================================================= */}
      {/* SECTION 3: GMAIL CONCIERGE MAILER */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-7 shadow-xs space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2.5">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-red-500/15 text-red-600 flex items-center justify-center font-black text-base ring-4 ring-red-50 shrink-0">
                ✉️
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 font-cinzel">Google Gmail REST API Service</h3>
                <span className="inline-block text-[10px] text-red-800 font-semibold bg-red-50 px-2.5 py-0.5 rounded-full border border-red-200 whitespace-nowrap">
                  Transactional Concierge Email Delivery
                </span>
              </div>
            </div>

            <GatewayStatusButton
              enabled={gateways.gmail?.enabled !== false}
              title="Enable or Disable Google Gmail REST API Service"
              onToggle={() => setGateways(prev => ({
                ...prev,
                gmail: { ...(prev.gmail || {}), enabled: !(prev.gmail?.enabled !== false) }
              }))}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Sender Email Address *
              </label>
              <input
                type="email"
                value={gateways.gmail?.senderEmail || 'concierge@autovaultluxury.com'}
                onChange={(e) => setGateways(prev => ({
                  ...prev,
                  gmail: { ...(prev.gmail || {}), senderEmail: e.target.value }
                }))}
                placeholder="concierge@autovaultluxury.com"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Default Email Subject
              </label>
              <input
                type="text"
                value={gateways.gmail?.defaultSubject || 'AutoVault VIP Concierge Confirmation'}
                onChange={(e) => setGateways(prev => ({
                  ...prev,
                  gmail: { ...(prev.gmail || {}), defaultSubject: e.target.value }
                }))}
                placeholder="AutoVault VIP Concierge Confirmation"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Google Cloud Client ID
              </label>
              <input
                type="text"
                value={gateways.gmail?.clientId || ''}
                onChange={(e) => setGateways(prev => ({
                  ...prev,
                  gmail: { ...(prev.gmail || {}), clientId: e.target.value }
                }))}
                placeholder="e.g. 123456789-abcdefg.apps.googleusercontent.com"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Client Secret
                </label>
                <button
                  type="button"
                  onClick={() => setShowGmailSecret(!showGmailSecret)}
                  className="text-[10px] text-slate-500 hover:text-slate-800 flex items-center space-x-1 cursor-pointer"
                >
                  {showGmailSecret ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{showGmailSecret ? 'Hide' : 'Reveal'}</span>
                </button>
              </div>
              <input
                type={showGmailSecret ? 'text' : 'password'}
                value={gateways.gmail?.clientSecret || ''}
                onChange={(e) => setGateways(prev => ({
                  ...prev,
                  gmail: { ...(prev.gmail || {}), clientSecret: e.target.value }
                }))}
                placeholder="GOCSPX-xxxxxxxxxxxxx"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  OAuth2 Refresh Token
                </label>
                <button
                  type="button"
                  onClick={() => setShowGmailToken(!showGmailToken)}
                  className="text-[10px] text-slate-500 hover:text-slate-800 flex items-center space-x-1 cursor-pointer"
                >
                  {showGmailToken ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{showGmailToken ? 'Hide' : 'Reveal'}</span>
                </button>
              </div>
              <input
                type={showGmailToken ? 'text' : 'password'}
                value={gateways.gmail?.refreshToken || ''}
                onChange={(e) => setGateways(prev => ({
                  ...prev,
                  gmail: { ...(prev.gmail || {}), refreshToken: e.target.value }
                }))}
                placeholder="1//04xxxxxxxxxxxxxxxxxxxxxxx"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Google Cloud API Key (Optional)
              </label>
              <input
                type="text"
                value={gateways.gmail?.apiKey || ''}
                onChange={(e) => setGateways(prev => ({
                  ...prev,
                  gmail: { ...(prev.gmail || {}), apiKey: e.target.value }
                }))}
                placeholder="e.g. AIzaSyBxxxxxxx"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Inline Test Email Dispatcher */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div className="flex items-center space-x-2">
                <Mail className="w-4 h-4 text-red-600" />
                <h4 className="text-xs font-black uppercase text-slate-900 tracking-wider font-cinzel">
                  Send Test Email via Gmail REST API
                </h4>
              </div>
              <span className="text-[10px] text-slate-500 font-medium">Verify credentials & live email delivery</span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="w-full sm:flex-1 relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={inlineEmailTarget}
                  onChange={(e) => setInlineEmailTarget(e.target.value)}
                  placeholder="Enter recipient email (e.g. client@example.com)"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 font-bold focus:bg-white focus:outline-none focus:border-red-500"
                />
              </div>

              <button
                type="button"
                onClick={handleSendInlineTestEmail}
                disabled={isSendingInlineEmail || !inlineEmailTarget.includes('@')}
                className="w-full sm:w-auto bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-2 shadow-sm transition-all cursor-pointer active:scale-95 shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSendingInlineEmail ? 'Sending Test Email...' : 'Send Test Email'}</span>
              </button>
            </div>

            {inlineEmailResult && (
              <div className={`p-4 rounded-2xl border text-xs font-medium animate-fadeIn ${
                inlineEmailResult.success 
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950' 
                  : 'bg-red-50 border-red-300 text-red-950'
              }`}>
                <div className="flex items-center space-x-2 font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{inlineEmailResult.success ? 'Test Email Dispatched Successfully' : 'Test Email Dispatch Failed'}</span>
                </div>
                <div className="mt-2 space-y-1 font-mono text-[11px] text-slate-800 bg-white/80 p-3 rounded-xl border border-slate-200">
                  <p>Recipient: <strong>{inlineEmailResult.to || inlineEmailTarget}</strong></p>
                  <p>Subject: <strong>{inlineEmailResult.subject || 'AutoVault VIP Notification'}</strong></p>
                  <p>Provider: <strong>GMAIL REST API</strong></p>
                  {inlineEmailResult.result?.message && (
                    <p>Gateway Status: <span className="text-emerald-700 font-bold">{inlineEmailResult.result.message}</span></p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* SECTION 4: INSTITUTIONAL & LEGAL COMPANY PAGES */}
        {/* ========================================================================= */}
        <div className="p-4 sm:p-6 bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs space-y-5 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-start sm:items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-amber-500/15 text-amber-600 flex items-center justify-center font-bold shadow-xs ring-4 ring-amber-50 shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold uppercase text-slate-900 tracking-wider font-cinzel leading-snug">
                  Institutional & Legal Company Pages
                </h3>
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  Configure public content displayed in the Customer Mobile App Concierge footer (About Us, Contact Us, Terms & Conditions, Privacy Policy).
                </p>
              </div>
            </div>

            {pageSaveSuccess && (
              <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center space-x-1 animate-fadeIn">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Page Updated & Live in Customer App!</span>
              </span>
            )}
          </div>

          {/* 4 Page Switcher Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { slug: 'about-us', label: 'About Us' },
              { slug: 'contact-us', label: 'Contact Us' },
              { slug: 'terms', label: 'Terms & Conditions' },
              { slug: 'privacy', label: 'Privacy Policy' }
            ].map(p => (
              <button
                key={p.slug}
                type="button"
                onClick={() => handleSelectPage(p.slug)}
                className={`p-3 rounded-2xl border text-center transition-all cursor-pointer font-bold text-xs ${
                  selectedPageSlug === p.slug
                    ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-amber-300 hover:bg-white'
                }`}
              >
                <span>{p.label}</span>
              </button>
            ))}
          </div>

          {/* Active Page Editor */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Page Title *
              </label>
              <input
                type="text"
                value={pageTitle}
                onChange={(e) => setPageTitle(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Page Content (Markdown / Text) *
              </label>
              <textarea
                rows={9}
                value={pageContent}
                onChange={(e) => setPageContent(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl p-4 text-xs font-mono text-slate-800 focus:outline-none focus:border-amber-500 resize-y leading-relaxed"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-slate-500">
                Synchronized in real-time with customer app Concierge footer links.
              </span>
              <button
                type="button"
                disabled={savingPage}
                onClick={handleSavePage}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-xs font-extrabold uppercase tracking-wider shadow-md cursor-pointer active:scale-95 transition-all disabled:opacity-50"
              >
                {savingPage ? 'Saving Changes...' : 'Save Page Content'}
              </button>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* SECTION 5: ONLINE LISTING PERKS & PRIVILEGES */}
        {/* ========================================================================= */}
        <div className="p-4 sm:p-7 bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm space-y-5 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
            <div className="flex items-start sm:items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-white shadow-md shadow-amber-600/20 ring-4 ring-amber-50 shrink-0">
                <Sparkles className="w-5 h-5 text-amber-100" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm sm:text-base font-extrabold uppercase text-slate-900 tracking-wider font-cinzel leading-snug">
                    Online Listing Perks & Privileges
                  </h3>
                  <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 whitespace-nowrap shrink-0">
                    {onlineListingPerks.length} Perks Configured
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  Customer-facing perks and advantages displayed in the mobile application for paid and direct online listings.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={savingRazorpay}
              onClick={handleSaveRazorpay}
              className="w-full sm:w-auto px-4 py-2 rounded-full bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white text-xs font-black uppercase tracking-wider shadow-md shadow-amber-600/20 hover:from-amber-600 hover:to-amber-800 transition-all active:scale-95 cursor-pointer border border-amber-400/40 whitespace-nowrap shrink-0"
            >
              {savingRazorpay ? 'Saving...' : razorpaySaveSuccess ? '✓ Saved!' : 'Save Perks'}
            </button>
          </div>

          <div className="space-y-2">
            {onlineListingPerks.map((perk, idx) => (
              <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-semibold text-slate-800">{perk}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setOnlineListingPerks(onlineListingPerks.filter((_, i) => i !== idx))}
                  className="text-slate-400 hover:text-red-600 p-1 rounded hover:bg-white cursor-pointer transition-colors"
                  title="Remove Perk"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Add New Perk Row */}
          <div className="flex items-center space-x-2 pt-1">
            <input
              type="text"
              value={newPerkText}
              onChange={(e) => setNewPerkText(e.target.value)}
              placeholder="Enter new perk description (e.g. VIP Concierge Support)..."
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (newPerkText.trim()) {
                    setOnlineListingPerks([...onlineListingPerks, newPerkText.trim()]);
                    setNewPerkText('');
                  }
                }
              }}
            />
            <button
              type="button"
              onClick={() => {
                if (newPerkText.trim()) {
                  setOnlineListingPerks([...onlineListingPerks, newPerkText.trim()]);
                  setNewPerkText('');
                }
              }}
              className="px-3.5 py-2 bg-slate-900 hover:bg-black text-amber-400 text-xs font-bold rounded-xl cursor-pointer active:scale-95 transition-all shadow-xs shrink-0"
            >
              + Add Perk
            </button>
          </div>
        </div>
      </div>
    );
  }