import React, { useState, useEffect } from 'react';
import {
  X,
  Share2,
  MessageCircle,
  Copy,
  Check,
  Images,
  Download,
  ExternalLink,
  Loader2,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { formatINR, getCarTitle } from '../utils/format';
import {
  buildListingShareMessage,
  getListingShareUrl,
  getCarCarouselUrls,
  fetchCarouselFiles,
  fetchSinglePhotoBlob,
  copyImageBlobToClipboard
} from '../utils/shareListing';

export default function ShareListingModal({
  isOpen,
  car,
  settings,
  showrooms = [],
  onClose
}) {
  const [selectedIndices, setSelectedIndices] = useState([]);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [messageText, setMessageText] = useState('');
  const [copied, setCopied] = useState(false);
  const [isPreparingPhotos, setIsPreparingPhotos] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');

  const images = Array.isArray(car?.images) ? car.images : [];
  const shareUrl = car ? getListingShareUrl(car) : '';

  useEffect(() => {
    if (!isOpen || !car) return;
    setSelectedIndices(images.map((_, idx) => idx));
    setPreviewIdx(0);
    setMessageText(buildListingShareMessage(car, settings, showrooms));
    setCopied(false);
    setStatusNotice('');
  }, [isOpen, car?.id]);

  if (!isOpen || !car) return null;

  const title = getCarTitle(car);
  const priceLabel = car.price ? formatINR(car.price) : 'Price on Request';

  const togglePhotoIndex = (idx) => {
    setSelectedIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx].sort((a, b) => a - b)
    );
  };

  const handleCopyDetails = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopied(true);
      setStatusNotice('Full specifications & link copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusNotice('Could not auto-copy. Long-press or copy from the text box.');
    }
  };

  const triggerDownloadFiles = (files) => {
    files.forEach((file, i) => {
      const doDownload = () => {
        const objUrl = URL.createObjectURL(file);
        const a = document.createElement('a');
        a.href = objUrl;
        a.download = file.name || `car-photo-${i + 1}.jpg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(objUrl), 3500);
      };
      if (i === 0) {
        doDownload();
      } else {
        setTimeout(doDownload, i * 180);
      }
    });
  };

  // Primary WhatsApp Share: sends ALL selected carousel photos as separate images
  // (WhatsApp groups them into a swipeable carousel/album) along with the detailed text & link.
  const handleSendWhatsAppWithCarousel = async () => {
    setStatusNotice('');
    const targetIndices = selectedIndices.length > 0 ? selectedIndices : images.map((_, i) => i);
    setIsPreparingPhotos(true);
    try {
      // 1. Native Android APK: pass all selected separate photo URLs + text straight to WhatsApp
      if (typeof window !== 'undefined' && window.AutoVaultNativeShare?.shareToWhatsApp) {
        const absUrls = getCarCarouselUrls(car, targetIndices);
        window.AutoVaultNativeShare.shareToWhatsApp(JSON.stringify(absUrls), messageText, true);
        setStatusNotice(
          `Opening WhatsApp with ${absUrls.length} separate carousel photo${absUrls.length > 1 ? 's' : ''} and full details...`
        );
        return;
      }

      // 2. Mobile browsers supporting navigator.share({ files }): share separate photo files + caption text
      const files = await fetchCarouselFiles(car, targetIndices);
      if (files.length > 0 && typeof navigator !== 'undefined' && navigator.share) {
        const canShareFiles = typeof navigator.canShare === 'function' ? navigator.canShare({ files }) : false;
        if (canShareFiles) {
          try {
            await navigator.clipboard.writeText(messageText);
          } catch {}
          await navigator.share({
            title: `${title} (${priceLabel})`,
            text: messageText,
            files
          });
          setStatusNotice(`Shared ${files.length} carousel photo${files.length > 1 ? 's' : ''} + full details!`);
          return;
        }
      }

      // 3. Desktop Web / WhatsApp Web -> send separate photos + open WhatsApp pre-filled with text
      let singleCopied = false;
      if (files.length === 1) {
        singleCopied = await copyImageBlobToClipboard(files[0]);
        if (!singleCopied) {
          triggerDownloadFiles(files);
        }
      } else if (files.length > 1) {
        triggerDownloadFiles(files);
      }

      const waUrl = `https://wa.me/?text=${encodeURIComponent(messageText)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');

      if (files.length > 1) {
        setStatusNotice(
          `Downloaded ${files.length} separate carousel photos & opened WhatsApp with full details! Drag or attach those photos into WhatsApp to send them along with your message.`
        );
      } else if (files.length === 1 && singleCopied) {
        setStatusNotice(
          'Copied photo to clipboard & opened WhatsApp with full details! Press Cmd+V (or Ctrl+V) inside WhatsApp to attach the photo with your text.'
        );
      } else if (files.length === 1) {
        setStatusNotice(
          'Downloaded photo & opened WhatsApp with full details! Attach the downloaded photo onto your pre-filled WhatsApp message.'
        );
      } else {
        setStatusNotice('Opened WhatsApp with listing details & preview link.');
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        const waUrl = `https://wa.me/?text=${encodeURIComponent(messageText)}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      }
    } finally {
      setIsPreparingPhotos(false);
    }
  };

  const handleCopyCurrentPhoto = async () => {
    setIsPreparingPhotos(true);
    setStatusNotice('');
    try {
      const targetIdx = images[previewIdx] ? previewIdx : (selectedIndices[0] ?? 0);
      const photoBlob = await fetchSinglePhotoBlob(car, targetIdx);
      if (!photoBlob) {
        setStatusNotice('Could not load this photo.');
        return;
      }
      const copiedOk = await copyImageBlobToClipboard(photoBlob);
      if (copiedOk) {
        setStatusNotice(`Photo ${targetIdx + 1} copied! Paste (Cmd+V / Ctrl+V) directly into WhatsApp.`);
      } else {
        const slug = (title || 'autovault').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const ext = (photoBlob.type || '').includes('png') ? 'png' : 'jpg';
        const file = new File([photoBlob], `${slug}-${targetIdx + 1}.${ext}`, { type: photoBlob.type || 'image/jpeg' });
        triggerDownloadFiles([file]);
        setStatusNotice(`Downloaded photo ${targetIdx + 1}.`);
      }
    } finally {
      setIsPreparingPhotos(false);
    }
  };

  const handleDownloadSelected = async () => {
    const targetIndices = selectedIndices.length > 0 ? selectedIndices : images.map((_, i) => i);
    setIsPreparingPhotos(true);
    setStatusNotice('');
    try {
      const files = await fetchCarouselFiles(car, targetIndices);
      if (files.length > 0) {
        triggerDownloadFiles(files);
        setStatusNotice(`Downloaded ${files.length} carousel photo${files.length > 1 ? 's' : ''}.`);
      } else {
        setStatusNotice('Could not download photos on this connection.');
      }
    } finally {
      setIsPreparingPhotos(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4 animate-fadeIn"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 flex flex-col max-h-[92dvh] overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-slate-900 font-cinzel truncate">
                Share Vehicle Listing
              </h3>
              <p className="text-[11px] text-slate-500 font-medium truncate">
                {title} • {priceLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-3.5 flex-1">
          {/* Carousel Image Preview & Selection */}
          {images.length > 0 && (
            <div className="space-y-2">
              <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-slate-900 border border-slate-200">
                <img
                  src={images[previewIdx] || images[0]}
                  alt={title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-end justify-between text-white">
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-extrabold truncate">{title}</p>
                    <p className="text-[11px] font-black text-amber-300">{priceLabel}</p>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-black/60 border border-white/20 shrink-0">
                    {previewIdx + 1} / {images.length}
                  </span>
                </div>

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPreviewIdx((p) => (p > 0 ? p - 1 : images.length - 1))}
                      className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/55 hover:bg-black/80 text-white cursor-pointer"
                      aria-label="Previous preview photo"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewIdx((p) => (p < images.length - 1 ? p + 1 : 0))}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/55 hover:bg-black/80 text-white cursor-pointer"
                      aria-label="Next preview photo"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              {/* Carousel Multi-Select Thumbnails */}
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold text-slate-600 flex items-center space-x-1">
                  <Images className="w-3.5 h-3.5 text-amber-600" />
                  <span>
                    Carousel Photos ({selectedIndices.length}/{images.length} selected)
                  </span>
                </span>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIndices(
                        selectedIndices.length === images.length ? [] : images.map((_, i) => i)
                      )
                    }
                    className="text-[10.5px] font-bold text-amber-700 hover:text-amber-900 cursor-pointer"
                  >
                    {selectedIndices.length === images.length ? 'Deselect All' : 'Select All'}
                  </button>
                  <button
                    type="button"
                    disabled={isPreparingPhotos}
                    onClick={handleDownloadSelected}
                    className="text-[10.5px] font-bold text-slate-600 hover:text-slate-900 flex items-center space-x-1 cursor-pointer"
                    title="Download selected carousel photos"
                  >
                    <Download className="w-3 h-3" />
                    <span>Save Photos</span>
                  </button>
                </div>
              </div>

              <div className="flex space-x-2 overflow-x-auto no-scrollbar pb-1">
                {images.map((img, idx) => {
                  const isChecked = selectedIndices.includes(idx);
                  return (
                    <div
                      key={idx}
                      onClick={() => setPreviewIdx(idx)}
                      className={`relative w-16 h-12 rounded-xl overflow-hidden shrink-0 border-2 cursor-pointer transition-all ${
                        previewIdx === idx
                          ? 'border-amber-500 shadow-xs'
                          : isChecked
                          ? 'border-emerald-400'
                          : 'border-slate-200 opacity-60'
                      }`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        aria-label={`Select photo ${idx + 1}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePhotoIndex(idx);
                        }}
                        className={`absolute top-1 right-1 w-4 h-4 rounded-full flex items-center justify-center border shadow-xs cursor-pointer ${
                          isChecked
                            ? 'bg-emerald-600 border-white text-white'
                            : 'bg-white/90 border-slate-300 text-transparent'
                        }`}
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Detailed Formatted Message Preview (Editable) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[10.5px] font-black uppercase tracking-wider text-slate-500">
                WhatsApp Detailed Message &amp; Link
              </label>
              <a
                href={shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10.5px] font-bold text-amber-700 hover:underline flex items-center space-x-1"
              >
                <span>Open Link</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <textarea
              rows={7}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-[11px] font-mono text-slate-800 leading-relaxed focus:outline-none focus:bg-white focus:border-amber-500 resize-none"
            />
          </div>

          {statusNotice && (
            <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-900 leading-snug">
              {statusNotice}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div
          className="p-4 pt-3 border-t border-slate-100 bg-white space-y-2 shrink-0"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))' }}
        >
          <button
            type="button"
            disabled={isPreparingPhotos}
            onClick={handleSendWhatsAppWithCarousel}
            className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60 text-white text-xs font-extrabold flex items-center justify-center space-x-2 shadow-md shadow-emerald-600/20 cursor-pointer transition-all"
          >
            {isPreparingPhotos ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <MessageCircle className="w-4 h-4 shrink-0" />
            )}
            <span>
              {isPreparingPhotos ? 'Preparing Carousel Photos...' : 'Send on WhatsApp (Photos + Details)'}
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isPreparingPhotos}
              onClick={handleCopyCurrentPhoto}
              className="w-full py-2 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-amber-400 text-[11px] font-bold flex items-center justify-center space-x-1.5 cursor-pointer transition-colors"
            >
              <Images className="w-3.5 h-3.5 shrink-0" />
              <span>Copy Current Photo</span>
            </button>

            <button
              type="button"
              onClick={handleCopyDetails}
              className="w-full py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center justify-center space-x-1.5 cursor-pointer transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> : <Copy className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
              <span>{copied ? 'Copied Text!' : 'Copy Details & Link'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
