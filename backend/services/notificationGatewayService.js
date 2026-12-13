const fs = require('fs');
const path = require('path');
const { dataDir } = require('../storageConfig');

const CONFIG_PATH = path.join(dataDir, 'notification_gateways.json');

const DEFAULT_CONFIG = {
  activeSmsProvider: 'fast2sms', // 'fast2sms' | 'msg91' | 'demo'
  activeWhatsappProvider: 'msg91', // 'msg91' | 'meta' | 'fast2sms' | 'demo'
  enableLiveDispatch: true,
  fast2sms: {
    enabled: true,
    apiKey: process.env.FAST2SMS_API_KEY || '',
    senderId: 'BBYAMR',
    route: 'dlt', // 'dlt' | 'otp'
    dltId: '224854',
    templateId: '224854',
    entityId: ''
  },
  msg91: {
    enabled: true,
    authKey: process.env.MSG91_AUTH_KEY || '',
    senderId: 'AUTOVLT',
    smsTemplateId: 'otpauto',
    whatsappIntegratedNumber: '918838495661',
    whatsappTemplateName: 'otpauto',
    whatsappTemplateId: 'otpauto',
    whatsappLanguageCode: 'en',
    whatsappNamespace: ''
  },
  meta: {
    phoneNumberId: process.env.WHATSAPP_META_PHONE_NUMBER_ID || '',
    accessToken: process.env.WHATSAPP_META_ACCESS_TOKEN || '',
    templateName: 'dashit_otp',
    languageCode: 'en_US'
  },
  gmail: {
    enabled: true,
    senderEmail: 'care@babyamore.in',
    clientId: process.env.GMAIL_CLIENT_ID || '',
    clientSecret: process.env.GMAIL_CLIENT_SECRET || '',
    refreshToken: process.env.GMAIL_REFRESH_TOKEN || '',
    accessToken: process.env.GMAIL_ACCESS_TOKEN || '',
    apiKey: process.env.GMAIL_API_KEY || '',
    defaultSubject: 'AutoVault VIP Concierge Confirmation'
  }
};

function getGatewayConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const data = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
      return {
        ...DEFAULT_CONFIG,
        ...data,
        fast2sms: { ...DEFAULT_CONFIG.fast2sms, ...(data.fast2sms || {}) },
        msg91: { ...DEFAULT_CONFIG.msg91, ...(data.msg91 || {}) },
        meta: { ...DEFAULT_CONFIG.meta, ...(data.meta || {}) },
        gmail: { ...DEFAULT_CONFIG.gmail, ...(data.gmail || {}) }
      };
    }
  } catch (err) {
    console.warn('[NotificationGateway] Error reading config file, using defaults:', err.message);
  }
  return DEFAULT_CONFIG;
}

function updateGatewayConfig(newConfig) {
  const current = getGatewayConfig();
  const merged = {
    ...current,
    ...newConfig,
    fast2sms: { ...current.fast2sms, ...(newConfig.fast2sms || {}) },
    msg91: { ...current.msg91, ...(newConfig.msg91 || {}) },
    meta: { ...current.meta, ...(newConfig.meta || {}) },
    gmail: { ...current.gmail, ...(newConfig.gmail || {}) }
  };
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(merged, null, 2), 'utf8');
  return merged;
}

/**
 * Clean phone to last 10 digits as used in Dashit app
 */
function normalizeIndianPhone(phone) {
  if (!phone) return '';
  return String(phone).replace(/\D/g, '').slice(-10);
}

/**
 * Dispatch SMS OTP using Dashit logic (Fast2SMS DLT/OTP or MSG91)
 */
