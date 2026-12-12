import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, ChevronDown, Clock, RotateCcw } from 'lucide-react';
import { getISTNow } from '../utils/istDate';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

/**
 * Parses initial string value like "Today, Nov 18" or "Tomorrow, Nov 19" or "Wednesday, Nov 25" into a Date object.
 */
function parseDateValue(val) {
  const istToday = getISTNow();
  if (!val) return istToday;

  const lower = String(val).toLowerCase();
  if (lower.startsWith('today')) return istToday;
  if (lower.startsWith('tomorrow')) {
    return new Date(istToday.getTime() + 86400000);
  }

  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  for (let m = 0; m < months.length; m++) {
    if (lower.includes(months[m])) {
      const match = lower.match(new RegExp(`${months[m]}[a-z]*\\s+(\\d{1,2})`));
      if (match && match[1]) {
        const yearMatch = lower.match(/\b(20\d{2})\b/);
        const year = yearMatch ? parseInt(yearMatch[1], 10) : istToday.getFullYear();
        return new Date(year, m, parseInt(match[1], 10));
      }
    }
  }

  const parsed = new Date(val);
  if (!isNaN(parsed.getTime())) return parsed;
  return istToday;
}

export default function AdminCalendarPicker({ value, onChange, label = 'Appointment Date (IST)' }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const initialDate = parseDateValue(value);
  const istToday = getISTNow();

  const [currentMonth, setCurrentMonth] = useState(initialDate.getMonth());
  const [currentYear, setCurrentYear] = useState(initialDate.getFullYear());

  // Close calendar popover on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Sync month view if value externally changes
  useEffect(() => {
    const d = parseDateValue(value);
    setCurrentMonth(d.getMonth());
    setCurrentYear(d.getFullYear());
  }, [value]);

  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  const handleResetToToday = () => {
    setCurrentMonth(istToday.getMonth());
    setCurrentYear(istToday.getFullYear());
  };

  const formatOutput = (year, month, day) => {
    const todayZero = new Date(istToday.getFullYear(), istToday.getMonth(), istToday.getDate());
    const targetZero = new Date(year, month, day);
    const diffDays = Math.round((targetZero.getTime() - todayZero.getTime()) / 86400000);

    const d = new Date(year, month, day);
    const weekday = d.toLocaleDateString('en-US', { weekday: 'long' });
    const monthShort = MONTH_NAMES[month].slice(0, 3);

    if (diffDays === 0) return `Today, ${monthShort} ${day}`;
    if (diffDays === 1) return `Tomorrow, ${monthShort} ${day}`;
    return `${weekday}, ${monthShort} ${day}`;
  };

  const handleSelectDay = (day) => {
    const formatted = formatOutput(currentYear, currentMonth, day);
    onChange(formatted);
    setIsOpen(false);
  };

  const isSelected = (day) => {
    if (!value) return false;
    const lower = String(value).toLowerCase();
    const monthShort = MONTH_NAMES[currentMonth].slice(0, 3).toLowerCase();
    
    // Check if month matches
    if (!lower.includes(monthShort)) return false;

    // Check if day matches as a distinct number
    const regex = new RegExp(`(^|\\D)${day}(\\D|$)`);
    return regex.test(lower);
  };

  const isToday = (day) => {
    return (
      day === istToday.getDate() &&
      currentMonth === istToday.getMonth() &&
      currentYear === istToday.getFullYear()
    );
  };

  const isPast = (day) => {
    const d = new Date(currentYear, currentMonth, day, 23, 59, 59);
    const startOfToday = new Date(istToday.getFullYear(), istToday.getMonth(), istToday.getDate(), 0, 0, 0);
    return d < startOfToday;
  };

  // Quick chips
  const quickOptions = [
    {
      label: 'Today',
      date: formatOutput(istToday.getFullYear(), istToday.getMonth(), istToday.getDate())
    },
    {
      label: 'Tomorrow',
      date: (() => {
        const tom = new Date(istToday.getTime() + 86400000);
        return formatOutput(tom.getFullYear(), tom.getMonth(), tom.getDate());
      })()
    },
    {
      label: '+2 Days',
      date: (() => {
        const d = new Date(istToday.getTime() + 2 * 86400000);
        return formatOutput(d.getFullYear(), d.getMonth(), d.getDate());
      })()
    },
    {
      label: '+1 Week',
      date: (() => {
        const d = new Date(istToday.getTime() + 7 * 86400000);
        return formatOutput(d.getFullYear(), d.getMonth(), d.getDate());
      })()
    }
  ];

  return (
    <div className="relative" ref={containerRef}>
      {label && (
        <label className="text-xs font-bold text-slate-700 block mb-1">
          {label}
        </label>
      )}

      {/* Trigger Button Field */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs text-left cursor-pointer transition-all flex items-center justify-between ${
          isOpen
            ? 'border-amber-500 ring-2 ring-amber-100 bg-white'
            : 'border-slate-300 hover:border-slate-400 text-slate-800'
        }`}
      >
        <div className="flex items-center space-x-2 min-w-0">
          <CalendarIcon className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span className="font-semibold text-slate-900 truncate">
            {value || 'Choose date on calendar...'}
          </span>
        </div>
        <div className="flex items-center space-x-1.5 shrink-0 ml-2">
          <span className="text-[10px] uppercase font-bold tracking-wider text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md border border-amber-200">
            IST
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-amber-600' : ''
            }`}
          />
        </div>
      </button>

      {/* Popover Calendar Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-1.5 z-50 w-72 sm:w-80 bg-white border border-slate-200 rounded-2xl shadow-2xl p-3.5 space-y-3 animate-fadeIn">
          {/* Quick Option Chips */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 no-scrollbar">
            {quickOptions.map((opt) => {
              const active = value === opt.date;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => {
                    onChange(opt.date);
                    setIsOpen(false);
                  }}
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-lg shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-white shadow-2xs'
                      : 'bg-slate-100 hover:bg-amber-50 hover:text-amber-800 text-slate-600'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Month & Year Navigation Header */}
          <div className="flex items-center justify-between px-1 pt-1 border-t border-slate-100">
            <div className="flex items-center space-x-2">
              <CalendarIcon className="w-4 h-4 text-amber-600" />
              <h4 className="text-xs font-extrabold text-slate-900 font-cinzel">
                {MONTH_NAMES[currentMonth]} {currentYear}
              </h4>
            </div>

            <div className="flex items-center space-x-1">
              {(currentMonth !== istToday.getMonth() || currentYear !== istToday.getFullYear()) && (
                <button
                  type="button"
                  title="Jump to Today"
                  onClick={handleResetToToday}
                  className="p-1 rounded-lg hover:bg-slate-100 text-amber-600 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {DAY_NAMES.map((d, i) => (
              <span key={i} className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                {d}
              </span>
            ))}
          </div>

          {/* Calendar Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-8 w-8 mx-auto" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const sel = isSelected(day);
              const tod = isToday(day);
              const past = isPast(day);

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`h-8 w-8 mx-auto rounded-xl text-xs font-bold transition-all flex items-center justify-center cursor-pointer ${
                    sel
                      ? 'bg-amber-500 text-white font-black shadow-sm ring-2 ring-amber-400/50'
                      : tod
                      ? 'bg-amber-50 border border-amber-400 text-amber-900 font-black'
                      : past
                      ? 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                      : 'text-slate-800 hover:bg-amber-50 hover:text-amber-800 border border-transparent'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Footer Bar */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500 font-medium">
              Selected: <strong className="text-slate-900">{value}</strong>
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-amber-600 hover:text-amber-800 font-bold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
