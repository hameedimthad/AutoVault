// Indian Standard Time (IST, UTC+5:30) Date Utilities
export const getISTNow = () => {
  const now = new Date();
  const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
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
