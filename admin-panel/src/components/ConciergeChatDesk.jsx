import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  MessageSquare, 
  Send, 
  User, 
  Phone, 
  Trash2, 
  Sparkles, 
  Clock, 
  ShieldCheck, 
  Search, 
  CheckCircle2, 
  CarFront,
  ChevronRight,
  ArrowLeft
} from 'lucide-react';
import { API_BASE_URL } from '../utils/format';

const QUICK_REPLIES = [
  "Welcome! How may I assist with your acquisition today?",
  "The vehicle is available for immediate 1-on-1 private inspection.",
  "Your appointment has been confirmed at the Flagship Gallery.",
  "Our appraisal team is evaluating your trade-in submission."
];

export default function ConciergeChatDesk({
  socket,
  adminUser,
  initialClientPhone,
  unreadPhones = [],
  onMarkPhoneRead,
  onClearUnread
}) {
  const [messages, setMessages] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [activeClientPhone, setActiveClientPhone] = useState(initialClientPhone || '');
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(initialClientPhone));
  const [readMsgIdByPhone, setReadMsgIdByPhone] = useState({});
  const [clientSearch, setClientSearch] = useState('');
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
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

  const fetchCustomers = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/customers`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setCustomers(data.data);
      }
    } catch (err) {
      console.error('Failed to load customers:', err);
    }
  };

  useEffect(() => {
    fetchMessages();
    fetchCustomers();
  }, []);

  useEffect(() => {
    if (initialClientPhone) {
      setActiveClientPhone(initialClientPhone);
      setMobileShowThread(true);
    }
  }, [initialClientPhone]);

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

    const handleCustomerCreated = (newCust) => {
      setCustomers(prev => {
        if (prev.some(c => c.id === newCust.id || c.phone === newCust.phone)) return prev;
        return [newCust, ...prev];
      });
    };

    const handleCustomerUpdated = (updated) => {
      setCustomers(prev => prev.map(c => c.id === updated.id ? updated : c));
    };

    const handleCustomerDeleted = ({ id }) => {
      setCustomers(prev => prev.filter(c => c.id !== id));
    };

    socket.on('concierge-vip-chat-msg', handleIncoming);
    socket.on('concierge-chat-cleared', handleClear);
    socket.on('customer-created', handleCustomerCreated);
    socket.on('customer-updated', handleCustomerUpdated);
    socket.on('customer-deleted', handleCustomerDeleted);

    return () => {
      socket.off('concierge-vip-chat-msg', handleIncoming);
      socket.off('concierge-chat-cleared', handleClear);
      socket.off('customer-created', handleCustomerCreated);
      socket.off('customer-updated', handleCustomerUpdated);
      socket.off('customer-deleted', handleCustomerDeleted);
    };
  }, [socket]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeClientPhone]);

  // Aggregate only real live clients from customer database & actual chat messages
  const clientsList = useMemo(() => {
    const map = new Map();

    // 1. Populate from registered customers in CRM
    if (customers && customers.length > 0) {
      customers.forEach(c => {
        if (!c.phone) return;
        map.set(c.phone, {
          id: c.id,
          name: c.name || 'VIP Client',
          phone: c.phone,
          tier: c.tier || 'VIP Black Card Tier',
          location: c.location || 'Mumbai - BKC Flagship',
          avatar: (c.name || 'VIP').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase(),
          status: 'Active VIP',
          lastMessage: '',
          lastTime: ''
        });
      });
    }

    // 2. Attach latest messages and include any active chatter
    messages.forEach(m => {
      if (!m.clientPhone) return;
      const phone = m.clientPhone;
      const name = m.clientName || 'VIP Client';
      const text = m.text || m.message || '';
      const time = m.timestamp || m.time || '';
      const isFromCustomer = m.sender !== 'concierge' && m.role !== 'concierge';
      const msgKey = m.id || `${time}-${text}`;

      const existing = map.get(phone) || {
        name,
        phone,
        tier: 'VIP Black Card Tier',
        location: 'Mumbai - BKC Flagship',
        avatar: name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase(),
        status: 'VIP Client'
      };

      existing.lastMessage = text;
      existing.lastTime = time;
      existing.lastMessageKey = msgKey;
      existing.isLastFromCustomer = isFromCustomer;
      map.set(phone, existing);
    });

    let list = Array.from(map.values()).map((c) => {
      const hasUnreadSocket = unreadPhones.includes(c.phone);
      const isPendingCustomer = Boolean(c.isLastFromCustomer && c.lastMessageKey && readMsgIdByPhone[c.phone] !== c.lastMessageKey);
      return {
        ...c,
        hasLiveMessage: hasUnreadSocket || isPendingCustomer
      };
    });
    if (clientSearch.trim()) {
      const q = clientSearch.toLowerCase();
      list = list.filter(c => c.name.toLowerCase().includes(q) || c.phone.includes(q));
    }
    return list;
  }, [customers, messages, clientSearch, unreadPhones, readMsgIdByPhone]);

  const activeClient = useMemo(() => {
    if (clientsList.length === 0) return null;
    return clientsList.find(c => c.phone === activeClientPhone) || clientsList[0];
  }, [clientsList, activeClientPhone]);

  const filteredMessages = useMemo(() => {
    if (!activeClient) return [];
    return messages.filter(m => {
      const phone = m.clientPhone;
      return phone === activeClient.phone;
    });
  }, [messages, activeClient]);

  const handleSend = async (textToSend) => {
    const text = (textToSend || inputText).trim();
    if (!text || isSending) return;

    setIsSending(true);
    try {
      const payload = {
        sender: 'concierge',
        role: 'concierge',
        text,
        message: text,
        clientName: activeClient.name,
        clientPhone: activeClient.phone
      };

      const res = await fetch(`${API_BASE_URL}/api/concierge-chat/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setInputText('');
        if (activeClient?.phone) {
          if (activeClient.lastMessageKey) {
            setReadMsgIdByPhone(prev => ({ ...prev, [activeClient.phone]: activeClient.lastMessageKey }));
          }
          if (onMarkPhoneRead) onMarkPhoneRead(activeClient.phone);
        }
      }
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setIsSending(false);
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm(`Clear chat thread history for ${activeClient.name}?`)) return;
    try {
      await fetch(`${API_BASE_URL}/api/concierge-chat/clear`, { method: 'DELETE' });
      setMessages([]);
      setReadMsgIdByPhone({});
      if (onClearUnread) onClearUnread();
    } catch (err) {
      console.error('Failed to clear chat:', err);
    }
  };

  return (
    <div className="p-3 sm:p-6 flex flex-col flex-1 h-full min-h-0 overflow-hidden space-y-2.5 sm:space-y-3 w-full">
      {/* Page Header (Hidden on mobile when inside an active chat thread) */}
      <div className={`${mobileShowThread && activeClient ? 'hidden md:flex' : 'flex'} items-center justify-between shrink-0`}>
        <div className="min-w-0 w-full">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-base sm:text-2xl font-extrabold text-slate-900 font-cinzel tracking-wide leading-tight">
              VIP Concierge Live Chat Desk
            </h1>
            <span className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-300 whitespace-nowrap shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
              <span>Online Dispatch</span>
            </span>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5 leading-snug">
            Real-time direct communication channel connecting AutoVault Lead Advisors with High-Net-Worth VIP clients.
          </p>
        </div>
      </div>

      {/* Split View Container: Fullscreen toggle on mobile (Directory vs Active Thread), Split Grid on Desktop */}
      <div className="flex-1 min-h-0 grid grid-cols-12 md:gap-4 lg:gap-6 bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {/* LEFT COLUMN: Customer Names / Directory */}
        <div className={`${mobileShowThread && activeClient ? 'hidden md:flex' : 'flex'} col-span-12 md:col-span-4 lg:col-span-4 md:border-r border-slate-200 flex-col h-full min-h-0 bg-slate-50/60 overflow-hidden`}>
          {/* Directory Header & Search */}
          <div className="p-3.5 border-b border-slate-200 bg-white space-y-2.5 shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center space-x-1.5">
                <User className="w-4 h-4 text-amber-600" />
                <span>VIP Clients ({clientsList.length})</span>
              </span>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                Direct Sync
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={clientSearch}
                onChange={(e) => setClientSearch(e.target.value)}
                placeholder="Search VIP client by name or phone..."
                className="w-full bg-slate-100 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
              />
            </div>
          </div>

          {/* Clients Scrollable List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2 space-y-1">
            {clientsList.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-center h-64 text-slate-400 space-y-2">
                <User className="w-10 h-10 text-slate-300 stroke-[1.5]" />
                <p className="text-xs font-bold text-slate-600">No VIP Clients</p>
                <p className="text-[11px] text-slate-400 max-w-xs">All customers deleted or no active chat sessions.</p>
              </div>
            ) : (
              clientsList.map((client) => {
                const isSelected = activeClient && client.phone === activeClient.phone;
                return (
                  <button
                    key={client.phone}
                    type="button"
                    onClick={() => {
                      setActiveClientPhone(client.phone);
                      setMobileShowThread(true);
                      if (client.lastMessageKey) {
                        setReadMsgIdByPhone(prev => ({ ...prev, [client.phone]: client.lastMessageKey }));
                      }
                      if (onMarkPhoneRead) onMarkPhoneRead(client.phone);
                    }}
                    className={`w-full p-3.5 rounded-2xl text-left transition-all flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500/15 border-2 border-amber-500 shadow-xs'
                        : 'hover:bg-white border-2 border-transparent'
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm shadow-xs flex-shrink-0 ${
                        isSelected
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}>
                        {client.avatar}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center space-x-1.5">
                          <h4 className="text-xs font-bold text-slate-900 truncate">
                            {client.name}
                          </h4>
                          {client.hasLiveMessage && (
                            <span
                              className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"
                              title="New message from customer"
                            ></span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono truncate">
                          {client.phone}
                        </p>
                        {client.lastMessage && (
                          <p className="text-[10px] text-slate-400 truncate mt-0.5 italic">
                            "{client.lastMessage}"
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end flex-shrink-0 ml-2">
                      {client.hasLiveMessage ? (
                        <span className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">
                          {client.lastTime || 'Live'}
                        </span>
                      ) : client.lastTime ? (
                        <span className="text-[10px] text-slate-400 font-medium">{client.lastTime}</span>
                      ) : null}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Active Chat Conversation */}
        {!activeClient ? (
          <div className="hidden md:flex col-span-12 md:col-span-8 lg:col-span-8 flex-col items-center justify-center h-full bg-slate-50/50 p-8 text-center space-y-3">
            <div className="w-16 h-16 rounded-3xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shadow-xs">
              <MessageSquare className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-800 font-cinzel">No VIP Client Selected</h3>
              <p className="text-xs text-slate-500 max-w-sm">
                {customers.length === 0 
                  ? 'All customers have been deleted. When a customer registers or chats via the mobile app, they will appear here in real time.'
                  : 'Select a customer from the directory on the left to start live conversation.'}
              </p>
            </div>
          </div>
        ) : (
          <div className={`${mobileShowThread ? 'flex' : 'hidden md:flex'} col-span-12 md:col-span-8 lg:col-span-8 flex-col h-full min-h-0 bg-white overflow-hidden`}>
            {/* Conversation Header */}
            <div className="p-3 sm:p-4 border-b border-slate-200 flex items-center justify-between gap-2 bg-white flex-shrink-0">
              <div className="flex items-center space-x-2.5 sm:space-x-3.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  className="md:hidden p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 shrink-0 cursor-pointer"
                  title="Back to VIP Clients"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-white font-bold text-sm sm:text-base shadow-sm font-cinzel shrink-0">
                  {activeClient.avatar}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-slate-900 font-cinzel truncate">
                    {activeClient.name}
                  </h3>
                  <div className="flex items-center space-x-2 text-xs text-slate-500 font-medium mt-0.5">
                    <span className="font-mono truncate">{activeClient.phone}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 border border-slate-200 transition-colors cursor-pointer"
                  title="Clear thread history"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages Feed */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-slate-50/40">
              {filteredMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shadow-xs">
                    <MessageSquare className="w-7 h-7" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 font-cinzel">
                      Direct VIP Concierge Channel
                    </h4>
                    <p className="text-xs text-slate-500 max-w-sm mt-1">
                      No active messages yet with <strong className="text-slate-800">{activeClient.name}</strong>. Send a personalized welcome message or pick a quick response below.
                    </p>
                  </div>
                </div>
              ) : (
                filteredMessages.map((m) => {
                  const textContent = (m.text || m.message || '').trim();
                  if (!textContent) return null;
                  const isConcierge = m.sender === 'concierge' || m.role === 'concierge';

                  return (
                    <div
                      key={m.id || `msg-${Math.random()}`}
                      className={`flex flex-col ${isConcierge ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center space-x-2 mb-1 px-1">
                        <span className={`text-[10px] font-bold ${isConcierge ? 'text-amber-800' : 'text-slate-700'}`}>
                          {isConcierge ? `AutoVault Concierge (${adminUser?.name || 'Alexander Drake'})` : activeClient.name}
                        </span>
                        <span className="text-[9px] text-slate-400">
                          {m.timestamp || m.time}
                        </span>
                      </div>

                      <div
                        className={`px-4 py-2.5 rounded-2xl text-xs max-w-md shadow-2xs leading-relaxed ${
                          isConcierge
                            ? 'bg-amber-600 text-white rounded-br-xs font-medium'
                            : 'bg-white text-slate-900 border border-slate-200 rounded-bl-xs'
                        }`}
                      >
                        {textContent}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Replies Strip */}
            <div className="px-3 py-2.5 bg-white border-t border-slate-100 flex items-center space-x-2 overflow-x-auto no-scrollbar flex-shrink-0">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex-shrink-0">
                Quick:
              </span>
              {QUICK_REPLIES.map((qr, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSend(qr)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-300 border border-slate-200 text-slate-700 text-[11px] sm:text-xs font-medium transition-all whitespace-nowrap cursor-pointer flex-shrink-0"
                >
                  + {qr}
                </button>
              ))}
            </div>

            {/* Message Input Box */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-2.5 sm:p-4 bg-white border-t border-slate-200 flex items-center gap-2 sm:gap-3 flex-shrink-0"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={`Reply to ${activeClient.name.split(' ')[0]}...`}
                className="flex-1 min-w-0 bg-slate-100 border border-slate-200 rounded-xl px-3.5 sm:px-4 py-2.5 sm:py-3 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isSending}
                className="px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white font-bold text-xs uppercase tracking-wider flex items-center space-x-1.5 shadow-md shadow-amber-600/20 transition-all cursor-pointer flex-shrink-0 whitespace-nowrap"
              >
                <span className="sm:hidden">{isSending ? '...' : 'Send'}</span>
                <span className="hidden sm:inline">{isSending ? 'Sending...' : 'Send Reply'}</span>
                <Send className="w-3.5 h-3.5 shrink-0" />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
