import React from 'react';
import { Bell, ChevronLeft, ArrowRight, Trash2 } from 'lucide-react';

export default function NotificationsScreen({ 
  notifications = [], 
  onBack, 
  onSelectNotification,
  onClearNotifications 
}) {
  // Only display notifications related to Cars (Inventory) and Services
  const visibleNotifications = notifications.filter(n => {
    const cat = (n.category || '').toLowerCase();
    const typ = (n.type || '').toUpperCase();
    if (typ === 'PRICE_DROP') return false;
    if (cat.includes('pricing')) return false;
    return true; // Keeps NEW_ARRIVAL (Cars), FEATURE_ANNOUNCEMENT, SERVICE_ALERT, Inventory, Services
  });

  return (
    <div className="pb-24 bg-white min-h-screen">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-100 shadow-2xs">
        <div className="max-w-4xl mx-auto px-2.5 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between">
        <button
          onClick={onBack}
          className="p-2 rounded-full bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider font-cinzel">
          VIP Push Alerts & Updates
        </h2>
        {visibleNotifications.length > 0 ? (
          <button
            onClick={onClearNotifications}
            className="flex items-center space-x-1 text-xs font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer active:scale-95"
            title="Clear all alerts"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        ) : (
          <div className="w-9" />
        )}
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-2.5 sm:p-5 space-y-3">
        {visibleNotifications.length === 0 ? (
          <div className="text-center py-16 space-y-3">
            <Bell className="w-12 h-12 text-slate-400 mx-auto" />
            <p className="text-xs text-slate-500 font-medium">No alerts received yet.</p>
          </div>
        ) : (
          visibleNotifications.map((n) => {
            const isNewArrival = n.type === 'NEW_ARRIVAL' || (n.category || '').toLowerCase().includes('inventory');
            return (
              <div
                key={n.id}
                onClick={() => onSelectNotification(n)}
                className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-amber-300 transition-all cursor-pointer space-y-2 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                    isNewArrival
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-blue-50 text-blue-700 border border-blue-200'
                  }`}>
                    {isNewArrival ? 'Showroom Fleet' : 'Concierge Service'}
                  </span>
                  <span className="text-[10px] text-slate-400 font-semibold">
                    {new Date(n.sentAt).toLocaleDateString()}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-900 leading-snug">
                  {n.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  {n.body}
                </p>

                {n.targetCarId && (
                  <div className="pt-2 flex items-center space-x-1 text-xs text-amber-700 font-bold">
                    <span>Inspect Vehicle</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
