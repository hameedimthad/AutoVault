import React, { useEffect, useState } from 'react';
import { Car, X } from 'lucide-react';

export default function PushBanner({ notification, onClose, onSelectNotification }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (notification) {
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
        if (onClose) onClose();
      }, 7000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  if (!visible || !notification) return null;

  return (
    <div className="fixed top-3 left-4 right-4 md:left-auto md:right-6 md:w-96 z-50 max-w-md mx-auto md:mx-0 animate-slideDown">
      <div 
        onClick={() => {
          if (onSelectNotification) onSelectNotification(notification);
          setVisible(false);
        }}
        className="p-3.5 rounded-2xl bg-white/95 backdrop-blur-xl border border-amber-200 shadow-xl flex items-start space-x-3 cursor-pointer"
      >
        <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center flex-shrink-0 mt-0.5">
          <Car className="w-4 h-4 text-amber-600" />
        </div>

        <div className="flex-1 min-w-0 pr-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-amber-700 font-cinzel">AUTOVAULT ALERT</span>
            <span className="text-[9px] text-slate-400 font-semibold">now</span>
          </div>
          <h4 className="text-xs font-bold text-slate-900 leading-snug truncate mt-0.5">
            {notification.title}
          </h4>
          <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5 font-medium">
            {notification.body}
          </p>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            setVisible(false);
            if (onClose) onClose();
          }}
          className="text-slate-400 hover:text-slate-700 p-1 font-bold"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