async function sendSMS({ phone, otp, message, forceLive = false }) {
  const config = getGatewayConfig();
  const cleanPhone = normalizeIndianPhone(phone);
  const provider = (config.activeSmsProvider || 'fast2sms').toLowerCase();

  if (!cleanPhone || cleanPhone.length !== 10) {
    return { success: false, message: 'Invalid 10-digit mobile number' };
  }

  console.log(`[SMS Gateway] Dispatching OTP ${otp} to +91${cleanPhone} via ${provider}`);

  // 1. FAST2SMS Provider (Dashit logic)
  if (provider === 'fast2sms') {
    if (config.fast2sms?.enabled === false) {
      return {
        success: false,
        channel: 'SMS',
        provider: 'fast2sms',
        error: 'Fast2SMS service is disabled in Admin Gateway settings'
      };
    }
    const apiKey = config.fast2sms?.apiKey || process.env.FAST2SMS_API_KEY || '';
    const route = config.fast2sms?.route || 'dlt';
    const senderId = config.fast2sms?.senderId || 'BBYAMR';
    const dltId = config.fast2sms?.dltId || config.fast2sms?.templateId || '224854';

    if (!apiKey) {
      console.warn('[Fast2SMS] Missing API Key. Simulated dispatch.');
      return {
        success: true,
        simulated: true,
        channel: 'SMS',
        provider: 'fast2sms',
        message: `Fast2SMS simulated dispatch of OTP ${otp} to +91 ${cleanPhone}`
      };
    }

    try {
      // Helper function to call Fast2SMS GET API
      const executeFast2SMS = async (useDlt) => {
        let url;
        if (useDlt && senderId && dltId) {
          url = `https://www.fast2sms.com/dev/bulkV2?authorization=${encodeURIComponent(apiKey)}&sender_id=${encodeURIComponent(senderId)}&message=${encodeURIComponent(dltId)}&variables_values=${encodeURIComponent(otp)}&route=dlt&numbers=${cleanPhone}`;
        } else {
          url = `https://www.fast2sms.com/dev/bulkV2?authorization=${encodeURIComponent(apiKey)}&variables_values=${encodeURIComponent(otp)}&route=otp&numbers=${cleanPhone}`;
        }

        console.log(`[Fast2SMS GET] Requesting: ${url.replace(apiKey, 'REDACTED_API_KEY')}`);
        const res = await fetch(url, {
          method: 'GET',
          headers: {
            'cache-control': 'no-cache'
          }
        });

        const data = await res.json().catch(() => ({}));
        return { res, data, useDlt };
      };

      // Try primary route based on config
      const primaryIsDlt = route === 'dlt' || Boolean(senderId && dltId);
      let attempt = await executeFast2SMS(primaryIsDlt);
      console.log('[Fast2SMS Primary Response]:', attempt.res.status, attempt.data);

      // If status_code indicates OTP verification required (e.g. 996) or failed and DLT available, retry with DLT
      if ((!attempt.res.ok || attempt.data?.return === false || attempt.data?.status_code === 996) && !primaryIsDlt && senderId && dltId) {
        console.log('[Fast2SMS Fallback] Retrying with DLT route...');
        attempt = await executeFast2SMS(true);
        console.log('[Fast2SMS DLT Fallback Response]:', attempt.res.status, attempt.data);
      } else if ((!attempt.res.ok || attempt.data?.return === false) && primaryIsDlt) {
        console.log('[Fast2SMS Fallback] DLT failed, retrying with quick OTP route...');
        const secondary = await executeFast2SMS(false);
        if (secondary.res.ok && secondary.data?.return === true) {
          attempt = secondary;
          console.log('[Fast2SMS Quick OTP Fallback Success]:', attempt.data);
        }
      }

      if (attempt.res.ok && attempt.data?.return === true) {
        const msg = Array.isArray(attempt.data?.message) ? attempt.data.message.join(', ') : (attempt.data?.message || 'SMS sent successfully');
        return {
          success: true,
          channel: 'SMS',
          provider: 'fast2sms',
          messageId: attempt.data?.request_id,
          message: msg,
          details: attempt.data
        };
      }

      const errMsg = Array.isArray(attempt.data?.message)
        ? attempt.data.message.join(', ')
        : (typeof attempt.data?.message === 'string' ? attempt.data.message : 'Fast2SMS dispatch failed');

      console.warn('[Fast2SMS Error Response]:', errMsg);
      return {
        success: false,
        channel: 'SMS',
        provider: 'fast2sms',
        error: errMsg,
        details: attempt.data
      };
    } catch (err) {
      console.error('[Fast2SMS Dispatch Exception]:', err);
      return {
        success: false,
        channel: 'SMS',
        provider: 'fast2sms',
        error: err.message || 'Fast2SMS network failure'
      };
    }
  }

  // 2. MSG91 SMS Provider (Dashit logic)
  if (provider === 'msg91') {
    if (config.msg91?.enabled === false) {
      return {
        success: false,
        channel: 'SMS',
        provider: 'msg91',
        error: 'MSG91 service is disabled in Admin Gateway settings'
      };
    }
    const authKey = config.msg91?.authKey || process.env.MSG91_AUTH_KEY || '';
    const templateId = config.msg91?.smsTemplateId || 'otpauto';

    if (!authKey) {
      console.warn('[MSG91 SMS] Missing Auth Key. Simulated dispatch.');
      return {
        success: true,
        simulated: true,
        channel: 'SMS',
        provider: 'msg91',
        message: `MSG91 simulated dispatch of OTP ${otp} to +91 ${cleanPhone}`
      };
    }

    try {
      const url = `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(templateId)}&mobile=91${cleanPhone}&authkey=${encodeURIComponent(authKey)}&otp=${encodeURIComponent(otp)}`;
      console.log(`[MSG91 SMS] Dispatching to 91${cleanPhone}...`);
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await res.json().catch(() => ({}));
      console.log('[MSG91 SMS Response]:', res.status, data);

      if (!res.ok || data?.type === 'error') {
        return {
          success: false,
          channel: 'SMS',
          provider: 'msg91',
          error: data?.message || `MSG91 dispatch failed (${res.status})`,
          details: data
        };
      }

      return {
        success: true,
        channel: 'SMS',
        provider: 'msg91',
        messageId: data?.request_id || data?.message_id,
        message: data?.message || 'MSG91 OTP sent successfully',
        details: data
      };
    } catch (err) {
      console.error('[MSG91 SMS Exception]:', err);
      return {
        success: false,
        channel: 'SMS',
        provider: 'msg91',
        error: err.message || 'MSG91 SMS network failure'
      };
    }
  }

  // 3. Fallback / Demo Mode
  return {
    success: true,
    simulated: true,
    channel: 'SMS',
    provider: 'demo',
    message: `Demo OTP ${otp} logged for +91 ${cleanPhone}`
  };
}

