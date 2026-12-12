import React, { useState, useEffect, useRef } from 'react';
import { Sparkles } from 'lucide-react';
import { resolveMediaUrl } from '../utils/format';

export default function AppSplashScreen({ onFinish, brandName = 'AutoVault', logoUrl = null, settings = null }) {
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('Initializing Secure Vault...');
  const [isFading, setIsFading] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  // Dynamic branding attributes from Admin Panel Settings (Zero hardcoded values)
  const brandTitle = settings?.splashTitle || settings?.brandName || brandName || 'AutoVault';
  const brandSubtitle = settings?.splashSubtitle || settings?.tagline || 'Curated Luxury Showrooms';
  const topBadge = settings?.splashBadge || '';
  const welcomeText = settings?.splashWelcomeText || `Welcome to ${brandTitle}`;
  const splashImage = resolveMediaUrl(settings?.splashImageUrl) || null;
  const displayLogo = resolveMediaUrl(settings?.logoUrl) || logoUrl;
  const isFullScreenMode = (settings?.splashMode === 'fullscreen' || !settings?.splashMode) && Boolean(splashImage);
  const hideText = Boolean(settings?.splashHideText);

  const welcomeTextRef = useRef(welcomeText);
  useEffect(() => {
    welcomeTextRef.current = welcomeText;
  }, [welcomeText]);

  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    // Stage 1: Fast start
    const t1 = setTimeout(() => {
      setProgress(28);
      setStatusText('Loading Flagship Showrooms...');
    }, 200);

    // Stage 2: Mid-load
    const t2 = setTimeout(() => {
      setProgress(64);
      setStatusText('Curating Exotic & Luxury Fleet...');
    }, 600);

    // Stage 3: Near completion
    const t3 = setTimeout(() => {
      setProgress(92);
      setStatusText('Connecting to VIP Concierge...');
    }, 1000);

    // Stage 4: 100%
    const t4 = setTimeout(() => {
      setProgress(100);
      setStatusText(welcomeTextRef.current || 'Welcome to AutoVault');
    }, 1300);

    // Stage 5: Fade out
    const t5 = setTimeout(() => {
      setIsFading(true);
    }, 1500);

    // Stage 6: Finished
    const t6 = setTimeout(() => {
      setIsFinished(true);
      if (onFinishRef.current) onFinishRef.current();
    }, 2100);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
      clearTimeout(t6);
    };
  }, []); // Run single-shot on mount so splash never restarts or flashes twice

  if (isFinished) return null;

  return (
    <div
      onClick={() => {
        setIsFading(true);
        setTimeout(() => {
          setIsFinished(true);
          if (onFinish) onFinish();
        }, 300);
      }}
      className={`absolute inset-0 z-[100] flex flex-col justify-between items-center bg-[#070A10] text-white select-none transition-all duration-700 ease-out cursor-pointer overflow-hidden rounded-[inherit] ${
        isFading ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{
        paddingTop: 'max(2rem, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(2rem, env(safe-area-inset-bottom, 0px))'
      }}
    >
      {/* Full-Screen Background Image (Fitted perfectly to phone window) */}
      {isFullScreenMode && splashImage && (
        <div className="absolute inset-0 z-0 flex items-center justify-center overflow-hidden bg-black transition-all duration-700">
          {/* Ambient blurred backdrop so any aspect ratio blends seamlessly without harsh edges */}
          <div 
            className="absolute inset-0 bg-cover bg-center blur-2xl opacity-40 scale-110"
            style={{ backgroundImage: `url(${splashImage})` }}
          />
          {/* Crisp foreground image fitted to phone window without cropping */}
          <img
            src={splashImage}
            alt="Splash Screen"
            className="relative z-1 max-w-full max-h-full w-auto h-auto object-contain select-none pointer-events-none drop-shadow-2xl"
          />
          {/* Subtle luxury gradient vignette scrim for contrast and legibility */}
          <div className="absolute inset-0 z-2 bg-gradient-to-b from-slate-950/40 via-transparent to-slate-950/80 pointer-events-none" />
        </div>
      )}

      {/* Subtle Ambient Radial Lighting for non-fullscreen mode */}
      {!isFullScreenMode && (
        <>
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 translate-y-1/2 w-64 h-64 bg-amber-600/5 rounded-full blur-3xl pointer-events-none" />
        </>
      )}

      {/* Top Session Security Indicator (Only rendered if configured) */}
      {topBadge ? (
        <div className="relative z-10 flex items-center space-x-2 px-3 py-1 rounded-full bg-black/40 border border-white/15 backdrop-blur-md shadow-lg">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] font-bold tracking-widest text-slate-200 uppercase">
            {topBadge}
          </span>
        </div>
      ) : null}

      {/* Center Hero Area */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 space-y-4">
        {/* If not in hideText mode, show emblem/logo and brand text */}
        {!hideText && (
          <>
            {/* If not full screen mode, show the center emblem */}
            {!isFullScreenMode ? (
              <div className="relative">
                <div className="absolute inset-0 rounded-3xl bg-amber-500/20 blur-xl animate-pulse" />
                {displayLogo || splashImage ? (
                  <img
                    src={splashImage || displayLogo}
                    alt={brandTitle}
                    className="relative w-20 h-20 object-contain rounded-2xl p-2 border border-amber-500/30 bg-slate-900/90 shadow-2xl"
                  />
                ) : (
                  <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-400 via-amber-600 to-amber-700 p-0.5 shadow-2xl shadow-amber-500/30 flex items-center justify-center">
                    <div className="w-full h-full bg-[#0A0E17] rounded-[14px] flex items-center justify-center">
                      <span className="text-2xl font-black font-cinzel text-transparent bg-clip-text bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 tracking-wider">
                        {brandTitle.slice(0, 2).toUpperCase()}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* In full screen poster mode: optionally show discrete brand logo if exists */
              displayLogo && (
                <div className="relative">
                  <img
                    src={displayLogo}
                    alt={brandTitle}
                    className="w-16 h-16 object-contain rounded-2xl p-1.5 border border-white/20 bg-black/50 backdrop-blur-md shadow-2xl"
                  />
                </div>
              )
            )}

            {/* Brand Name & Tagline */}
            <div className="space-y-1 drop-shadow-md">
              <h1 className="text-2xl font-black tracking-widest text-white font-cinzel uppercase">
                {brandTitle.toLowerCase().includes('recarz') ? (
                  <>REC<span className="text-amber-500">ARZ</span></>
                ) : brandTitle.toLowerCase().includes('vault') ? (
                  <>{brandTitle.replace(/vault/i, '')}<span className="text-amber-500">VAULT</span></>
                ) : (
                  brandTitle
                )}
              </h1>
              <p className="text-[11px] font-bold text-amber-200/90 tracking-[0.25em] uppercase">
                {brandSubtitle}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Bottom Footer Info & Loading Bar Area (Anchored to Bottom) */}
      <div className="relative z-10 w-full px-6 pb-2 flex flex-col items-center space-y-2.5">
        {/* Minimalist Native Loading Bar */}
        <div className="w-full max-w-[260px] space-y-1.5">
          <div className="h-1.5 w-full bg-white/20 rounded-full overflow-hidden p-0.5 backdrop-blur-md shadow-inner">
            <div
              className="h-full bg-gradient-to-r from-amber-400 via-amber-500 to-amber-300 rounded-full transition-all duration-300 ease-out shadow-sm shadow-amber-500/50"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300 bg-black/50 px-3 py-1 rounded-lg backdrop-blur-md border border-white/10">
            <span className="animate-pulse text-amber-400 font-medium truncate max-w-[190px]">
              {statusText}
            </span>
            <span className="font-mono text-slate-200">{progress}%</span>
          </div>
        </div>

        {/* Tap anywhere to enter */}
        <p className="text-[10px] text-slate-300 font-medium tracking-wider bg-black/30 px-3 py-0.5 rounded-full backdrop-blur-xs">
          Tap anywhere to enter
        </p>
      </div>
    </div>
  );
}
