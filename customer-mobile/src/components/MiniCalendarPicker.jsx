import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export default function MiniCalendarPicker({ selectedDate, onSelectDate, minDate = new Date() }) {
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());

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

  const isPastDate = (day) => {
    const d = new Date(currentYear, currentMonth, day, 23, 59, 59);
    const startOfToday = new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate(), 0, 0, 0);
    return d < startOfToday;
  };

  const isSelected = (day) => {
    if (!selectedDate) return false;
    const targetMonthName = MONTH_NAMES[currentMonth].slice(0, 3).toLowerCase();
    const str = selectedDate.toLowerCase();
    const dayStr = String(day);
    
    // Check if month matches and day matches as an isolated token
    if (!str.includes(targetMonthName)) return false;
    
    // Match day preceded or followed by word boundary or space/comma
    const regex = new RegExp(`(^|\\D)${dayStr}(\\D|$)`);
    return regex.test(str);
  };

  const isToday = (day) => {
    return (
      day === today.getDate() &&
      currentMonth === today.getMonth() &&
      currentYear === today.getFullYear()
    );
  };

  const handleSelectDay = (day) => {
    if (isPastDate(day)) return;
    const d = new Date(currentYear, currentMonth, day);
    const weekday = d.toLocaleDateString('en-US', { weekday: 'long' });
    const month = d.toLocaleDateString('en-US', { month: 'short' });
    
    const todayZero = new Date();
    todayZero.setHours(0, 0, 0, 0);
    const targetZero = new Date(currentYear, currentMonth, day);
    targetZero.setHours(0, 0, 0, 0);
    const diffDays = Math.round((targetZero.getTime() - todayZero.getTime()) / 86400000);

    let formatted = `${weekday}, ${month} ${day}`;
    if (diffDays === 0) formatted = `Today, ${month} ${day}`;
    if (diffDays === 1) formatted = `Tomorrow, ${month} ${day}`;

    onSelectDate(formatted);
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2.5 shadow-2xs">
      {/* Month Navigation */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center space-x-2">
          <CalendarIcon className="w-3.5 h-3.5 text-amber-600" />
          <h4 className="text-xs font-bold text-slate-900 font-cinzel">
            {MONTH_NAMES[currentMonth]} {currentYear}
          </h4>
        </div>
        <div className="flex items-center space-x-1">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="p-1 rounded-lg hover:bg-slate-200 text-slate-600 cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            className="p-1 rounded-lg hover:bg-slate-200 text-slate-600 cursor-pointer transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {DAY_NAMES.map((d, i) => (
          <span key={i} className="text-[10px] font-bold text-slate-400 uppercase">
            {d}
          </span>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
          <div key={`empty-${idx}`} className="h-8 w-8 mx-auto" />
        ))}

        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const day = idx + 1;
          const past = isPastDate(day);
          const sel = isSelected(day);
          const tod = isToday(day);

          return (
            <button
              key={day}
              type="button"
              disabled={past}
              onClick={() => handleSelectDay(day)}
              className={`h-8 w-8 mx-auto rounded-xl text-xs font-bold transition-all flex items-center justify-center cursor-pointer ${
                past
                  ? 'text-slate-300 cursor-not-allowed'
                  : sel
                  ? 'bg-amber-500 text-white font-black shadow-xs ring-2 ring-amber-400/40'
                  : tod
                  ? 'bg-amber-50 border border-amber-300 text-amber-900 font-black'
                  : 'text-slate-700 hover:bg-white hover:shadow-2xs border border-transparent hover:border-slate-200'
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>

      {/* Current selection label preview */}
      {selectedDate && (
        <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-[11px] px-1">
          <span className="text-slate-500 font-medium">Selected Date:</span>
          <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
            {selectedDate}
          </span>
        </div>
      )}
    </div>
  );
}
