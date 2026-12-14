import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Send, 
  MessageSquare, 
  User, 
  Headphones, 
  Clock, 
  Sparkles, 
  Trash2, 
  Check, 
  CarFront, 
  Phone
} from 'lucide-react';
import { API_BASE_URL } from '../utils/format';

const QUICK_REPLIES = [
  "Welcome! How may I assist with your acquisition today?",
  "The vehicle is available for immediate 1-on-1 private inspection.",
  "Your appointment has been confirmed at the Flagship Gallery.",
  "Our appraisal team is evaluating your trade-in submission."
];

export default function AdminConciergeChatModal({ isOpen, onClose, socket, adminUser, clientName, clientPhone }) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [viewportBox, setViewportBox] = useState(null);
  const messagesEndRef = useRef(null);

  const fetchMessages = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/concierge-chat/messages`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setMessages(data.data);
      }
    } catch (err) {
      console.error('Failed to load chat messages:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchMessages();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!socket) return;

    const handleIncoming = (newMsg) => {
      setMessages(prev => {
        if (prev.some(m => m.id === newMsg.id)) return prev;
        return [...prev, newMsg];
      });
    };

    const handleClear = () => {
      setMessages([]);
    };

    socket.on('concierge-vip-chat-msg', handleIncoming);
    socket.on('concierge-chat-cleared', handleClear);

    return () => {
      socket.off('concierge-vip-chat-msg', handleIncoming);
      socket.off('concierge-chat-cleared', handleClear);
    };
  }, [socket]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Keep modal & reply bar flush above soft keyboard on mobile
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

  const handleSend = async (textToSend) => {
    const text = (textToSend || inputText).trim();
    if (!text || isSending) return;

    setIsSending(true);
    try {
      const targetName = clientName || messages.find(m => m.clientName)?.clientName || 'VIP Client';
      const targetPhone = clientPhone || messages.find(m => m.clientPhone)?.clientPhone || '';

      const payload = {
        sender: 'concierge',
        text,
        clientName: targetName,
        clientPhone: targetPhone
      };

      const res = await fetch(`${API_BASE_URL}/api/concierge-chat/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setInputText('');
      }
    } catch (err) {
      console.error('Failed to send admin chat reply:', err);
    } finally {
      setIsSending(false);
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm('Clear all VIP chat history?')) return;
    try {
      await fetch(`${API_BASE_URL}/api/concierge-chat/clear`, {
        method: 'DELETE'
      });
      setMessages([]);
    } catch (err) {
      console.error('Failed to clear chat:', err);
    }
  };

  return (
    <div
      style={viewportBox ? { top: `${viewportBox.offsetTop}px`, height: `${viewportBox.height}px`, bottom: 'auto' } : undefined}
      className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden animate-fadeIn"
    >
      <div className="w-full h-full bg-white flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-slate-950 font-black flex items-center justify-center font-cinzel text-sm shadow-xs">
              AV
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-bold font-cinzel tracking-wider text-amber-400">
                  VIP Concierge Chat Desk
                </h3>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">Live</span>
              </div>
              <p className="text-[11px] text-slate-300">
                Responding as <strong className="text-white">{adminUser?.name || 'Alexander Drake'}</strong> (Managing Director)
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleClearHistory}
              className="p-2 rounded-xl text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors cursor-pointer"
              title="Clear Chat History"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Client Context Bar */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-2 text-xs">
            <span className="text-slate-400 font-medium">Active VIP Client:</span>
            <span className="font-extrabold text-slate-900 font-cinzel">{clientName || messages.find(m => m.clientName)?.clientName || 'VIP Client'}</span>
            <span className="text-slate-400">•</span>
            <span className="text-slate-600 font-medium">{clientPhone || messages.find(m => m.clientPhone)?.clientPhone || 'Direct Channel'}</span>
          </div>
          <span className="text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full">
            VIP Black Card Tier
          </span>
        </div>

        {/* Messages Transcript */}
        <div className="flex-1 p-5 overflow-y-auto space-y-3.5 bg-white">
          {messages.length === 0 ? (
            <div className="text-center py-16 text-slate-400 space-y-2">
              <MessageSquare className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-xs font-semibold">No messages yet in this VIP session.</p>
              <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                Customer text messages from the mobile app will arrive here in real-time.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isAdmin = msg.sender === 'concierge';

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'} animate-fadeIn`}
                >
                  <span className="text-[10px] text-slate-400 font-medium mb-1 px-1">
                    {isAdmin ? 'AutoVault Concierge (You)' : (msg.clientName || 'VIP Customer')} • {msg.timestamp || 'Just now'}
                  </span>

                  <div
                    className={`max-w-[75%] p-3.5 rounded-2xl text-xs leading-relaxed shadow-2xs ${
                      isAdmin
                        ? 'bg-amber-600 text-white rounded-br-xs font-medium'
                        : 'bg-slate-100 text-slate-900 border border-slate-200 rounded-bl-xs font-medium'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Reply Pills */}
        <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center space-x-1.5 overflow-x-auto no-scrollbar shrink-0">
          <span className="text-[9.5px] font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1">
            Quick:
          </span>
          {QUICK_REPLIES.map((qr, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSend(qr)}
              className="text-[10.5px] font-medium bg-white hover:bg-amber-50 text-slate-700 hover:text-amber-900 border border-slate-200 hover:border-amber-300 px-2.5 py-1 rounded-lg shrink-0 transition-colors cursor-pointer"
            >
              + {qr}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          style={{ paddingBottom: viewportBox?.keyboardOpen ? '0.625rem' : 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
          className="px-3 pt-3 bg-white border-t border-slate-200 flex items-center space-x-2 shrink-0"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onFocus={() => setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 150)}
            placeholder="Type your reply to the VIP client..."
            className="flex-1 bg-slate-100 border border-slate-200 rounded-2xl px-4 py-2.5 text-base sm:text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isSending}
            className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer disabled:opacity-40 shadow-xs"
          >
            <span>Send Reply</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
