import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  PhoneOff, 
  ShieldCheck, 
  Calendar, 
  Clock, 
  CarFront, 
  CheckCircle2, 
  Headphones, 
  User, 
  LogOut, 
  Sparkles,
  ArrowLeft,
  Flame,
  Phone,
  Mail,
  Check,
  AlertCircle,
  SwitchCamera,
  Volume2,
  Maximize2,
  FlipHorizontal2
} from 'lucide-react';
import { formatINR, API_BASE_URL } from '../utils/format';

export default function DeskCallerPortal({ 
  desk, 
  cars = [], 
  inquiries = [], 
  socket, 
  onLogout, 
  onSwitchToAdmin 
}) {
  const [inCall, setInCall] = useState(false);
  const [activeAppointment, setActiveAppointment] = useState(null);
  const [incomingLiveCall, setIncomingLiveCall] = useState(null);
  const [micEnabled, setMicEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [isFrontCamera, setIsFrontCamera] = useState(true);
  const [isSelfMirrored, setIsSelfMirrored] = useState(true);
  const [isRemoteMirrored, setIsRemoteMirrored] = useState(true);
  const [isLocalMain, setIsLocalMain] = useState(false);
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState(false);
  const [selectedDayFilter, setSelectedDayFilter] = useState('ALL');

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const callListenersRef = useRef(null);
  const activeRoomIdRef = useRef(null);
  const pendingIceRef = useRef([]);

  // Listen for direct live incoming calls strictly inside Desk Portal (never in Admin Portal)
  useEffect(() => {
    if (!socket) return;
    const onIncomingCall = (callData) => {
      if (callData && (!callData.assignedDeskId || callData.assignedDeskId === desk.id)) {
        setIncomingLiveCall(callData);
      }
    };
    const onRemoteEnded = () => {
      setIncomingLiveCall(null);
    };
    socket.on('incoming-call-alert', onIncomingCall);
    socket.on('call-ended', onRemoteEnded);
    return () => {
      socket.off('incoming-call-alert', onIncomingCall);
      socket.off('call-ended', onRemoteEnded);
    };
  }, [socket, desk.id]);

  // Filter ONLY appointments assigned to THIS specific desk
  const myAssignedAppointments = useMemo(() => (
    inquiries.filter(i =>
      i.assignedDeskId === desk.id &&
      i.type?.toLowerCase().includes('video')
    )
  ), [inquiries, desk.id]);

  // Extract clean day & time labels from preferredTime (e.g. "Tomorrow, Dec 14 at 10:30 AM")
  const parseAppointmentSchedule = (app) => {
    const raw = String(app?.preferredTime || '').trim();
    if (!raw) {
      return { dayLabel: 'Scheduled Appointments', timeLabel: 'Scheduled Slot', sortRank: 999 };
    }
    const atMatch = raw.match(/^(.*?)\s+at\s+(.+)$/i);
    if (atMatch) {
      const dayLabel = atMatch[1].trim();
      const timeLabel = atMatch[2].trim();
      const lower = dayLabel.toLowerCase();
      const sortRank = lower.startsWith('today') ? 0 : lower.startsWith('tomorrow') ? 1 : 2;
      return { dayLabel, timeLabel, sortRank };
    }
    const lower = raw.toLowerCase();
    const sortRank = lower.startsWith('today') ? 0 : lower.startsWith('tomorrow') ? 1 : 2;
    return { dayLabel: raw, timeLabel: raw, sortRank };
  };

  // Group appointments day-by-day for easy daily scanning
  const dayGroups = useMemo(() => {
    const groupsMap = new Map();
    for (const app of myAssignedAppointments) {
      const { dayLabel, timeLabel, sortRank } = parseAppointmentSchedule(app);
      const dayKey = dayLabel;
      if (!groupsMap.has(dayKey)) {
        groupsMap.set(dayKey, { dayKey, dayLabel, sortRank, items: [] });
      }
      groupsMap.get(dayKey).items.push({ ...app, _timeLabel: timeLabel, _dayLabel: dayLabel });
    }
    return Array.from(groupsMap.values()).sort((a, b) => {
      if (a.sortRank !== b.sortRank) return a.sortRank - b.sortRank;
      return a.dayLabel.localeCompare(b.dayLabel);
    });
  }, [myAssignedAppointments]);

  const visibleDayGroups = useMemo(() => {
    if (selectedDayFilter === 'ALL') return dayGroups;
    const filtered = dayGroups.filter(g => g.dayKey === selectedDayFilter);
    return filtered.length > 0 ? filtered : dayGroups;
  }, [dayGroups, selectedDayFilter]);

  const activeCar = cars.find(c => c.id === activeAppointment?.carId) || cars[0] || {};
  const roomId = activeAppointment?.roomId || (activeAppointment ? `call-${activeAppointment.id}` : `call-${desk.id}`);

  const cleanupMediaAndListeners = () => {
    const prevRoom = activeRoomIdRef.current;
    if (socket && prevRoom) {
      socket.emit('leave-room', { roomId: prevRoom });
      activeRoomIdRef.current = null;
    }
    if (socket && callListenersRef.current) {
      const { onOffer, onAnswer, onIceCandidate, onPeerLeft, onPeerMediaToggle, onCallEnded } = callListenersRef.current;
      socket.off('offer', onOffer);
      socket.off('answer', onAnswer);
      socket.off('ice-candidate', onIceCandidate);
      socket.off('peer-left', onPeerLeft);
      socket.off('peer-media-toggle', onPeerMediaToggle);
      socket.off('call-ended', onCallEnded);
      callListenersRef.current = null;
    }
    pendingIceRef.current = [];
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    remoteStreamRef.current = null;
  };

  useEffect(() => {
    return () => {
      cleanupMediaAndListeners();
    };
  }, []);

  const attachAndPlay = (videoEl, stream, isRemote = false) => {
    if (!videoEl || !stream) return;
    if (videoEl.srcObject !== stream) {
      videoEl.srcObject = stream;
    }
    const p = videoEl.play?.();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        if (isRemote) {
          videoEl.muted = true;
          videoEl.play?.().catch(() => {});
          setNeedsAudioUnlock(true);
        }
      });
    }
  };

  const handleStartCall = async (appointment) => {
    cleanupMediaAndListeners();
    setIncomingLiveCall(null);
    setActiveAppointment(appointment);
    setRemoteConnected(false);
    setNeedsAudioUnlock(false);
    setIsFrontCamera(true);
    setIsRemoteMirrored(true);
    setIsLocalMain(false);
    setInCall(true);

    const callRoomId = appointment.roomId || `call-${appointment.id}`;
    activeRoomIdRef.current = callRoomId;

    // 1. Notify Backend & Client that Desk is Live (only when tied to a scheduled appointment)
    if (appointment.id && !String(appointment.id).startsWith('direct-')) {
      try {
        await fetch(`${API_BASE_URL}/api/inquiries/${appointment.id}/go-live`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
      } catch (err) {
        console.warn('Go live trigger warning:', err);
      }
    }

    if (socket) {
      socket.emit('admin-go-live', {
        appointmentId: appointment.id,
        carId: appointment.carId,
        carTitle: appointment.carTitle,
        customerName: appointment.customerName,
        customerPhone: appointment.customerPhone,
        roomId: callRoomId,
        callerDeskId: desk.id,
        callerName: desk.name
      });
    }

    // 2. Initialize WebRTC Video Stream
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: true
      }).catch(() =>
        navigator.mediaDevices.getUserMedia({ video: true, audio: false }).catch(() =>
          navigator.mediaDevices.getUserMedia({ video: false, audio: true }).catch(err => {
            console.warn('Webcam fallback on caller desk:', err);
            return null;
          })
        )
      );

      if (stream) {
        localStreamRef.current = stream;
        attachAndPlay(localVideoRef.current, stream);
      }

      const configuration = {
        iceCandidatePoolSize: 4,
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' },
          { urls: 'stun:stun3.l.google.com:19302' },
          { urls: 'stun:global.stun.twilio.com:3478' }
        ]
      };

      const pc = new RTCPeerConnection(configuration);
      peerConnectionRef.current = pc;
      const remoteStream = new MediaStream();
      remoteStreamRef.current = remoteStream;

      const hasAudio = stream && stream.getAudioTracks().length > 0;
      const hasVideo = stream && stream.getVideoTracks().length > 0;
      if (stream) {
        stream.getTracks().forEach(track => pc.addTrack(track, stream));
      }
      if (!hasAudio) {
        pc.addTransceiver('audio', { direction: 'recvonly' });
      }
      if (!hasVideo) {
        pc.addTransceiver('video', { direction: 'recvonly' });
      }

      pc.ontrack = (event) => {
        const track = event.track;
        if (track && !remoteStream.getTracks().some(t => t.id === track.id)) {
          remoteStream.addTrack(track);
        }
        if (track) {
          track.onunmute = () => {
            attachAndPlay(remoteVideoRef.current, remoteStream, true);
            setRemoteConnected(true);
          };
        }
        attachAndPlay(remoteVideoRef.current, remoteStream, true);
        setRemoteConnected(true);
      };

      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
          setRemoteConnected(true);
          attachAndPlay(remoteVideoRef.current, remoteStream, true);
        } else if (pc.iceConnectionState === 'failed') {
          pc.restartIce?.();
        } else if (pc.iceConnectionState === 'closed') {
          setRemoteConnected(false);
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          setRemoteConnected(true);
          attachAndPlay(remoteVideoRef.current, remoteStream, true);
        } else if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          setRemoteConnected(false);
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate && socket) {
          socket.emit('ice-candidate', { roomId: callRoomId, candidate: event.candidate });
        }
      };

      const flushPendingIce = async () => {
        if (!pc.remoteDescription) return;
        const queued = pendingIceRef.current.splice(0);
        for (const cand of queued) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          } catch (err) {
            console.warn('Queued ICE candidate error:', err);
          }
        }
      };

      if (socket) {
        const onOffer = async ({ sdp, roomId: eventRoomId }) => {
          if (eventRoomId && eventRoomId !== callRoomId) return;
          try {
            if (pc.signalingState !== 'stable') {
              await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
            }
            await pc.setRemoteDescription(new RTCSessionDescription(sdp));
            await flushPendingIce();
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socket.emit('answer', { roomId: callRoomId, sdp: answer });
          } catch (e) {
            console.error('Failed to process incoming offer on desk:', e);
          }
        };

        const onAnswer = async ({ sdp, roomId: eventRoomId }) => {
          if (eventRoomId && eventRoomId !== callRoomId) return;
          try {
            if (pc.signalingState === 'have-local-offer') {
              await pc.setRemoteDescription(new RTCSessionDescription(sdp));
              await flushPendingIce();
            }
          } catch (e) {
            console.error('Failed to process answer on desk:', e);
          }
        };

        const onIceCandidate = async ({ candidate, roomId: eventRoomId }) => {
          if (eventRoomId && eventRoomId !== callRoomId) return;
          try {
            if (!candidate) return;
            if (pc.remoteDescription && pc.remoteDescription.type) {
              await pc.addIceCandidate(new RTCIceCandidate(candidate));
            } else {
              pendingIceRef.current.push(candidate);
            }
          } catch (e) {
            console.error('ICE candidate error on desk:', e);
          }
        };

        const onPeerLeft = ({ roomId: leftRoom }) => {
          if (!leftRoom || leftRoom === callRoomId) {
            setRemoteConnected(false);
          }
        };

        const onPeerMediaToggle = ({ type, enabled }) => {
          if (type === 'front-camera') {
            setIsRemoteMirrored(Boolean(enabled));
          }
        };

        const onCallEnded = ({ roomId: endedRoom } = {}) => {
          if (!endedRoom || endedRoom === callRoomId) {
            handleEndCall(true);
          }
        };

        callListenersRef.current = { onOffer, onAnswer, onIceCandidate, onPeerLeft, onPeerMediaToggle, onCallEnded };
        socket.on('offer', onOffer);
        socket.on('answer', onAnswer);
        socket.on('ice-candidate', onIceCandidate);
        socket.on('peer-left', onPeerLeft);
        socket.on('peer-media-toggle', onPeerMediaToggle);
        socket.on('call-ended', onCallEnded);

        socket.emit('join-room', {
          roomId: callRoomId,
          role: 'concierge',
          userName: `${desk.name} (${desk.id.toUpperCase()})`
        });
        socket.emit('media-toggle', { roomId: callRoomId, type: 'front-camera', enabled: true });
      }
    } catch (err) {
      console.error('Failed to init desk caller WebRTC:', err);
    }
  };

  const handleEndCall = (isRemote = false) => {
    const isRemoteEnd = isRemote === true;
    const activeRoom = activeRoomIdRef.current || roomId;
    if (socket && !isRemoteEnd && activeRoom) {
      socket.emit('end-call', { roomId: activeRoom });
    }
    cleanupMediaAndListeners();
    setInCall(false);
    setRemoteConnected(false);
    setNeedsAudioUnlock(false);
    setIsLocalMain(false);
    setActiveAppointment(null);
  };

  const toggleMic = () => {
    if (localStreamRef.current) {
      const track = localStreamRef.current.getAudioTracks()[0];
      if (track) {
        track.enabled = !track.enabled;
        setMicEnabled(track.enabled);
      }
    } else {
      setMicEnabled(!micEnabled);
    }
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      const track = localStreamRef.current.getVideoTracks()[0];
      if (track) {
        track.enabled = !track.enabled;
        setVideoEnabled(track.enabled);
      }
    } else {
      setVideoEnabled(!videoEnabled);
    }
  };

  const flipCamera = async () => {
    const nextIsFront = !isFrontCamera;
    const targetFacing = nextIsFront ? 'user' : 'environment';

    const oldTrack = localStreamRef.current?.getVideoTracks?.()[0];
    const oldDeviceId = oldTrack?.getSettings?.()?.deviceId;
    if (oldTrack) {
      localStreamRef.current.removeTrack(oldTrack);
      oldTrack.stop();
    }

    let newStream = null;
    try {
      newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { exact: targetFacing } }
      });
    } catch {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const cameras = devices.filter(d => d.kind === 'videoinput');
        const otherCam = cameras.find(d => d.deviceId && d.deviceId !== oldDeviceId);
        newStream = await navigator.mediaDevices.getUserMedia({
          video: otherCam ? { deviceId: { exact: otherCam.deviceId } } : { facingMode: targetFacing }
        });
      } catch (err) {
        console.warn('Switch camera warning:', err);
      }
    }

    const newTrack = newStream?.getVideoTracks?.()[0];
    if (!newTrack) return;
    newTrack.enabled = videoEnabled;
    setIsFrontCamera(nextIsFront);

    if (!localStreamRef.current) {
      localStreamRef.current = new MediaStream();
    }
    localStreamRef.current.addTrack(newTrack);
    attachAndPlay(localVideoRef.current, localStreamRef.current);

    if (peerConnectionRef.current) {
      const videoSender =
        peerConnectionRef.current.getSenders().find(s => s.track && s.track.kind === 'video') ||
        peerConnectionRef.current.getTransceivers().find(t => t.sender && t.receiver?.track?.kind === 'video')?.sender;
      if (videoSender) {
        await videoSender.replaceTrack(newTrack);
      }
    }
    const activeRoom = activeRoomIdRef.current || roomId;
    if (socket && activeRoom) {
      socket.emit('media-toggle', { roomId: activeRoom, type: 'front-camera', enabled: nextIsFront });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      {/* Top Caller Header (Light Luxury Theme) */}
      <header
        className="bg-white/95 backdrop-blur-md border-b border-slate-200 px-3 sm:px-6 pb-3 sticky top-0 z-30 flex items-center justify-between gap-2.5 shadow-2xs"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top, 0px))' }}
      >
        <div className="flex items-center space-x-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-amber-50 to-amber-100 border border-amber-200 flex items-center justify-center text-amber-700 font-cinzel font-black text-sm shrink-0 shadow-2xs">
            {desk.avatar || desk.id.toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center flex-wrap gap-1.5">
              <h1 className="text-sm sm:text-base font-extrabold text-slate-900 font-cinzel truncate">
                {desk.name}
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-50 text-amber-700 border border-amber-200 uppercase tracking-wider whitespace-nowrap shrink-0">
                {desk.id.toUpperCase()} DESK
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium flex items-center gap-1.5 truncate">
              <span className="truncate">{desk.role}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1 text-emerald-600 font-bold shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <span>Ready</span>
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="px-3 sm:px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold transition-colors cursor-pointer border border-red-200 flex items-center space-x-1.5 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
        {/* INCOMING LIVE CALL ALERT INSIDE DESK PORTAL */}
        {incomingLiveCall && !inCall && (
          <div className="bg-red-50 border border-red-200 rounded-3xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-red-100 border border-red-200 flex items-center justify-center shrink-0">
                <Video className="w-5 h-5 text-red-600 animate-pulse" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-red-700">
                  Incoming Live Call: {incomingLiveCall.userName || 'VIP Client'}
                </p>
                <p className="text-[11px] text-slate-600 font-medium">
                  Room: {incomingLiveCall.roomId}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() =>
                  handleStartCall({
                    id: `direct-${Date.now()}`,
                    roomId: incomingLiveCall.roomId,
                    carId: incomingLiveCall.carId,
                    carTitle: incomingLiveCall.carTitle || 'Live Vehicle Walkthrough',
                    customerName: incomingLiveCall.userName || 'VIP Client',
                    preferredTime: 'Live Now'
                  })
                }
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider cursor-pointer shadow-sm"
              >
                Answer Full Screen
              </button>
              <button
                type="button"
                onClick={() => setIncomingLiveCall(null)}
                className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* FULL-SCREEN IN-CALL LIVE BROADCAST VIEWPORT */}
        {inCall && activeAppointment && (
          <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col overflow-hidden select-none animate-fadeIn">
            {/* Video Stage */}
            <div className="relative flex-1 w-full h-full bg-black overflow-hidden">
              {/* Remote Video Stream (Main screen by default, clickable top-right PIP when swapped) */}
              <div
                onClick={() => {
                  if (isLocalMain) setIsLocalMain(false);
                }}
                style={isLocalMain ? { top: 'max(0.75rem, env(safe-area-inset-top, 0px))' } : undefined}
                className={
                  isLocalMain
                    ? 'absolute right-3 sm:right-5 z-20 w-28 sm:w-44 aspect-[3/4] sm:aspect-video rounded-2xl overflow-hidden border-2 border-amber-400/80 bg-slate-900 shadow-2xl cursor-pointer active:scale-95 transition-all'
                    : 'absolute inset-0 w-full h-full flex items-center justify-center bg-black z-0'
                }
                title={isLocalMain ? 'Tap to view client full screen' : undefined}
              >
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  style={{ transform: isRemoteMirrored ? 'scaleX(-1)' : 'none' }}
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                    remoteConnected ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                />

                {!remoteConnected && !isLocalMain && (
                  <div className="relative z-10 text-center p-6 space-y-3 max-w-sm">
                    <div className="w-20 h-20 rounded-full bg-slate-900 border border-amber-500/40 flex items-center justify-center mx-auto shadow-2xl">
                      <Video className="w-8 h-8 text-amber-400 animate-pulse" />
                    </div>
                    <h3 className="text-lg font-bold text-white font-cinzel">
                      Broadcasting Live ({desk.id.toUpperCase()})
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {activeAppointment.customerName || 'VIP Client'} has been notified on the app. Video connects automatically.
                    </p>
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-[11px] text-amber-300 font-bold">
                      <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                      <span>Waiting for Client...</span>
                    </div>
                  </div>
                )}

                {isLocalMain && (
                  <>
                    {!remoteConnected && (
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
                        <Video className="w-6 h-6 text-amber-400 animate-pulse" />
                      </div>
                    )}
                    <div className="absolute bottom-1 left-1.5 right-1.5 flex items-center justify-between text-[9px] bg-black/80 text-amber-300 px-1.5 py-0.5 rounded font-bold">
                      <span className="truncate">{activeAppointment.customerName?.split(' ')[0] || 'Client'}</span>
                      <Maximize2 className="w-2.5 h-2.5 shrink-0" />
                    </div>
                  </>
                )}
              </div>

              {/* Local Self-View Stream (Top-right PIP by default, full screen when clicked) */}
              <div
                onClick={() => {
                  if (!isLocalMain) setIsLocalMain(true);
                }}
                style={!isLocalMain ? { top: 'max(0.75rem, env(safe-area-inset-top, 0px))' } : undefined}
                className={
                  isLocalMain
                    ? 'absolute inset-0 w-full h-full bg-black z-0'
                    : 'absolute right-3 sm:right-5 z-20 w-28 sm:w-44 aspect-[3/4] sm:aspect-video rounded-2xl overflow-hidden border-2 border-amber-400/80 bg-slate-900 shadow-2xl cursor-pointer active:scale-95 transition-all'
                }
                title={!isLocalMain ? 'Tap to expand your camera full screen' : undefined}
              >
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{ transform: isFrontCamera && isSelfMirrored ? 'scaleX(-1)' : 'none' }}
                  className="w-full h-full object-cover"
                />
                {!isLocalMain && (
                  <div className="absolute bottom-1 left-1.5 right-1.5 flex items-center justify-between text-[9px] bg-black/80 text-amber-300 px-1.5 py-0.5 rounded font-bold">
                    <span className="truncate">You ({desk.name.split(' ')[0]})</span>
                    <Maximize2 className="w-2.5 h-2.5 shrink-0" />
                  </div>
                )}
              </div>

              {/* Top Floating HUD (Client & Car Details) */}
              <div
                className="absolute left-3 sm:left-5 z-20 max-w-[58%] sm:max-w-xs"
                style={{ top: 'max(0.75rem, env(safe-area-inset-top, 0px))' }}
              >
                <div className="p-3 rounded-2xl bg-slate-900/90 backdrop-blur-md border border-slate-700/80 text-white shadow-xl space-y-1">
                  <div className="flex items-center space-x-1.5 text-xs font-bold font-cinzel">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${remoteConnected ? 'bg-emerald-400 animate-ping' : 'bg-red-500 animate-pulse'}`}></span>
                    <span className="truncate">{activeAppointment.customerName || 'VIP Client'}</span>
                  </div>
                  <p className="text-[11px] text-amber-300 font-bold truncate">
                    {activeAppointment.carTitle || `${activeCar.year || ''} ${activeCar.make || ''} ${activeCar.model || ''}`.trim() || 'VIP Showcase'}
                  </p>
                  <div className="flex items-center space-x-1.5 text-[10px] text-slate-300 font-mono">
                    <span>{remoteConnected ? 'HD Video Active' : 'Waiting for Client'}</span>
                    <span>•</span>
                    <span className="text-amber-400 font-bold">{isFrontCamera ? 'Front' : 'Back'} Cam</span>
                  </div>
                </div>
              </div>

              {/* iOS Safari Unmute Fallback Pill */}
              {needsAudioUnlock && (
                <button
                  type="button"
                  onClick={() => {
                    if (remoteVideoRef.current) {
                      remoteVideoRef.current.muted = false;
                      remoteVideoRef.current.play?.().catch(() => {});
                    }
                    setNeedsAudioUnlock(false);
                  }}
                  className="absolute bottom-24 left-1/2 -translate-x-1/2 z-30 flex items-center space-x-2 px-4 py-2 rounded-full bg-amber-500 text-slate-950 font-bold text-xs shadow-2xl animate-bounce cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Tap to Unmute Audio</span>
                </button>
              )}

              {/* Bottom Floating Controls Toolbar */}
              <div
                className="absolute left-4 right-4 z-20 flex items-center justify-center"
                style={{ bottom: 'max(1.5rem, env(safe-area-inset-bottom, 0px))' }}
              >
                <div className="flex items-center space-x-2 sm:space-x-3 bg-slate-900/90 backdrop-blur-xl border border-slate-700/80 py-2.5 sm:py-3 px-3 sm:px-5 rounded-3xl shadow-2xl">
                  <button
                    type="button"
                    onClick={toggleMic}
                    className={`p-2.5 sm:p-3.5 rounded-full border transition-all cursor-pointer ${
                      micEnabled ? 'bg-slate-800 border-slate-600 text-white' : 'bg-red-950 border-red-500 text-red-400'
                    }`}
                    title={micEnabled ? 'Mute Mic' : 'Unmute Mic'}
                  >
                    {micEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                  </button>

                  <button
                    type="button"
                    onClick={toggleVideo}
                    className={`p-2.5 sm:p-3.5 rounded-full border transition-all cursor-pointer ${
                      videoEnabled ? 'bg-slate-800 border-slate-600 text-white' : 'bg-red-950 border-red-500 text-red-400'
                    }`}
                    title={videoEnabled ? 'Turn Off Camera' : 'Turn On Camera'}
                  >
                    {videoEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
                  </button>

                  <button
                    type="button"
                    onClick={flipCamera}
                    className={`p-2.5 sm:p-3.5 rounded-full border transition-all cursor-pointer ${
                      !isFrontCamera
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-800 border-slate-600 text-white hover:bg-slate-700'
                    }`}
                    title={isFrontCamera ? 'Switch to Back Camera' : 'Switch to Front Camera'}
                  >
                    <SwitchCamera className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (isLocalMain) {
                        setIsSelfMirrored(prev => !prev);
                      } else {
                        setIsRemoteMirrored(prev => !prev);
                      }
                    }}
                    className={`p-2.5 sm:p-3.5 rounded-full border transition-all cursor-pointer ${
                      (isLocalMain ? isSelfMirrored : isRemoteMirrored)
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-800 border-slate-600 text-white hover:bg-slate-700'
                    }`}
                    title="Flip / Mirror Video"
                  >
                    <FlipHorizontal2 className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEndCall(false)}
                    className="px-3.5 sm:px-5 py-2.5 sm:py-3.5 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider flex items-center space-x-1.5 sm:space-x-2 shadow-xl shadow-red-600/30 transition-all cursor-pointer active:scale-95 whitespace-nowrap"
                    title="End Call"
                  >
                    <PhoneOff className="w-5 h-5" />
                    <span>End Call</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MY ASSIGNED APPOINTMENTS LIST — DAY BY DAY (LIGHT LUXURY THEME) */}
        <div className="space-y-5">
          {/* Header & Day Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 font-cinzel">
                    Daily Video Walkaround Schedule
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-100 text-amber-800 border border-amber-200">
                    {myAssignedAppointments.length}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  VIP customer appointments assigned to {desk.name} ({desk.id.toUpperCase()}) grouped by day
                </p>
              </div>

              <div className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold whitespace-nowrap self-start sm:self-auto">
                <Headphones className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>{desk.id.toUpperCase()} Live Channel</span>
              </div>
            </div>

            {dayGroups.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedDayFilter('ALL')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer border ${
                    selectedDayFilter === 'ALL'
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  All Days ({myAssignedAppointments.length})
                </button>
                {dayGroups.map((group) => (
                  <button
                    key={group.dayKey}
                    type="button"
                    onClick={() => setSelectedDayFilter(group.dayKey)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer border flex items-center space-x-1.5 ${
                      selectedDayFilter === group.dayKey
                        ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50 hover:border-amber-200'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>{group.dayLabel}</span>
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                      selectedDayFilter === group.dayKey ? 'bg-white/20 text-white' : 'bg-white border border-slate-200 text-slate-700'
                    }`}>
                      {group.items.length}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {myAssignedAppointments.length === 0 ? (
            <div className="text-center py-14 bg-white rounded-3xl border border-dashed border-slate-300 p-6 sm:p-8 space-y-3 shadow-2xs">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6 text-slate-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800 font-cinzel">
                  No Appointments Assigned to {desk.id.toUpperCase()}
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
                  When the administrator dispatches a customer&apos;s scheduled 1-on-1 walkaround to your desk, each day&apos;s schedule will appear here automatically.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {visibleDayGroups.map((group) => (
                <section key={group.dayKey} className="space-y-3">
                  {/* Day Group Header */}
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900 font-cinzel leading-tight">
                          {group.dayLabel}
                        </h3>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-slate-600 shadow-2xs">
                      {group.items.length} {group.items.length === 1 ? 'Appointment' : 'Appointments'}
                    </span>
                  </div>

                  {/* Appointments Grid for This Day */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {group.items.map((app) => {
                      const targetCar = cars.find(c => c.id === app.carId) || {};
                      const isThisLive = inCall && activeAppointment?.id === app.id;
                      const carThumb = targetCar.images?.[0];

                      return (
                        <div
                          key={app.id}
                          className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200 hover:border-amber-300 shadow-xs hover:shadow-md flex flex-col justify-between gap-4 transition-all"
                        >
                          <div className="space-y-3">
                            {/* Top Row: Time & Badge */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold whitespace-nowrap">
                                <Clock className="w-3.5 h-3.5 shrink-0" />
                                <span>{app._timeLabel || app.preferredTime || 'Scheduled'}</span>
                              </div>
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full whitespace-nowrap truncate max-w-[160px]">
                                {app.type || '1-on-1 Video'}
                              </span>
                            </div>

                            {/* Customer + Car Preview Row */}
                            <div className="flex items-start space-x-3">
                              {carThumb ? (
                                <img
                                  src={carThumb}
                                  alt={app.carTitle || targetCar.model || 'Vehicle'}
                                  className="w-16 h-14 rounded-2xl object-cover bg-slate-100 border border-slate-200 shrink-0"
                                />
                              ) : (
                                <div className="w-16 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                                  <CarFront className="w-6 h-6 text-amber-600" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <h4 className="text-sm sm:text-base font-extrabold text-slate-900 font-cinzel truncate">
                                  {app.customerName || 'VIP Customer'}
                                </h4>
                                <p className="text-xs text-amber-700 font-bold truncate mt-0.5">
                                  {app.carTitle || `${targetCar.year || ''} ${targetCar.make || ''} ${targetCar.model || ''}`.trim() || 'Luxury Vehicle Showcase'}
                                </p>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 mt-1">
                                  {app.customerPhone && (
                                    <span className="inline-flex items-center gap-1 font-mono">
                                      <Phone className="w-3 h-3 text-slate-400" />
                                      <span>{app.customerPhone}</span>
                                    </span>
                                  )}
                                  {app.customerEmail && (
                                    <span className="inline-flex items-center gap-1 truncate max-w-[190px]">
                                      <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                                      <span className="truncate">{app.customerEmail}</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {app.message && (
                              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 leading-relaxed">
                                <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block mb-0.5">
                                  Customer Focus Areas
                                </span>
                                &ldquo;{app.message}&rdquo;
                              </div>
                            )}
                          </div>

                          {/* TAKE UP CALL BUTTON */}
                          <button
                            type="button"
                            onClick={() => handleStartCall(app)}
                            className={`w-full py-3 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center space-x-2 transition-all cursor-pointer shadow-sm active:scale-[0.99] ${
                              isThisLive
                                ? 'bg-red-600 hover:bg-red-700 text-white animate-pulse'
                                : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white'
                            }`}
                          >
                            <Video className="w-4 h-4 shrink-0" />
                            <span>{isThisLive ? 'Call in Progress (Full Screen)' : 'Take Up Call (Full Screen)'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