/**
 * Dispatch WhatsApp OTP using Dashit 3-tier logic:
 * Tier 1: MSG91 WhatsApp Outbound Message API (template + body + button parameter)
 * Tier 2: MSG91 Flow API (template_id hexadecimal)
 * Tier 3: MSG91 OTP API fallback
 */
async function sendWhatsApp({ phone, otp, message, templateName, forceLive = false }) {
  const config = getGatewayConfig();
  const cleanPhone = normalizeIndianPhone(phone);
  const provider = (config.activeWhatsappProvider || 'msg91').toLowerCase();

  if (!cleanPhone || cleanPhone.length !== 10) {
    return { success: false, message: 'Invalid 10-digit mobile number' };
  }

  console.log(`[WhatsApp Gateway] Dispatching OTP ${otp} to +91${cleanPhone} via ${provider}`);

  // 1. MSG91 WHATSAPP PROVIDER (Exact Dashit implementation)
  if (provider === 'msg91') {
    if (config.msg91?.enabled === false) {
      return {
        success: false,
        channel: 'WHATSAPP',
        provider: 'msg91',
        error: 'MSG91 WhatsApp service is disabled in Admin Gateway settings'
      };
    }
    const authKey = config.msg91?.authKey || process.env.MSG91_AUTH_KEY || '';
    const integratedNumber = config.msg91?.whatsappIntegratedNumber || '918838495661';
    const activeTemplate = templateName || config.msg91?.whatsappTemplateName || config.msg91?.whatsappTemplateId || 'otpauto';
    const templateId = config.msg91?.whatsappTemplateId || config.msg91?.smsTemplateId || activeTemplate;
    const langCode = config.msg91?.whatsappLanguageCode || 'en';

    if (!authKey) {
      console.warn('[MSG91 WhatsApp] Missing Auth Key. Simulated dispatch.');
      return {
        success: true,
        simulated: true,
        channel: 'WHATSAPP',
        provider: 'msg91',
        message: `MSG91 WhatsApp simulated OTP ${otp} sent to +91 ${cleanPhone}`
      };
    }

    try {
      // Step 1: Try MSG91 WhatsApp Outbound Message API
      if (integratedNumber) {
        const outboundUrl = 'https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/';
        
        // Helper to post outbound payload
        const postOutbound = async (withButton) => {
          const components = [
            {
              type: 'body',
              parameters: [
                {
                  type: 'text',
                  text: String(otp)
                }
              ]
            }
          ];

          if (withButton) {
            components.push({
              type: 'button',
              sub_type: 'url',
              index: '0',
              parameters: [
                {
                  type: 'text',
                  text: String(otp)
                }
              ]
            });
          }

          const outboundPayload = {
            integrated_number: integratedNumber.replace(/\D/g, ''),
            content_type: 'template',
            payload: {
              messaging_product: 'whatsapp',
              recipient_type: 'individual',
              to: `91${cleanPhone}`,
              type: 'template',
              template: {
                name: activeTemplate,
                language: {
                  code: langCode,
                  policy: 'deterministic'
                },
                components
              }
            }
          };

          const outboundRes = await fetch(outboundUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              authkey: authKey
            },
            body: JSON.stringify(outboundPayload)
          });

          const outboundData = await outboundRes.json().catch(() => ({}));
          return { res: outboundRes, data: outboundData };
        };

        // Try with button parameter first (Dashit standard)
        console.log(`[MSG91 WhatsApp] Sending Outbound Template "${activeTemplate}" with button parameter to 91${cleanPhone}...`);
        let outbound = await postOutbound(true);
        console.log('[MSG91 WhatsApp Outbound Response]:', outbound.res.status, outbound.data);

        if (outbound.res.ok && (outbound.data?.status === 'success' || outbound.data?.hasError === false || outbound.data?.data?.message_uuid)) {
          return {
            success: true,
            channel: 'WHATSAPP',
            provider: 'msg91',
            messageId: outbound.data?.data?.message_uuid || outbound.data?.request_id,
            message: outbound.data?.data?.message || 'MSG91 WhatsApp message dispatched',
            details: outbound.data
          };
        }

        // If button caused an error or mismatch, retry without button component
        if (outbound.data?.errors || outbound.data?.message) {
          console.log('[MSG91 WhatsApp] Outbound with button reported error, retrying without button...');
          const retryOutbound = await postOutbound(false);
          console.log('[MSG91 WhatsApp Retry Response]:', retryOutbound.res.status, retryOutbound.data);

          if (retryOutbound.res.ok && (retryOutbound.data?.status === 'success' || retryOutbound.data?.hasError === false || retryOutbound.data?.data?.message_uuid)) {
            return {
              success: true,
              channel: 'WHATSAPP',
              provider: 'msg91',
              messageId: retryOutbound.data?.data?.message_uuid || retryOutbound.data?.request_id,
              message: retryOutbound.data?.data?.message || 'MSG91 WhatsApp message dispatched',
              details: retryOutbound.data
            };
          }
        }
      }

      // Step 2: If 24-character hexadecimal Flow ID or standard template ID
      if (templateId && templateId.length >= 10 && /^[0-9a-fA-F]+$/.test(templateId)) {
        console.log(`[MSG91 Flow] Attempting Flow API with templateId ${templateId}...`);
        const flowUrl = 'https://control.msg91.com/api/v5/flow/';
        const flowRes = await fetch(flowUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            authkey: authKey
          },
          body: JSON.stringify({
            template_id: templateId,
            short_url: '0',
            recipients: [
              {
                mobiles: `91${cleanPhone}`,
                otp: String(otp),
                OTP: String(otp),
                code: String(otp)
              }
            ]
          })
        });

        const flowData = await flowRes.json().catch(() => ({}));
        console.log('[MSG91 Flow Response]:', flowRes.status, flowData);

        if (flowRes.ok && flowData?.type !== 'error') {
          return {
            success: true,
            channel: 'WHATSAPP',
            provider: 'msg91',
            messageId: flowData?.message || flowData?.request_id,
            message: 'MSG91 Flow OTP dispatched',
            details: flowData
          };
        }
      }

      // Step 3: Fallback to MSG91 OTP API
      console.log(`[MSG91 OTP Fallback] Attempting OTP API for 91${cleanPhone}...`);
      const otpUrl = `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(templateId || activeTemplate)}&mobile=91${cleanPhone}&authkey=${encodeURIComponent(authKey)}&otp=${encodeURIComponent(otp)}`;
      const otpRes = await fetch(otpUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          authkey: authKey
        }
      });

      const otpData = await otpRes.json().catch(() => ({}));
      console.log('[MSG91 OTP API Response]:', otpRes.status, otpData);

      if (!otpRes.ok || otpData?.type === 'error') {
        return {
          success: false,
          channel: 'WHATSAPP',
          provider: 'msg91',
          error: otpData?.message || `MSG91 WhatsApp dispatch error (${otpRes.status})`,
          details: otpData
        };
      }

      return {
        success: true,
        channel: 'WHATSAPP',
        provider: 'msg91',
        messageId: otpData?.request_id || otpData?.message_id,
        message: otpData?.message || 'MSG91 OTP sent successfully',
        details: otpData
      };
    } catch (err) {
      console.error('[MSG91 WhatsApp Exception]:', err);
      return {
        success: false,
        channel: 'WHATSAPP',
        provider: 'msg91',
        error: err.message || 'MSG91 WhatsApp network failure'
      };
    }
  }

  // 2. META CLOUD API (Supported in Dashit)
  if (provider === 'meta' || provider === 'meta_cloud') {
    const phoneId = config.meta?.phoneNumberId || process.env.WHATSAPP_META_PHONE_NUMBER_ID;
    const token = config.meta?.accessToken || process.env.WHATSAPP_META_ACCESS_TOKEN;
    const metaTemplate = config.meta?.templateName || 'dashit_otp';
    const lang = config.meta?.languageCode || 'en_US';

    if (!phoneId || !token) {
      console.warn('[Meta Cloud API] Missing Phone ID or Access Token. Simulated dispatch.');
      return {
        success: true,
        simulated: true,
        channel: 'WHATSAPP',
        provider: 'meta_cloud',
        message: `Meta Cloud API simulated OTP ${otp} to +91 ${cleanPhone}`
      };
    }

    try {
      const url = `https://graph.facebook.com/v20.0/${phoneId}/messages`;
      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: `91${cleanPhone}`,
        type: 'template',
        template: {
          name: metaTemplate,
          language: { code: lang },
          components: [
            {
              type: 'body',
              parameters: [{ type: 'text', text: String(otp) }]
            },
            {
              type: 'button',
              sub_type: 'url',
              index: '0',
              parameters: [{ type: 'text', text: String(otp) }]
            }
          ]
        }
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          channel: 'WHATSAPP',
          provider: 'meta_cloud',
          error: data?.error?.message || `Meta Cloud API error (${res.status})`,
          details: data
        };
      }

      return {
        success: true,
        channel: 'WHATSAPP',
        provider: 'meta_cloud',
        messageId: data?.messages?.[0]?.id,
        details: data
      };
    } catch (err) {
      return {
        success: false,
        channel: 'WHATSAPP',
        provider: 'meta_cloud',
        error: err.message
      };
    }
  }

  // 3. Fallback / Demo Mode
  return {
    success: true,
    simulated: true,
    channel: 'WHATSAPP',
    provider: 'demo',
    message: `Demo OTP ${otp} logged for +91 ${cleanPhone}`
  };
}

