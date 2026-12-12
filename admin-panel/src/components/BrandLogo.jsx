import React from 'react';

export default function BrandLogo({ settings, className = "h-6 w-auto" }) {
  if (settings?.headerLogoUrl) {
    return (
      <img
        src={settings.headerLogoUrl}
        alt={settings?.brandName || 'Brand Logo'}
        className={`${className} object-contain`}
      />
    );
  }

  const brand = (settings?.brandName || 'AutoVault').toLowerCase();

  if (brand.includes('vault')) {
    return (
      <svg viewBox="0 0 160 30" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        <defs>
          <linearGradient id="avGoldAdmin" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="50%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
          <linearGradient id="avDarkAdmin" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
        </defs>
        {/* Luxury Vault Shield / Hexagon Emblem */}
        <g transform="translate(0, 2)">
          <polygon points="12,1 22,6.5 22,19.5 12,25 2,19.5 2,6.5" stroke="url(#avGoldAdmin)" strokeWidth="1.8" fill="none" />
          <polygon points="12,3.5 19,7.5 19,17.5 12,21.5 5,17.5 5,7.5" fill="url(#avGoldAdmin)" fillOpacity="0.12" />
          <path d="M7 9L12 18.5L17 9" stroke="url(#avGoldAdmin)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="6.5" r="1.2" fill="url(#avGoldAdmin)" />
        </g>
        {/* Luxury Typography */}
        <text x="29" y="21" fontFamily="'Cinzel', 'Trajan Pro', 'Cinzel Decorative', serif" fontSize="16" fontWeight="900" letterSpacing="0.06em" fill="url(#avDarkAdmin)">
          AUTO
        </text>
        <text x="79" y="21" fontFamily="'Cinzel', 'Trajan Pro', 'Cinzel Decorative', serif" fontSize="16" fontWeight="900" letterSpacing="0.06em" fill="url(#avGoldAdmin)">
          VAULT
        </text>
      </svg>
    );
  }

  // Default / Recarz Logo
  return (
    <svg viewBox="0 0 145 30" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <defs>
        <linearGradient id="rzGoldAdmin" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="rzDarkAdmin" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
      </defs>
      {/* Speed Wing Emblem */}
      <g transform="translate(0, 2)">
        <path d="M2 22C6.5 14 13.5 7 23 3C17.5 9 13.5 15 11.5 22H2Z" fill="url(#rzGoldAdmin)" />
        <circle cx="20" cy="6" r="1.8" fill="url(#rzGoldAdmin)" />
      </g>
      <text x="27" y="21" fontFamily="'Cinzel', 'Trajan Pro', 'Cinzel Decorative', serif" fontSize="16.5" fontWeight="900" letterSpacing="0.08em" fill="url(#rzDarkAdmin)">
        REC
      </text>
      <text x="69" y="21" fontFamily="'Cinzel', 'Trajan Pro', 'Cinzel Decorative', serif" fontSize="16.5" fontWeight="900" letterSpacing="0.08em" fill="url(#rzGoldAdmin)">
        ARZ
      </text>
    </svg>
  );
}
