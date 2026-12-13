import React, { useState, useEffect, useRef } from 'react';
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
  Volume2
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
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState(false);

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
  const myAssignedAppointments = inquiries.filter(i => 
    i.assignedDeskId === desk.id && 
    i.type?.toLowerCase().includes('video')
  );

  const activeCar = cars.find(c => c.id === activeAppointment?.carId) || cars[0] || {};
  const roomId = activeAppointment?.roomId || (activeAppointment ? `call-${activeAppointment.id}` : `call-${desk.id}`);

  const cleanupMediaAndListeners = () => {
    const prevRoom = activeRoomIdRef.current;
    if (socket && prevRoom) {
      socket.emit('leave-room', { roomId: prevRoom });
      activeRoomIdRef.current = null;
    }
    if (socket && callListenersRef.current) {
      const { onOffer, onAnswer, onIceCandidate, onPeerLeft, onCallEnded } = callListenersRef.current;
      socket.off('offer', onOffer);
      socket.off('answer', onAnswer);
      socket.off('ice-candidate', onIceCandidate);
      socket.off('peer-left', onPeerLeft);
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
        video: true,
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
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' },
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
        const incomingStream = event.streams?.[0] || remoteStream;
        attachAndPlay(remoteVideoRef.current, incomingStream, true);
        setRemoteConnected(true);
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          setRemoteConnected(true);
          attachAndPlay(remoteVideoRef.current, remoteVideoRef.current?.srcObject || remoteStream, true);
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

        const onCallEnded = ({ roomId: endedRoom } = {}) => {
          if (!endedRoom || endedRoom === callRoomId) {
            handleEndCall(true);
          }
        };

        callListenersRef.current = { onOffer, onAnswer, onIceCandidate, onPeerLeft, onCallEnded };
        socket.on('offer', onOffer);
        socket.on('answer', onAnswer);
        socket.on('ice-candidate', onIceCandidate);
        socket.on('peer-left', onPeerLeft);
        socket.on('call-ended', onCallEnded);

        socket.emit('join-room', {
          roomId: callRoomId,
          role: 'concierge',
          userName: `${desk.name} (${desk.id.toUpperCase()})`
        });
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
    setIsFrontCamera(nextIsFront);
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextIsFront ? 'user' : 'environment' }
      });
      const newTrack = newStream.getVideoTracks()[0];
      if (!newTrack) return;

      if (localStreamRef.current) {
        const oldTrack = localStreamRef.current.getVideoTracks()[0];
        if (oldTrack) {
          localStreamRef.current.removeTrack(oldTrack);
          oldTrack.stop();
        }
        localStreamRef.current.addTrack(newTrack);
        attachAndPlay(localVideoRef.current, localStreamRef.current);
      }
      if (peerConnectionRef.current) {
        const videoSender = peerConnectionRef.current
          .getSenders()
          .find(s => s.track && s.track.kind === 'video');
        if (videoSender) {
          await videoSender.replaceTrack(newTrack);
        }
      }
    } catch (err) {
      console.warn('Switch camera warning:', err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col font-sans">
      {/* Top Caller Header */}
      <header className="bg-slate-950/90 backdrop-blur-md border-b border-slate-800 px-3 sm:px-6 py-3 sm:py-4 sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center space-x-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-cinzel font-black text-sm">
            {desk.avatar || desk.id.toUpperCase()}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-base font-extrabold text-white font-cinzel">
                {desk.name}
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 uppercase tracking-wider">
                {desk.id.toUpperCase()} CALLER DESK
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium">
              {desk.role} • <span className="text-emerald-400 font-bold">● Logged In & Ready</span>
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2.5">
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="px-3.5 py-2 rounded-xl bg-red-950/60 hover:bg-red-900/80 text-red-300 text-xs font-bold transition-colors cursor-pointer border border-red-500/30 flex items-center space-x-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-2.5 sm:p-6 space-y-5 sm:space-y-6">
        {/* INCOMING LIVE CALL ALERT INSIDE DESK PORTAL */}
        {incomingLiveCall && !inCall && (
          <div className="bg-red-950/80 border border-red-500/60 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xl animate-pulse">
            <div className="flex items-center space-x-3">
              <Video className="w-5 h-5 text-red-400 shrink-0" />
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-red-300">
                  Incoming Live Call: {incomingLiveCall.userName || 'VIP Client'}
                </p>
                <p className="text-[11px] text-slate-300">
                  Room: {incomingLiveCall.roomId}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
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
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
              >
                Answer in Desk Portal
              </button>
              <button
                type="button"
                onClick={() => setIncomingLiveCall(null)}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* FULL-SCREEN IN-CALL LIVE BROADCAST VIEWPORT */}
        {inCall && activeAppointment && (
          <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col overflow-hidden select-none animate-fadeIn">
            {/* Remote Fullscreen Video Stage */}
            <div className="relative flex-1 w-full h-full flex items-center justify-center bg-black overflow-hidden">
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                  remoteConnected ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              />

              {!remoteConnected && (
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

              {/* Top Floating HUD (Client & Car Details) */}
              <div
                className="absolute left-3 sm:left-5 z-20 max-w-[60%] sm:max-w-xs"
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
                    <span className="text-amber-400 font-bold">{desk.id.toUpperCase()}</span>
                  </div>
                </div>
              </div>

              {/* Self Preview PIP (Top Right) */}
              <div
                className="absolute right-3 sm:right-5 z-20 w-28 sm:w-44 aspect-[3/4] sm:aspect-video rounded-2xl overflow-hidden border-2 border-amber-400/80 bg-slate-900 shadow-2xl"
                style={{ top: 'max(0.75rem, env(safe-area-inset-top, 0px))' }}
              >
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-1 left-1.5 text-[9px] bg-black/80 text-amber-300 px-1.5 py-0.5 rounded font-bold">
                  You ({desk.name.split(' ')[0]})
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
                <div className="flex items-center space-x-2.5 sm:space-x-3.5 bg-slate-900/90 backdrop-blur-xl border border-slate-700/80 py-2.5 sm:py-3 px-3.5 sm:px-5 rounded-3xl shadow-2xl">
                  <button
                    type="button"
                    onClick={toggleMic}
                    className={`p-3 sm:p-3.5 rounded-full border transition-all cursor-pointer ${
                      micEnabled ? 'bg-slate-800 border-slate-600 text-white' : 'bg-red-950 border-red-500 text-red-400'
                    }`}
                    title={micEnabled ? 'Mute Mic' : 'Unmute Mic'}
                  >
                    {micEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                  </button>

                  <button
                    type="button"
                    onClick={toggleVideo}
                    className={`p-3 sm:p-3.5 rounded-full border transition-all cursor-pointer ${
                      videoEnabled ? 'bg-slate-800 border-slate-600 text-white' : 'bg-red-950 border-red-500 text-red-400'
                    }`}
                    title={videoEnabled ? 'Turn Off Camera' : 'Turn On Camera'}
                  >
                    {videoEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
                  </button>

                  <button
                    type="button"
                    onClick={flipCamera}
                    className="p-3 sm:p-3.5 rounded-full bg-slate-800 border border-slate-600 text-white hover:bg-slate-700 transition-all cursor-pointer"
                    title="Switch Camera"
                  >
                    <SwitchCamera className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEndCall(false)}
                    className="px-4 sm:px-5 py-3 sm:py-3.5 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider flex items-center space-x-1.5 sm:space-x-2 shadow-xl shadow-red-600/30 transition-all cursor-pointer active:scale-95 whitespace-nowrap"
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

        {/* MY ASSIGNED APPOINTMENTS LIST */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-lg font-bold text-white font-cinzel">
                My Assigned 1-on-1 Video Walkarounds ({myAssignedAppointments.length})
              </h2>
              <p className="text-xs text-slate-400">
                VIP customer appointments dispatched specifically to {desk.name} ({desk.id.toUpperCase()})
              </p>
            </div>

            <div className="px-3 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold flex items-center space-x-1.5">
              <Headphones className="w-3.5 h-3.5" />
              <span>Desk Assigned Channel</span>
            </div>
          </div>

          {myAssignedAppointments.length === 0 ? (
            <div className="text-center py-16 bg-slate-950/60 rounded-3xl border border-dashed border-slate-800 p-8 space-y-3">
              <CheckCircle2 className="w-12 h-12 text-slate-600 mx-auto" />
              <div>
                <h3 className="text-sm font-bold text-slate-300 font-cinzel">
                  No Appointments Currently Assigned to {desk.id.toUpperCase()}
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  When the central administrator or sales manager assigns a customer's scheduled walkaround to your desk, it will appear here immediately for you to accept and take live.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myAssignedAppointments.map((app) => {
                const targetCar = cars.find(c => c.id === app.carId) || {};
                const isThisLive = inCall && activeAppointment?.id === app.id;

                return (
                  <div
                    key={app.id}
                    className="p-5 rounded-3xl bg-slate-800/80 border border-slate-700 hover:border-amber-500/60 shadow-xl space-y-4 transition-all"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 rounded-full">
                          {app.type || '1-on-1 Video Walkaround'}
                        </span>
                        <div className="flex items-center space-x-1 text-xs font-bold text-emerald-400">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{app.preferredTime || 'Scheduled Slot'}</span>
                        </div>
                      </div>

                      <div>
                        <h4 className="text-base font-extrabold text-white font-cinzel">
                          {app.customerName || 'VIP Customer'}
                        </h4>
                        <p className="text-xs text-amber-400 font-bold mt-0.5">
                          {app.carTitle || `${targetCar.year || ''} ${targetCar.make || ''} ${targetCar.model || ''}`}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                          {app.customerPhone} • {app.customerEmail}
                        </p>
                      </div>

                      {app.message && (
                        <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-700/60 text-xs text-slate-300">
                          <span className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">
                            Customer Focus Areas / Notes:
                          </span>
                          "{app.message}"
                        </div>
                      )}
                    </div>

                    {/* TAKE UP CALL BUTTON */}
                    <button
                      type="button"
                      onClick={() => handleStartCall(app)}
                      className={`w-full py-3 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center space-x-2 transition-all cursor-pointer shadow-lg ${
                        isThisLive
                          ? 'bg-red-600 hover:bg-red-700 text-white animate-pulse'
                          : 'bg-amber-500 hover:bg-amber-600 text-slate-950 font-black'
                      }`}
                    >
                      <Video className="w-4 h-4" />
                      <span>{isThisLive ? 'Call in Progress (Live)' : 'Take Up Call as per Scheduled Time'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
