import React, { useState, useEffect, useRef } from 'react';
import { X, Send, MessageSquare, Sparkles, CheckCircle2, ShieldCheck, User } from 'lucide-react';
import { API_BASE_URL } from '../utils/format';

export default function ConciergeChatModal({ isOpen, onClose, currentUser, socket, settings }) {
  const welcomeMsg = {
    id: 'welcome-1',
    sender: 'AutoVault Concierge',
    role: 'concierge',
    message: `Welcome, ${currentUser?.name || 'Sir / Madam'}. I am Alexander Drake, your dedicated AutoVault VIP Concierge. How may I assist with your automotive acquisition or private inspection today?`,
    text: `Welcome, ${currentUser?.name || 'Sir / Madam'}. I am Alexander Drake, your dedicated AutoVault VIP Concierge. How may I assist with your automotive acquisition or private inspection today?`,
    time: 'Just now',
    timestamp: 'Just now'
  };

  const [messages, setMessages] = useState([welcomeMsg]);
  const [chatInput, setChatInput] = useState('');
  const [viewportBox, setViewportBox] = useState(null);
  const messagesEndRef = useRef(null);

  const clientName = currentUser?.name || 'VIP Client';

  const fetchChatHistory = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/concierge-chat/messages`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        setMessages([welcomeMsg, ...data.data]);
      }
    } catch (err) {
      console.warn('Could not fetch concierge chat history:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchChatHistory();
    }
  }, [isOpen]);

  useEffect(() => {
    if (socket) {
      const handleIncomingMessage = (data) => {
        if (!data || (!data.text && !data.message)) return;
        setMessages(prev => {
          if (prev.some(m => m.id === data.id)) return prev;
          return [...prev, data];
        });
      };

      const handleClear = () => {
        setMessages([welcomeMsg]);
      };

      socket.on('concierge-vip-chat-msg', handleIncomingMessage);
      socket.on('concierge-chat-cleared', handleClear);

      return () => {
        socket.off('concierge-vip-chat-msg', handleIncomingMessage);
        socket.off('concierge-chat-cleared', handleClear);
      };
    }
  }, [socket]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Keep the chat modal and input box flush above the mobile soft keyboard
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') {
      setViewportBox(null);
      return;
    }
    const vv = window.visualViewport;
    if (!vv) return;

    let blurTimer = null;
    const syncViewport = () => {
      const isMobile = window.innerWidth <= 768 || /Android|webOS|iPhone|iPad|iPod/i.test(navigator.userAgent);
      if (!isMobile) {
        setViewportBox(null);
        return;
      }
      const layoutHeight = document.documentElement?.clientHeight || window.innerHeight;
      const keyboardOpen = (layoutHeight - vv.height) > 80;
      setViewportBox({
        height: Math.round(vv.height),
        offsetTop: Math.max(0, Math.round(vv.offsetTop || 0)),
        keyboardOpen
      });
    };

    const handleFocusOut = () => {
      blurTimer = setTimeout(syncViewport, 120);
    };

    syncViewport();
    vv.addEventListener('resize', syncViewport);
    vv.addEventListener('scroll', syncViewport);
    window.addEventListener('focusin', syncViewport);
    window.addEventListener('focusout', handleFocusOut);
    return () => {
      if (blurTimer) clearTimeout(blurTimer);
      vv.removeEventListener('resize', syncViewport);
      vv.removeEventListener('scroll', syncViewport);
      window.removeEventListener('focusin', syncViewport);
      window.removeEventListener('focusout', handleFocusOut);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && viewportBox?.keyboardOpen) {
      const t = setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
      return () => clearTimeout(t);
    }
  }, [isOpen, viewportBox?.height, viewportBox?.keyboardOpen]);

  if (!isOpen) return null;

  const handleSendMessage = (e) => {
    e.preventDefault();
    const content = chatInput.trim();
    if (!content) return;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newMsg = {
      id: `msg-${Date.now()}`,
      sender: clientName,
      role: 'customer',
      phone: currentUser?.phone || '',
      message: content,
      text: content,
      time: timeStr,
      timestamp: timeStr,
      clientName,
      clientPhone: currentUser?.phone || ''
    };

    setMessages(prev => [...prev, newMsg]);

    if (socket) {
      socket.emit('concierge-vip-chat-msg', newMsg);
    }

    setChatInput('');
  };

  const QUICK_QUESTIONS = [
    'Check immediate availability for Porsche 911 GT3',
    'Book private Mumbai BKC showroom viewing',
    'Request bespoke trade-in valuation'
  ];

  return (
    <div 
      onClick={onClose}
      style={viewportBox ? { top: `${viewportBox.offsetTop}px`, height: `${viewportBox.height}px`, bottom: 'auto' } : undefined}
      className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden animate-fadeIn"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="w-full h-full bg-white flex flex-col overflow-hidden max-w-2xl mx-auto"
      >
        {/* Header - Centered Popup with safe-area spacing so it never truncates */}
        <div
          className="p-4 bg-slate-900 text-white flex items-center justify-between flex-shrink-0 border-b border-slate-800"
          style={!viewportBox?.keyboardOpen ? { paddingTop: 'max(1rem, env(safe-area-inset-top, 0px))' } : undefined}
        >
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-white shadow-md font-cinzel font-bold text-sm shrink-0">
              {settings?.brandName ? settings.brandName.slice(0, 2).toUpperCase() : 'AV'}
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-1.5">
                <h3 className="text-sm font-bold font-cinzel tracking-wider text-white truncate">VIP Concierge Desk</h3>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
              </div>
              <p className="text-[10px] text-amber-400 font-medium truncate max-w-[210px]">
                Client: {clientName} • Dedicated Advisor Online
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-white">
          {messages.map((m) => {
            const textContent = (m.message || m.text || '').trim();
            if (!textContent) return null;
            const isSelf = m.role === 'customer' || m.sender === clientName || m.sender === 'user';
            const displayTime = m.time || m.timestamp || 'Just now';

            return (
              <div key={m.id || `msg-${Math.random()}`} className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                <div className="flex items-center space-x-1.5 mb-1 px-1">
                  <span className={`text-[10px] font-bold ${isSelf ? 'text-amber-800' : 'text-slate-700'}`}>
                    {isSelf ? 'You' : m.sender}
                  </span>
                  <span className="text-[9px] text-slate-400">{displayTime}</span>
                </div>
                <div
                  className={`px-4 py-2.5 rounded-2xl text-xs max-w-[85%] shadow-2xs leading-relaxed ${
                    isSelf
                      ? 'bg-amber-600 text-white rounded-br-xs font-medium'
                      : 'bg-white text-slate-900 border border-slate-200 rounded-bl-xs'
                  }`}
                >
                  {textContent}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input */}
        <form
          onSubmit={handleSendMessage}
          style={{ paddingBottom: viewportBox?.keyboardOpen ? '0.625rem' : 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
          className="px-3 pt-3 bg-white border-t border-slate-200 flex items-center space-x-2 flex-shrink-0"
        >
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onFocus={() => setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 150)}
            placeholder={`Message concierge as ${clientName.split(' ')[0]}...`}
            className="flex-1 bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-base sm:text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
          />
          <button
            type="submit"
            disabled={!chatInput.trim()}
            className="p-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white shadow-sm transition-all cursor-pointer flex-shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}