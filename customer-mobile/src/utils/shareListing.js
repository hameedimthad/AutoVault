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

export function getCarCarouselUrls(car) {
  if (!car || !Array.isArray(car.images) || car.images.length === 0) return [];
  return car.images.map((img, idx) => {
    if (car.id) {
      return `${API_BASE_URL}/api/cars/${encodeURIComponent(car.id)}/image/${idx}`;
    }
    return resolveMediaUrl(img);
  });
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
    const fetchUrl = car.id
      ? `${API_BASE_URL}/api/cars/${encodeURIComponent(car.id)}/image/${idx}`
      : resolveMediaUrl(images[idx]);
    try {
      const res = await fetch(fetchUrl);
      if (!res.ok) continue;
      const blob = await res.blob();
      if (!blob || blob.size === 0) continue;
      const ext = (blob.type || 'image/jpeg').includes('png')
        ? 'png'
        : (blob.type || '').includes('webp')
        ? 'webp'
        : 'jpg';
      files.push(new File([blob], `${safeSlug}-${idx + 1}.${ext}`, { type: blob.type || 'image/jpeg' }));
    } catch {
      // Skip unreachable image gracefully
    }
  }
  return files;
}