/**
 * Dispatch Email via Google Gmail REST API (v1/users/me/messages/send)
 */
async function sendGmailEmail({ to, subject, bodyHtml, bodyText }) {
  const config = getGatewayConfig();
  const gmail = config.gmail || {};

  if (gmail.enabled === false) {
    return { success: false, provider: 'gmail-rest-api', error: 'Gmail REST API service is disabled in Admin Gateway settings' };
  }

  if (!to || !to.includes('@')) {
    return { success: false, message: 'Invalid recipient email address' };
  }

  const sender = gmail.senderEmail || 'care@babyamore.in';
  const mailSubject = subject || gmail.defaultSubject || 'AutoVault VIP Notification';
  const contentHtml = bodyHtml || `<div style="font-family: sans-serif; padding: 20px; background: #0f172a; color: #fff;">
    <h2 style="color: #f59e0b; margin-top: 0;">AUTOVAULT VIP CONCIERGE</h2>
    <p style="font-size: 14px; color: #cbd5e1;">${bodyText || 'Your VIP authentication code and appointment details have been secured.'}</p>
    <div style="margin-top: 20px; padding: 12px 18px; background: #1e293b; border-radius: 8px; font-size: 12px; color: #94a3b8;">
      Protected via AutoVault Bespoke Security
    </div>
  </div>`;

  let accessToken = gmail.accessToken;

  // Refresh token exchange if access token expired or absent
  if (!accessToken && gmail.refreshToken && gmail.clientId && gmail.clientSecret) {
    try {
      console.log('[Gmail REST API] Refreshing access token via oauth2.googleapis.com...');
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: gmail.clientId,
          client_secret: gmail.clientSecret,
          refresh_token: gmail.refreshToken,
          grant_type: 'refresh_token'
        })
      });
      const tokenData = await tokenRes.json();
      if (tokenData.access_token) {
        accessToken = tokenData.access_token;
      }
    } catch (e) {
      console.warn('[Gmail REST API] Token refresh warning:', e.message);
    }
  }

  // If no live access token or API credentials, return simulation
  if (!accessToken && !gmail.apiKey) {
    console.log(`[Gmail REST API SIMULATED] To: ${to} | Subject: "${mailSubject}" | Sender: ${sender}`);
    return {
      success: true,
      simulated: true,
      provider: 'gmail-rest-api',
      sender,
      to,
      subject: mailSubject,
      message: `Gmail REST API simulated dispatch to ${to} (${mailSubject})`
    };
  }

  try {
    console.log(`[Gmail REST API LIVE] Dispatching email to ${to} via Google API...`);
    const utf8Subject = `=?utf-8?B?${Buffer.from(mailSubject).toString('base64')}?=`;
    const messageParts = [
      `From: AutoVault Concierge <${sender}>`,
      `To: <${to}>`,
      `Subject: ${utf8Subject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset=utf-8',
      'Content-Transfer-Encoding: 7bit',
      '',
      contentHtml
    ];
    const rawMessage = messageParts.join('\r\n');
    const base64UrlMessage = Buffer.from(rawMessage)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    const endpoint = gmail.apiKey 
      ? `https://gmail.googleapis.com/gmail/v1/users/me/messages/send?key=${encodeURIComponent(gmail.apiKey)}`
      : 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

    const headers = { 'Content-Type': 'application/json' };
    if (accessToken) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ raw: base64UrlMessage })
    });

    const data = await response.json();
    console.log('[Gmail REST API Response]', data);

    if (!response.ok) {
      return {
        success: false,
        provider: 'gmail-rest-api',
        error: data.error ? data.error.message : 'Failed to send message via Gmail REST API',
        gatewayResponse: data
      };
    }

    return {
      success: true,
      provider: 'gmail-rest-api',
      messageId: data.id,
      threadId: data.threadId,
      labelIds: data.labelIds,
      message: `Email successfully sent to ${to} via Gmail REST API (Message ID: ${data.id})`
    };
  } catch (err) {
    console.error('[Gmail REST API Error]', err);
    return { success: false, provider: 'gmail-rest-api', error: err.message };
  }
}

module.exports = {
  getGatewayConfig,
  updateGatewayConfig,
  sendSMS,
  sendWhatsApp,
  sendGmailEmail,
  normalizeIndianPhone
};
