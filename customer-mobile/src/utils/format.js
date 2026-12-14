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

const ENV_API_BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL)
  ? String(import.meta.env.VITE_API_BASE_URL).replace(/\/+$/, '')
  : '';

export function getApiBaseUrl() {
  if (ENV_API_BASE) return ENV_API_BASE;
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
      if (url.startsWith('/uploads/')) return `${API_BASE_URL}${url}`;
      return url.replace(/https?:\/\/(localhost|127\.0\.0\.1|[^/]+):5001/g, API_BASE_URL);
    }
    return url.replace(/https?:\/\/[^/]+:5001/g, '');
  }
  return url;
}

export function applyDocumentMeta({ title, description, faviconUrl }) {
  if (typeof document === 'undefined') return;
  if (title) document.title = title;

  if (description !== undefined) {
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', description || '');
  }

  if (faviconUrl) {
    const resolvedIcon = resolveMediaUrl(faviconUrl);
    let link = document.querySelector('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'icon');
      document.head.appendChild(link);
    }
    link.removeAttribute('type');
    link.setAttribute('href', resolvedIcon);

    let appleLink = document.querySelector('link[rel="apple-touch-icon"]');
    if (!appleLink) {
      appleLink = document.createElement('link');
      appleLink.setAttribute('rel', 'apple-touch-icon');
      document.head.appendChild(appleLink);
    }
    appleLink.setAttribute('href', resolvedIcon);
  }
}

export function getCarTitle(car) {
  if (!car) return '';
  const custom = typeof car.title === 'string' ? car.title.trim() : '';
  if (custom) return custom;
  return [car.year, car.make, car.model].filter(Boolean).join(' ');
}
