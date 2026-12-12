export function formatINR(val) {
  if (!val && val !== 0) return '₹0';
  const num = Number(val);
  if (num >= 10000000) {
    return `₹${(num / 10000000).toFixed(2)} Cr`;
  }
  if (num >= 100000) {
    return `₹${(num / 100000).toFixed(2)} Lakh`;
  }
  return `₹${num.toLocaleString('en-IN')}`;
}


export function maskName(name) {
  if (!name || typeof name !== 'string') return 'Verified Seller';
  const trimmed = name.trim();
  if (!trimmed) return 'Verified Seller';
  const parts = trimmed.split(/\s+/);
  return parts.map(part => {
    if (part.length <= 1) return part;
    if (part.length === 2) return part[0] + '*';
    const stars = '*'.repeat(Math.min(part.length - 2, 4));
    return part[0] + stars + part[part.length - 1];
  }).join(' ');
}

export function getApiBaseUrl() {
  if (typeof window === 'undefined') return 'http://localhost:5001';
  const { protocol, hostname, port } = window.location;
  if (port === '3000' || port === '3001') {
    return `${protocol}//${hostname}:5001`;
  }
  return '';
}

export const API_BASE_URL = getApiBaseUrl();

export function getSocketUrl() {
  if (API_BASE_URL) return API_BASE_URL;
  return typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5001';
}

export function resolveMediaUrl(url) {
  if (!url || typeof url !== 'string') return url;
  if (url.startsWith('data:') || url.startsWith('blob:')) return url;
  if (typeof window !== 'undefined') {
    if (API_BASE_URL) {
      return url.replace(/https?:\/\/(localhost|127\.0\.0\.1|[^/]+):5001/g, API_BASE_URL);
    }
    return url.replace(/https?:\/\/[^/]+:5001/g, '');
  }
  return url;
}
