import React, { useState, useEffect, useRef } from 'react';
import {
  Camera,
  Mic,
  MicOff,
  SlidersHorizontal,
  Sparkles,
  RefreshCw,
  RotateCcw,
  Sun,
  Contrast,
  Palette,
  Flame,
  X,
  Video,
  FlipHorizontal2
} from 'lucide-react';

const FILTER_PRESETS = [
  { id: 'natural', label: 'Natural', brightness: 100, contrast: 100, saturate: 100, warmth: 0 },
  { id: 'showroom', label: 'Showroom Shine', brightness: 108, contrast: 114, saturate: 118, warmth: 0 },
  { id: 'hdr', label: 'Crisp HDR', brightness: 104, contrast: 125, saturate: 112, warmth: 0 },
  { id: 'golden', label: 'Golden Hour', brightness: 106, contrast: 108, saturate: 116, warmth: 18 },
  { id: 'noir', label: 'Noir Luxe', brightness: 102, contrast: 122, saturate: 0, warmth: 0 }
];

export default function CarVideoStudioModal({
  isOpen,
  onClose,
  onVideoCaptured,
  onFallbackFileCapture
}) {
  const [recordWithAudio, setRecordWithAudio] = useState(true);
  const [mirrorVideo, setMirrorVideo] = useState(true);
  const [facingMode, setFacingMode] = useState('environment');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [showFiltersPanel, setShowFiltersPanel] = useState(true);
  const [activePreset, setActivePreset] = useState('natural');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [warmth, setWarmth] = useState(0);
  const [cameraError, setCameraError] = useState('');
  const [micNote, setMicNote] = useState('');

  const sourceVideoRef = useRef(null);
  const canvasRef = useRef(null);
  const rawStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const rafRef = useRef(null);
  const timerRef = useRef(null);
  const filtersRef = useRef({ brightness: 100, contrast: 100, saturate: 100, warmth: 0 });
  const mirrorVideoRef = useRef(true);

  useEffect(() => {
    filtersRef.current = { brightness, contrast, saturate, warmth };
  }, [brightness, contrast, saturate, warmth]);

  useEffect(() => {
    mirrorVideoRef.current = mirrorVideo;
  }, [mirrorVideo]);

  const stopCameraResources = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch {}
    mediaRecorderRef.current = null;
    if (rawStreamRef.current) {
      rawStreamRef.current.getTracks().forEach((t) => t.stop());
      rawStreamRef.current = null;
    }
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  const buildFilterString = (f) => {
    const parts = [
      `brightness(${f.brightness}%)`,
      `contrast(${f.contrast}%)`,
      `saturate(${f.saturate}%)`
    ];
    if (f.warmth > 0) parts.push(`sepia(${f.warmth}%)`);
    return parts.join(' ');
  };

  const startCameraPreview = async (wantAudio, targetFacing) => {
    stopCameraResources();
    setCameraError('');
    setMicNote('');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      onClose();
      if (onFallbackFileCapture) onFallbackFileCapture();
      return;
    }

    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: targetFacing }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: wantAudio
      });
    } catch {
      if (wantAudio) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: targetFacing } },
            audio: false
          });
          setRecordWithAudio(false);
          setMicNote('Microphone unavailable — recording video without audio.');
        } catch {
          onClose();
          if (onFallbackFileCapture) onFallbackFileCapture();
          return;
        }
      } else {
        onClose();
        if (onFallbackFileCapture) onFallbackFileCapture();
        return;
      }
    }

    rawStreamRef.current = stream;

    const videoEl = sourceVideoRef.current;
    if (!videoEl) return;
    videoEl.srcObject = stream;
    videoEl.muted = true;
    videoEl.playsInline = true;
    await videoEl.play().catch(() => {});

    const drawLoop = () => {
      const canvas = canvasRef.current;
      const vid = sourceVideoRef.current;
      if (!canvas || !vid) return;

      if (vid.readyState >= 2 && vid.videoWidth > 0 && vid.videoHeight > 0) {
        if (canvas.width !== vid.videoWidth || canvas.height !== vid.videoHeight) {
          canvas.width = vid.videoWidth;
          canvas.height = vid.videoHeight;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const filterStr = buildFilterString(filtersRef.current);
          ctx.save();
          if ('filter' in ctx) {
            ctx.filter = filterStr;
          }
          if (mirrorVideoRef.current) {
            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
          }
          ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
          ctx.restore();
        }
      }
      rafRef.current = requestAnimationFrame(drawLoop);
    };

    rafRef.current = requestAnimationFrame(drawLoop);
  };

  useEffect(() => {
    if (!isOpen) {
      stopCameraResources();
      return;
    }
    startCameraPreview(recordWithAudio, facingMode);
    return () => {
      stopCameraResources();
    };
  }, [isOpen]);

  const handleToggleAudioSetting = () => {
    const nextAudio = !recordWithAudio;
    setRecordWithAudio(nextAudio);
    if (isRecording) {
      const audioTracks = rawStreamRef.current?.getAudioTracks() || [];
      if (audioTracks.length > 0) {
        audioTracks.forEach((t) => { t.enabled = nextAudio; });
      } else if (nextAudio) {
        setMicNote('Recording started without microphone. Restart take to capture audio.');
      }
    } else {
      startCameraPreview(nextAudio, facingMode);
    }
  };

  const handleFlipCamera = () => {
    if (isRecording) return;
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    startCameraPreview(recordWithAudio, nextFacing);
  };

  const applyPreset = (preset) => {
    setActivePreset(preset.id);
    setBrightness(preset.brightness);
    setContrast(preset.contrast);
    setSaturate(preset.saturate);
    setWarmth(preset.warmth);
  };

  const resetFilters = () => applyPreset(FILTER_PRESETS[0]);

  const handleStartRecording = () => {
    if (!rawStreamRef.current || isRecording) return;
    setCameraError('');

    try {
      let recordStream = rawStreamRef.current;
      const canvas = canvasRef.current;
      if (canvas && typeof canvas.captureStream === 'function') {
        const filteredVideoStream = canvas.captureStream(30);
        const videoTracks = filteredVideoStream.getVideoTracks();
        const audioTracks = recordWithAudio ? rawStreamRef.current.getAudioTracks() : [];
        audioTracks.forEach((t) => { t.enabled = recordWithAudio; });
        recordStream = new MediaStream([...videoTracks, ...audioTracks]);
      } else if (!recordWithAudio) {
        recordStream = new MediaStream(rawStreamRef.current.getVideoTracks());
      }

      const supportedTypes = [
        'video/mp4',
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm'
      ];
      const chosenMimeType = supportedTypes.find(
        (t) => typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(t)
      ) || '';

      recordedChunksRef.current = [];
      const mediaRecorder = chosenMimeType
        ? new MediaRecorder(recordStream, { mimeType: chosenMimeType })
        : new MediaRecorder(recordStream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const finalMime = mediaRecorder.mimeType || chosenMimeType || 'video/webm';
        const blob = new Blob(recordedChunksRef.current, { type: finalMime });
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setIsRecording(false);
        setRecordingSeconds(0);
        if (blob.size > 0 && onVideoCaptured) {
          onVideoCaptured(blob, finalMime);
        }
        onClose();
      };

      mediaRecorder.start(250);
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      console.error('Recording failed:', err);
      setCameraError('Could not start video recorder on this browser.');
    }
  };

  const handleStopRecording = () => {
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      } else {
        setIsRecording(false);
      }
    } catch {
      setIsRecording(false);
    }
  };

  if (!isOpen) return null;

  const mins = String(Math.floor(recordingSeconds / 60)).padStart(2, '0');
  const secs = String(recordingSeconds % 60).padStart(2, '0');
  const cssFilterPreview = buildFilterString({ brightness, contrast, saturate, warmth });

  return (
    <div className="fixed inset-0 z-[70] w-screen max-w-full min-w-0 bg-white flex flex-col overflow-hidden animate-fadeIn">
      {/* Header */}
      <div
        className="w-full max-w-full min-w-0 px-3 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0"
        style={{ paddingTop: 'max(0.625rem, env(safe-area-inset-top, 0px))' }}
      >
        <div className="flex items-center space-x-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Video className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h5 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider font-cinzel truncate">
              Walkaround Camera Studio
            </h5>
            <p className="text-[10px] text-slate-500 font-medium truncate">
              Sound toggle &amp; baked enhancement filters
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleAudioSetting}
            className={`px-2 py-1.5 rounded-xl text-[10px] font-bold flex items-center space-x-1 border cursor-pointer ${
              recordWithAudio
                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                : 'bg-slate-100 text-slate-600 border-slate-300'
            }`}
          >
            {recordWithAudio ? <Mic className="w-3.5 h-3.5 text-emerald-600" /> : <MicOff className="w-3.5 h-3.5 text-slate-500" />}
            <span>{recordWithAudio ? 'Sound ON' : 'Muted'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowFiltersPanel((v) => !v)}
            className={`p-1.5 rounded-xl border cursor-pointer ${
              showFiltersPanel ? 'bg-amber-100 text-amber-900 border-amber-300' : 'bg-white text-slate-700 border-slate-300'
            }`}
            title="Toggle Video Filters"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setMirrorVideo((v) => !v)}
            className={`p-1.5 rounded-xl border cursor-pointer ${
              mirrorVideo
                ? 'bg-indigo-100 text-indigo-700 border-indigo-300'
                : 'bg-white text-slate-600 border-slate-300'
            }`}
            title={mirrorVideo ? 'Mirror: ON (click for Normal)' : 'Mirror: OFF (click to Mirror)'}
          >
            <FlipHorizontal2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleFlipCamera}
            disabled={isRecording}
            className="p-1.5 rounded-xl bg-white text-slate-700 border border-slate-300 cursor-pointer disabled:opacity-40"
            title="Switch Camera"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {!isRecording && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-200 cursor-pointer"
              title="Close Studio"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Live Preview Canvas */}
      <div className="relative w-full max-w-full min-w-0 flex-1 min-h-0 bg-slate-950 overflow-hidden flex items-center justify-center">
        <video ref={sourceVideoRef} autoPlay muted playsInline className="hidden" />
        <canvas
          ref={canvasRef}
          className="w-full h-full max-w-full max-h-full object-contain block"
          style={
            typeof CanvasRenderingContext2D !== 'undefined' && !('filter' in CanvasRenderingContext2D.prototype)
              ? { filter: cssFilterPreview, maxWidth: '100%', maxHeight: '100%' }
              : { maxWidth: '100%', maxHeight: '100%' }
          }
        />

        <div className="absolute top-3 left-3 flex items-center space-x-2">
          {isRecording ? (
            <div className="flex items-center space-x-2 bg-red-600/90 px-3 py-1 rounded-full shadow-md">
              <span className="w-2 h-2 rounded-full bg-white animate-ping" />
              <span className="text-xs font-extrabold text-white font-mono">
                REC {mins}:{secs}
              </span>
            </div>
          ) : (
            <div className="flex items-center space-x-1.5 bg-black/65 px-3 py-1 rounded-full border border-white/15">
              <Camera className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[11px] font-bold text-white">Preview Ready</span>
            </div>
          )}

          <div className={`flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
            recordWithAudio
              ? 'bg-emerald-950/75 text-emerald-300 border-emerald-400/40'
              : 'bg-slate-900/75 text-slate-300 border-slate-500/40'
          }`}>
            {recordWithAudio ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
            <span>{recordWithAudio ? 'Audio ON' : 'No Audio'}</span>
          </div>

          <div className={`flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
            mirrorVideo
              ? 'bg-indigo-950/75 text-indigo-200 border-indigo-400/40'
              : 'bg-slate-900/75 text-slate-300 border-slate-500/40'
          }`}>
            <FlipHorizontal2 className="w-3 h-3" />
            <span>{mirrorVideo ? 'Mirrored' : 'Normal'}</span>
          </div>
        </div>

        <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
          {!isRecording ? (
            <button
              type="button"
              onClick={handleStartRecording}
              className="bg-red-600 hover:bg-red-700 active:scale-95 text-white px-5 py-2.5 rounded-full text-xs font-black uppercase tracking-wider flex items-center space-x-2 shadow-2xl border-2 border-white/80 cursor-pointer whitespace-nowrap"
            >
              <span className="w-3 h-3 rounded-full bg-white" />
              <span>Start Recording</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopRecording}
              className="bg-red-600 hover:bg-red-700 active:scale-95 text-white px-5 py-2.5 rounded-full text-xs font-black uppercase tracking-wider flex items-center space-x-2 shadow-2xl border-2 border-white/80 cursor-pointer whitespace-nowrap"
            >
              <span className="w-3 h-3 rounded-xs bg-white" />
              <span>Stop &amp; Save</span>
            </button>
          )}
        </div>
      </div>

      {(cameraError || micNote) && (
        <div className="px-3 py-1.5 bg-amber-50 border-t border-amber-200 text-[11px] font-semibold text-amber-800 shrink-0">
          {cameraError || micNote}
        </div>
      )}

      {showFiltersPanel && (
        <div
          className="p-3 bg-slate-50 border-t border-slate-200 space-y-2.5 shrink-0 max-h-[42vh] overflow-y-auto"
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              {FILTER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                    activePreset === preset.id
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="text-[10px] font-bold text-slate-600 hover:text-amber-700 flex items-center space-x-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="bg-white p-2 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-700 mb-0.5">
                <span className="flex items-center space-x-1"><Sun className="w-3 h-3 text-amber-500" /><span>Brightness</span></span>
                <span className="font-mono text-amber-700">{brightness}%</span>
              </div>
              <input type="range" min="60" max="150" value={brightness} onChange={(e) => { setActivePreset('custom'); setBrightness(Number(e.target.value)); }} className="w-full accent-amber-600" />
            </div>

            <div className="bg-white p-2 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-700 mb-0.5">
                <span className="flex items-center space-x-1"><Contrast className="w-3 h-3 text-slate-700" /><span>Contrast</span></span>
                <span className="font-mono text-amber-700">{contrast}%</span>
              </div>
              <input type="range" min="60" max="160" value={contrast} onChange={(e) => { setActivePreset('custom'); setContrast(Number(e.target.value)); }} className="w-full accent-amber-600" />
            </div>

            <div className="bg-white p-2 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-700 mb-0.5">
                <span className="flex items-center space-x-1"><Palette className="w-3 h-3 text-blue-600" /><span>Color Boost</span></span>
                <span className="font-mono text-amber-700">{saturate}%</span>
              </div>
              <input type="range" min="0" max="180" value={saturate} onChange={(e) => { setActivePreset('custom'); setSaturate(Number(e.target.value)); }} className="w-full accent-amber-600" />
            </div>

            <div className="bg-white p-2 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-700 mb-0.5">
                <span className="flex items-center space-x-1"><Flame className="w-3 h-3 text-orange-500" /><span>Warmth</span></span>
                <span className="font-mono text-amber-700">{warmth}%</span>
              </div>
              <input type="range" min="0" max="50" value={warmth} onChange={(e) => { setActivePreset('custom'); setWarmth(Number(e.target.value)); }} className="w-full accent-amber-600" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
