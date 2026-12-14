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

export default function CarVideoRecorderModal({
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
  const isRecordingRef = useRef(false);

  useEffect(() => {
    filtersRef.current = { brightness, contrast, saturate, warmth };
  }, [brightness, contrast, saturate, warmth]);

  useEffect(() => {
    mirrorVideoRef.current = mirrorVideo;
  }, [mirrorVideo]);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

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
    } catch (err) {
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
      // Mute/unmute active audio track live during recording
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
    <div className="rounded-2xl border-2 border-amber-400 bg-white shadow-xl overflow-hidden animate-fadeIn">
      {/* Studio Top Bar */}
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
            <Video className="w-4 h-4" />
          </div>
          <div>
            <h5 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider font-cinzel">
              Showroom Camera Studio
            </h5>
            <p className="text-[10px] text-slate-500 font-medium">
              Filters are baked directly into your recorded car video
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-1.5">
          {/* Audio Toggle */}
          <button
            type="button"
            onClick={handleToggleAudioSetting}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center space-x-1.5 border transition-all cursor-pointer ${
              recordWithAudio
                ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
            }`}
            title={recordWithAudio ? 'Click to record WITHOUT microphone sound' : 'Click to record WITH microphone sound'}
          >
            {recordWithAudio ? <Mic className="w-3.5 h-3.5 text-emerald-600" /> : <MicOff className="w-3.5 h-3.5 text-slate-500" />}
            <span>{recordWithAudio ? 'Sound: ON' : 'Sound: OFF (Muted)'}</span>
          </button>

          {/* Filter Panel Toggle */}
          <button
            type="button"
            onClick={() => setShowFiltersPanel((v) => !v)}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center space-x-1.5 border transition-all cursor-pointer ${
              showFiltersPanel
                ? 'bg-amber-100 text-amber-900 border-amber-300'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-700" />
            <span>Enhance Filters</span>
          </button>

          {/* Mirror Video Toggle */}
          <button
            type="button"
            onClick={() => setMirrorVideo((v) => !v)}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center space-x-1 border transition-all cursor-pointer ${
              mirrorVideo
                ? 'bg-indigo-50 text-indigo-700 border-indigo-300 hover:bg-indigo-100'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
            title={mirrorVideo ? 'Video mirrored horizontally (click for Normal)' : 'Normal orientation (click to Mirror)'}
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" />
            <span>{mirrorVideo ? 'Mirror: ON' : 'Mirror: OFF'}</span>
          </button>

          {/* Flip Camera */}
          <button
            type="button"
            onClick={handleFlipCamera}
            disabled={isRecording}
            className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 flex items-center space-x-1 cursor-pointer disabled:opacity-40"
            title="Switch Front / Rear Camera"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Flip</span>
          </button>

          {/* Close Studio */}
          {!isRecording && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
              title="Close Camera Studio"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Viewfinder Canvas */}
      <div className="relative bg-slate-950 aspect-[4/3] sm:aspect-video min-h-[250px] overflow-hidden">
        <video ref={sourceVideoRef} autoPlay muted playsInline className="hidden" />
        <canvas
          ref={canvasRef}
          className="w-full h-full object-cover block"
          style={
            typeof CanvasRenderingContext2D !== 'undefined' && !('filter' in CanvasRenderingContext2D.prototype)
              ? { filter: cssFilterPreview }
              : undefined
          }
        />

        {/* Top-Left Live Status */}
        <div className="absolute top-3 left-3 flex items-center space-x-2">
          {isRecording ? (
            <div className="flex items-center space-x-2 bg-red-600/90 backdrop-blur-xs px-3 py-1 rounded-full shadow-md">
              <span className="w-2 h-2 rounded-full bg-white animate-ping" />
              <span className="text-xs font-extrabold text-white tracking-wider font-mono">
                REC {mins}:{secs}
              </span>
            </div>
          ) : (
            <div className="flex items-center space-x-1.5 bg-black/65 backdrop-blur-xs px-3 py-1 rounded-full border border-white/15">
              <Camera className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[11px] font-bold text-white">Preview Ready</span>
            </div>
          )}

          <div className={`flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold backdrop-blur-xs border ${
            recordWithAudio
              ? 'bg-emerald-950/75 text-emerald-300 border-emerald-400/40'
              : 'bg-slate-900/75 text-slate-300 border-slate-500/40'
          }`}>
            {recordWithAudio ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
            <span>{recordWithAudio ? 'Audio ON' : 'No Audio'}</span>
          </div>

          <div className={`flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold backdrop-blur-xs border ${
            mirrorVideo
              ? 'bg-indigo-950/75 text-indigo-200 border-indigo-400/40'
              : 'bg-slate-900/75 text-slate-300 border-slate-500/40'
          }`}>
            <FlipHorizontal2 className="w-3 h-3" />
            <span>{mirrorVideo ? 'Mirrored' : 'Normal'}</span>
          </div>
        </div>

        {/* Bottom Record / Stop Button */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center space-x-3">
          {!isRecording ? (
            <button
              type="button"
              onClick={handleStartRecording}
              className="bg-red-600 hover:bg-red-700 active:scale-95 text-white px-6 py-2.5 rounded-full text-xs sm:text-sm font-black uppercase tracking-wider flex items-center space-x-2 shadow-2xl border-2 border-white/80 cursor-pointer whitespace-nowrap transition-all"
            >
              <span className="w-3 h-3 rounded-full bg-white" />
              <span>Start Recording</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopRecording}
              className="bg-red-600 hover:bg-red-700 active:scale-95 text-white px-6 py-2.5 rounded-full text-xs sm:text-sm font-black uppercase tracking-wider flex items-center space-x-2 shadow-2xl border-2 border-white/80 cursor-pointer whitespace-nowrap transition-all"
            >
              <span className="w-3 h-3 rounded-xs bg-white" />
              <span>Stop &amp; Save Video</span>
            </button>
          )}
        </div>
      </div>

      {(cameraError || micNote) && (
        <div className="px-4 py-2 bg-amber-50 border-t border-amber-200 text-[11px] font-semibold text-amber-800">
          {cameraError || micNote}
        </div>
      )}

      {/* Enhancement Filters Panel */}
      {showFiltersPanel && (
        <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-3.5">
          {/* Presets Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mr-1 flex items-center space-x-1">
                <Sparkles className="w-3 h-3 text-amber-600" />
                <span>Presets:</span>
              </span>
              {FILTER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    activePreset === preset.id
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:border-amber-400'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="text-[11px] font-bold text-slate-600 hover:text-amber-700 flex items-center space-x-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          {/* Fine-Tune Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white p-2.5 rounded-xl border border-slate-200 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                <span className="flex items-center space-x-1">
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                  <span>Brightness</span>
                </span>
                <span className="font-mono text-amber-700">{brightness}%</span>
              </div>
              <input
                type="range"
                min="60"
                max="150"
                value={brightness}
                onChange={(e) => {
                  setActivePreset('custom');
                  setBrightness(Number(e.target.value));
                }}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>

            <div className="bg-white p-2.5 rounded-xl border border-slate-200 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                <span className="flex items-center space-x-1">
                  <Contrast className="w-3.5 h-3.5 text-slate-700" />
                  <span>Contrast</span>
                </span>
                <span className="font-mono text-amber-700">{contrast}%</span>
              </div>
              <input
                type="range"
                min="60"
                max="160"
                value={contrast}
                onChange={(e) => {
                  setActivePreset('custom');
                  setContrast(Number(e.target.value));
                }}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>

            <div className="bg-white p-2.5 rounded-xl border border-slate-200 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                <span className="flex items-center space-x-1">
                  <Palette className="w-3.5 h-3.5 text-blue-600" />
                  <span>Color Boost</span>
                </span>
                <span className="font-mono text-amber-700">{saturate}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="180"
                value={saturate}
                onChange={(e) => {
                  setActivePreset('custom');
                  setSaturate(Number(e.target.value));
                }}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>

            <div className="bg-white p-2.5 rounded-xl border border-slate-200 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                <span className="flex items-center space-x-1">
                  <Flame className="w-3.5 h-3.5 text-orange-500" />
                  <span>Warmth</span>
                </span>
                <span className="font-mono text-amber-700">{warmth}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="50"
                value={warmth}
                onChange={(e) => {
                  setActivePreset('custom');
                  setWarmth(Number(e.target.value));
                }}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
