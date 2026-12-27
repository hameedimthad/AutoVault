import { Capacitor } from '@capacitor/core';
import { API_BASE_URL, formatINR, getCarTitle, resolveMediaUrl } from './format';

export function getListingShareUrl(car) {
  if (!car?.id) {
    return typeof window !== 'undefined' ? window.location.origin : 'https://autovault.in';
  }
  const encodedId = encodeURIComponent(car.id);
  const isNative = (() => {
    try {
      return typeof Capacitor !== 'undefined' && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform();
    } catch {
      return false;
    }
  })();

  if (API_BASE_URL && /^https?:\/\//i.test(API_BASE_URL)) {
    return `${API_BASE_URL.replace(/\/+$/, '')}/?car=${encodedId}`;
  }
  if (isNative) {
    return `https://autovault.in/?car=${encodedId}`;
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/?car=${encodedId}`;
  }
  return `https://autovault.in/?car=${encodedId}`;
}

export function getAbsoluteImageUrl(car, img, idx = 0) {
  if (!img || typeof img !== 'string') return '';
  if (img.startsWith('data:')) {
    if (car?.id) {
      const base = (API_BASE_URL && /^https?:\/\//i.test(API_BASE_URL))
        ? API_BASE_URL.replace(/\/+$/, '')
        : (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'https://autovault.in');
      return `${base}/api/cars/${encodeURIComponent(car.id)}/image/${idx}`;
    }
    return img;
  }
  const resolved = resolveMediaUrl(img);
  if (/^https?:\/\//i.test(resolved)) return resolved;
  if (resolved.startsWith('/')) {
    const base = (API_BASE_URL && /^https?:\/\//i.test(API_BASE_URL))
      ? API_BASE_URL.replace(/\/+$/, '')
      : (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'https://autovault.in');
    return `${base}${resolved}`;
  }
  return resolved;
}

export function getCarCarouselUrls(car, selectedIndices = []) {
  const images = Array.isArray(car?.images) ? car.images : [];
  if (images.length === 0) return [];
  const indices = selectedIndices.length > 0
    ? selectedIndices.filter(i => i >= 0 && i < images.length)
    : images.map((_, i) => i);
  return indices.map((idx) => getAbsoluteImageUrl(car, images[idx], idx)).filter(Boolean);
}

export function buildListingShareMessage(car, settings = {}, showrooms = []) {
  if (!car) return '';
  const brand = settings?.brandName || 'AutoVault';
  const title = getCarTitle(car) || 'Featured Luxury Vehicle';
  const priceText = car.price ? formatINR(car.price) : 'Price on Request';
  const showScore = settings?.enableInspectionReport !== false;
  const shareUrl = getListingShareUrl(car);

  const matchedShowroom = Array.isArray(showrooms)
    ? showrooms.find(s => (car.showroomId && s.id === car.showroomId) || (car.location && s.name === car.location))
    : null;
  const locationLabel =
    car.location ||
    matchedShowroom?.name ||
    car.showroomName ||
    [car.city, car.state].filter(Boolean).join(', ') ||
    brand;

  const lines = [];
  lines.push(`🚘 *${title}*`);
  if (car.variant) {
    lines.push(`_${car.variant}_`);
  }
  lines.push('');
  lines.push(`💰 *Price:* ${priceText}`);
  lines.push(`📍 *Location:* ${locationLabel}`);

  const statusParts = [];
  if (car.status) statusParts.push(car.status);
  if (showScore && car.inspectionScore) statusParts.push(`${car.inspectionScore}/100 Certified`);
  if (statusParts.length > 0) {
    lines.push(`✅ *Availability:* ${statusParts.join(' • ')}`);
  }

  const specs = [];
  if (car.year) specs.push(`• Year: ${car.year}`);
  if (car.mileage !== undefined && car.mileage !== null && car.mileage !== '') {
    specs.push(`• Odometer: ${Number(car.mileage).toLocaleString()} ${car.mileageUnit || 'km'}`);
  }
  const ownerVal = car.numberOfOwners || (car.previousOwners ? `${car.previousOwners} Owner(s)` : null);
  if (ownerVal) specs.push(`• Ownership: ${ownerVal}`);
  if (car.bodyType) specs.push(`• Body Style: ${car.bodyType}`);
  if (car.engine) specs.push(`• Engine: ${car.engine}`);
  const perfParts = [];
  if (car.horsepower) perfParts.push(`${car.horsepower} HP`);
  if (car.torque) perfParts.push(car.torque);
  if (perfParts.length > 0) specs.push(`• Power / Torque: ${perfParts.join(' • ')}`);
  const speedParts = [];
  if (car.acceleration) speedParts.push(`0-100 in ${car.acceleration}`);
  if (car.topSpeed) speedParts.push(`Top Speed ${car.topSpeed}`);
  if (speedParts.length > 0) specs.push(`• Performance: ${speedParts.join(' | ')}`);
  const fuelTrans = [car.fuelType, car.transmission].filter(Boolean).join(' • ');
  if (fuelTrans) specs.push(`• Powertrain: ${fuelTrans}`);
  if (car.drivetrain) specs.push(`• Drivetrain: ${car.drivetrain}`);
  const colorParts = [car.exteriorColor, car.interiorColor].filter(Boolean).join(' / ');
  if (colorParts) specs.push(`• Exterior / Interior: ${colorParts}`);
  if (car.registrationState) {
    specs.push(`• Registration: ${car.registrationState}${car.registrationMonthYear ? ` (${car.registrationMonthYear})` : ''}`);
  }
  if (car.warranty) specs.push(`• Warranty: ${car.warranty}`);

  if (specs.length > 0) {
    lines.push('');
    lines.push('*Specifications:*');
    lines.push(...specs);
  }

  if (Array.isArray(car.features) && car.features.length > 0) {
    lines.push('');
    lines.push('*Key Highlights:*');
    car.features.slice(0, 4).forEach((feat) => {
      lines.push(`✓ ${feat}`);
    });
  }

  if (Array.isArray(car.images) && car.images.length > 0) {
    lines.push('');
    lines.push(`📸 *Gallery:* ${car.images.length} HD Carousel Photo${car.images.length > 1 ? 's' : ''}`);
  }

  lines.push('');
  lines.push(`🔗 *View Full Listing & Details:*`);
  lines.push(shareUrl);

  return lines.join('\n');
}

async function fetchImageBlobWithFallback(car, idx, rawImg) {
  const candidates = [];
  if (car?.id) {
    candidates.push(`${API_BASE_URL}/api/cars/${encodeURIComponent(car.id)}/image/${idx}`);
  }
  if (rawImg) {
    candidates.push(resolveMediaUrl(rawImg));
  }

  for (const url of candidates) {
    if (!url) continue;
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const contentType = res.headers.get('content-type') || '';
      if (contentType && !contentType.startsWith('image/') && !url.startsWith('data:')) {
        continue;
      }
      const blob = await res.blob();
      if (blob && blob.size > 0) return blob;
    } catch {
      // try next candidate
    }
  }
  return null;
}

export async function fetchCarouselFiles(car, selectedIndices = []) {
  const images = Array.isArray(car?.images) ? car.images : [];
  if (images.length === 0) return [];
  const indices = selectedIndices.length > 0
    ? selectedIndices.filter(i => i >= 0 && i < images.length)
    : images.map((_, i) => i);

  const safeSlug = (getCarTitle(car) || 'autovault-car')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'autovault-car';

  const files = [];
  for (const idx of indices) {
    const blob = await fetchImageBlobWithFallback(car, idx, images[idx]);
    if (!blob) continue;
    const ext = (blob.type || 'image/jpeg').includes('png')
      ? 'png'
      : (blob.type || '').includes('webp')
      ? 'webp'
      : 'jpg';
    files.push(new File([blob], `${safeSlug}-${idx + 1}.${ext}`, { type: blob.type || 'image/jpeg' }));
  }
  return files;
}

function loadImageFromBlob(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function drawCoverImage(ctx, img, x, y, w, h) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/**
 * Generates a high-res stitched Carousel Collage PNG containing the selected
 * vehicle photos plus a clean Title, Price, and Key Specs footer banner.
 */
export async function generateCarouselCollageBlob(car, selectedIndices = [], settings = {}, { mimeType = 'image/png', quality = 0.92 } = {}) {
  const images = Array.isArray(car?.images) ? car.images : [];
  if (images.length === 0) return null;

  const totalSelected = selectedIndices.length > 0
    ? selectedIndices.filter(i => i >= 0 && i < images.length)
    : images.map((_, i) => i);
  const indices = totalSelected.slice(0, 6);
  const remainingCount = Math.max(0, totalSelected.length - indices.length);

  const loadedImages = [];
  for (const idx of indices) {
    const blob = await fetchImageBlobWithFallback(car, idx, images[idx]);
    if (!blob) continue;
    try {
      loadedImages.push(await loadImageFromBlob(blob));
    } catch {}
  }
  if (loadedImages.length === 0) return null;

  const width = 1200;
  const footerHeight = 148;
  const padding = 12;
  const mainAreaH = loadedImages.length === 1 ? 740 : 540;
  const thumbRowH = loadedImages.length > 1 ? 200 : 0;
  const height = padding + mainAreaH + (thumbRowH ? padding + thumbRowH : 0) + footerHeight;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, width, height);

  // Main hero photo
  drawCoverImage(ctx, loadedImages[0], padding, padding, width - padding * 2, mainAreaH);

  // Remaining carousel photos stitched along bottom strip in one unified card
  if (loadedImages.length > 1) {
    const extras = loadedImages.slice(1);
    const totalGaps = padding * (extras.length - 1);
    const thumbW = (width - padding * 2 - totalGaps) / extras.length;
    const thumbY = padding + mainAreaH + padding;
    extras.forEach((img, idx) => {
      const thumbX = padding + idx * (thumbW + padding);
      drawCoverImage(ctx, img, thumbX, thumbY, thumbW, thumbRowH);
      if (remainingCount > 0 && idx === extras.length - 1) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.fillRect(thumbX, thumbY, thumbW, thumbRowH);
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 34px sans-serif';
        ctx.fillText(`+${remainingCount} Photos`, thumbX + thumbW / 2, thumbY + thumbRowH / 2);
        ctx.restore();
      }
    });
  }

  // Footer info strip
  const footerY = height - footerHeight;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, footerY, width, footerHeight);
  ctx.fillStyle = '#D97706';
  ctx.fillRect(0, footerY, width, 4);

  const brand = (settings?.brandName || 'AUTOVAULT').toUpperCase();
  const title = getCarTitle(car) || 'Featured Luxury Vehicle';
  const priceText = car.price ? formatINR(car.price) : 'Price on Request';
  const specsLine = [
    car.year,
    car.mileage != null ? `${Number(car.mileage).toLocaleString()} ${car.mileageUnit || 'km'}` : null,
    car.fuelType,
    car.transmission,
    car.horsepower ? `${car.horsepower} HP` : null
  ].filter(Boolean).join('  •  ');

  ctx.fillStyle = '#F59E0B';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${brand}  •  ${totalSelected.length} CAROUSEL PHOTOS`, 32, footerY + 38);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(title.slice(0, 42), 32, footerY + 84);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 21px sans-serif';
  ctx.fillText(specsLine.slice(0, 72), 32, footerY + 122);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FBBF24';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText(priceText, width - 32, footerY + 92);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    if (!blob) return resolve('');
    const reader = new FileReader();
    reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function fetchSinglePhotoBlob(car, idx = 0) {
  const images = Array.isArray(car?.images) ? car.images : [];
  if (images.length === 0) return null;
  const safeIdx = Math.max(0, Math.min(idx, images.length - 1));
  return fetchImageBlobWithFallback(car, safeIdx, images[safeIdx]);
}

async function convertBlobToPngBlob(blob) {
  if (!blob) return null;
  if (blob.type === 'image/png') return blob;
  try {
    const img = await loadImageFromBlob(blob);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width || 1200;
    canvas.height = img.naturalHeight || img.height || 800;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve) => canvas.toBlob((out) => resolve(out), 'image/png'));
  } catch {
    return null;
  }
}

export async function copyImageBlobToClipboard(blob) {
  if (!blob || typeof navigator === 'undefined' || !navigator.clipboard?.write || typeof window?.ClipboardItem === 'undefined') {
    return false;
  }
  try {
    const pngBlob = await convertBlobToPngBlob(blob);
    if (!pngBlob) return false;
    await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': pngBlob })]);
    return true;
  } catch {
    return false;
  }
}
