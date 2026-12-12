// Indian Standard Time (IST, UTC+5:30) Date Utilities
export const getISTNow = () => {
  const now = new Date();
  // Get UTC milliseconds
  const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
  // IST is UTC + 5.5 hours
  const istOffset = 5.5 * 3600000;
  return new Date(utc + istOffset);
};

export const formatISTTime = (date = new Date()) => {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(date);
};

export const formatISTDate = (date = new Date()) => {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);
};

export const getISTUpcomingDates = (count = 5) => {
  const istNow = getISTNow();
  const dates = [];
  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  for (let i = 0; i < count; i++) {
    const d = new Date(istNow.getTime() + (i * 24 * 3600000));
    const dayName = daysOfWeek[d.getDay()];
    const monthName = months[d.getMonth()];
    const dateNum = d.getDate();
    
    let label = dayName;
    let sub = `${monthName} ${dateNum}`;
    let value = `${dayName}, ${monthName} ${dateNum}`;

    if (i === 0) {
      label = 'Today';
      sub = `${monthName} ${dateNum} (Immediate)`;
      value = `Today, ${monthName} ${dateNum}`;
    } else if (i === 1) {
      label = 'Tomorrow';
      sub = `${monthName} ${dateNum} (Recommended)`;
      value = `Tomorrow, ${monthName} ${dateNum}`;
    }

    dates.push({
      label,
      sub,
      date: `${monthName} ${dateNum}`,
      dateFormatted: `${monthName} ${dateNum}`,
      day: dayName,
      value
    });
  }
  return dates;
};

// Robust date normalizer to strictly cross-match slots (e.g. "17/11", "Nov 17", "Tomorrow, Nov 17")
export const normalizeDateKey = (dateStr) => {
  if (!dateStr) return '';
  const str = String(dateStr).toLowerCase();
  
  const isoMatch = str.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const m = String(isoMatch[2]).padStart(2, '0');
    const d = String(isoMatch[3]).padStart(2, '0');
    return `${d}-${m}`;
  }

  const slashMatch = str.match(/(\d{1,2})[\/\-](\d{1,2})/);
  if (slashMatch) {
    const d = String(slashMatch[1]).padStart(2, '0');
    const m = String(slashMatch[2]).padStart(2, '0');
    return `${d}-${m}`;
  }

  const months = {
    jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
    jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
  };

  let foundMonth = null;
  for (const [mName, mNum] of Object.entries(months)) {
    if (str.includes(mName)) {
      foundMonth = mNum;
      break;
    }
  }

  const dayMatch = str.match(/\b([0-2]?[1-9]|[123]0|31)\b/);
  if (foundMonth && dayMatch) {
    const d = String(dayMatch[1]).padStart(2, '0');
    return `${d}-${foundMonth}`;
  }

  return str.replace(/[^a-z0-9]/g, '');
};

// Robust time normalizer (e.g. "11:00 AM", "11 AM", "11:00", "02:30 PM", "2:30 pm")
export const normalizeTimeKey = (timeStr) => {
  if (!timeStr) return '';
  const str = String(timeStr).toLowerCase();
  const match = str.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
  if (!match) return str.replace(/\s+/g, '');
  let h = parseInt(match[1], 10);
  const min = match[2] || '00';
  const meridiem = match[3] || (h < 12 ? 'am' : 'pm');
  if (meridiem === 'pm' && h < 12) h += 12;
  if (meridiem === 'am' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${min}`;
};
