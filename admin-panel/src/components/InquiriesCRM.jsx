import React, { useState } from 'react';
import { 
  Video, 
  Phone, 
  Mail, 
  Clock, 
  Search,
  CheckCircle2,
  Calendar,
  Building2,
  Sparkles,
  Check
} from 'lucide-react';

export default function InquiriesCRM({ inquiries = [], onUpdateInquiryStatus, onLaunchCallForInquiry }) {
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'test-drive', 'video'
  const [searchTerm, setSearchTerm] = useState('');

  const testDriveCount = inquiries.filter(i => !i.type?.includes('Video')).length;
  const videoCount = inquiries.filter(i => i.type?.includes('Video')).length;

  const filtered = inquiries.filter(inq => {
    let matchesTab = true;
    if (activeTab === 'test-drive') {
      matchesTab = !inq.type?.includes('Video');
    } else if (activeTab === 'video') {
      matchesTab = inq.type?.includes('Video');
    }

    const matchesSearch = 
      inq.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inq.carTitle?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inq.customerEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inq.customerPhone?.toLowerCase().includes(searchTerm.toLowerCase());
      
    return matchesTab && matchesSearch;
  });

  return (
    <div className="p-2 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6 w-full">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-cinzel">VIP Consultation & Inquiries CRM</h2>
          <p className="text-xs text-slate-500 font-medium">Manage client test-drives, trade-ins, and scheduled 1-on-1 video walkthroughs</p>
        </div>
        <div className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200">
          Total Bookings: <span className="text-amber-700 font-black">{inquiries.length}</span>
        </div>
      </div>

      {/* TABS: Separate Tabs for Test Drive and 1-on-1 Video */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center space-x-2 transition-all cursor-pointer ${
            activeTab === 'all'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300'
          }`}
        >
          <span>All Bookings</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
            activeTab === 'all' ? 'bg-amber-700/80 text-white' : 'bg-slate-100 text-slate-600'
          }`}>
            {inquiries.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('test-drive')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center space-x-2 transition-all cursor-pointer ${
            activeTab === 'test-drive'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Test Drive Bookings</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
            activeTab === 'test-drive' ? 'bg-amber-700/80 text-white' : 'bg-amber-50 text-amber-700'
          }`}>
            {testDriveCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('video')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center space-x-2 transition-all cursor-pointer ${
            activeTab === 'video'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300'
          }`}
        >
          <Video className="w-3.5 h-3.5" />
          <span>1-on-1 Video Walkthroughs</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
            activeTab === 'video' ? 'bg-amber-700/80 text-white' : 'bg-blue-50 text-blue-700'
          }`}>
            {videoCount}
          </span>
        </button>
      </div>

      {/* Search Input */}
      <div className="relative bg-white p-2.5 rounded-2xl border border-slate-200 shadow-xs">
        <Search className="w-4 h-4 text-slate-400 absolute left-5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by client name, email, phone number, or vehicle model..."
          className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
        />
      </div>

      {/* Inquiry Cards Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 p-8 space-y-2">
          <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
          <h4 className="text-sm font-bold text-slate-800">No Bookings Found</h4>
          <p className="text-xs text-slate-500">No inquiries match the current search or tab filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((inq) => {
            const isCompleted = inq.status === 'Completed';
            const isVideoType = inq.type?.includes('Video');

            return (
              <div
                key={inq.id}
                className={`bg-white rounded-2xl border p-5 space-y-4 transition-all shadow-sm flex flex-col justify-between ${
                  isCompleted ? 'border-slate-200 bg-slate-50/50 opacity-90' : 'border-slate-200 hover:border-amber-300'
                }`}
              >
                <div className="space-y-3">
                  {/* Card Header: Type Badge & Status Selector */}
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-md border flex items-center space-x-1 ${
                      isVideoType
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {isVideoType ? <Video className="w-3 h-3" /> : <Calendar className="w-3 h-3" />}
                      <span>{inq.type}</span>
                    </span>

                    <div className="flex items-center space-x-2">
                      <select
                        value={inq.status}
                        onChange={(e) => onUpdateInquiryStatus(inq.id, e.target.value)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border focus:outline-none cursor-pointer ${
                          inq.status === 'Confirmed'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : inq.status === 'Completed'
                            ? 'bg-slate-100 text-slate-700 border-slate-300'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-base font-bold text-slate-900">{inq.customerName}</h4>
                    <p className="text-xs font-bold text-amber-700">{inq.carTitle}</p>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 font-medium">
                    <div className="flex items-center space-x-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{inq.customerEmail}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{inq.customerPhone}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{inq.preferredTime}</span>
                    </div>
                  </div>

                  {inq.message && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 italic">
                      "{inq.message}"
                    </div>
                  )}
                </div>

                {/* ACTION BUTTONS: Completed Button & Go Live */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  {/* 1-on-1 Live Walkaround Button (for video type) */}
                  {isVideoType && (
                    <button
                      type="button"
                      onClick={() => onLaunchCallForInquiry(inq)}
                      className="w-full bg-gradient-to-r from-red-600 via-amber-600 to-amber-700 hover:from-red-700 hover:to-amber-800 text-white py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center space-x-2 shadow-md hover:shadow-lg transition-all cursor-pointer group"
                    >
                      <span className="w-2 h-2 rounded-full bg-white animate-ping"></span>
                      <Video className="w-4 h-4" />
                      <span>Go Live for this Appointment</span>
                    </button>
                  )}

                  {/* Explicit "Completed" Button Requested by User */}
                  <button
                    type="button"
                    onClick={() => onUpdateInquiryStatus(inq.id, isCompleted ? 'Confirmed' : 'Completed')}
                    className={`w-full py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                      isCompleted
                        ? 'bg-slate-200 hover:bg-slate-300 text-slate-700 border border-slate-300'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isCompleted ? '✓ Completed (Click to Reopen)' : 'Mark as Completed'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
