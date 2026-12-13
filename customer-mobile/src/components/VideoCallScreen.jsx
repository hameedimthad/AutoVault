import React, { useState, useEffect, useRef } from 'react';
import { 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  PhoneOff, 
  SwitchCamera, 
  Sparkles,
  Volume2,
  Maximize2,
  FlipHorizontal2
} from 'lucide-react';
import { formatINR } from '../utils/format';

export default function VideoCallScreen({ car, socket, onEndCall, currentUser, settings }) {
  const [micEnabled, setMicEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [isFrontCamera, setIsFrontCamera] = useState(true);
  const [isSelfMirrored, setIsSelfMirrored] = useState(true);
  const [isRemoteMirrored, setIsRemoteMirrored] = useState(true);
  const [isLocalMain, setIsLocalMain] = useState(false);
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState(false);
  const [callDuration, setCallDuration] = useState(0);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const pendingIceRef = useRef([]);

  const clientDisplayName = currentUser?.name || 'VIP Client';
  const roomId = car?.roomId || `call-${car?.id || 'car-001'}`;

  useEffect(() => {
    const timer = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDuration = (sec) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  useEffect(() => {
    let active = true;
    pendingIceRef.current = [];
    const remoteStream = new MediaStream();
    remoteStreamRef.current = remoteStream;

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

    const flushPendingIce = async (pc) => {
      if (!pc?.remoteDescription) return;
      const queued = pendingIceRef.current.splice(0);
      for (const cand of queued) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(cand));
        } catch (err) {
          console.warn('Queued ICE candidate error:', err);
        }
      }
    };

    const sendOffer = async () => {
      const pc = peerConnectionRef.current;
      if (!pc || !socket || !active) return;
      try {
        if (pc.signalingState !== 'stable') {
          await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
        }
        const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
        await pc.setLocalDescription(offer);
        socket.emit('offer', { roomId, sdp: offer });
      } catch (e) {
        console.error('Failed to send WebRTC offer:', e);
      }
    };

    const onAnswer = async ({ sdp, roomId: eventRoomId }) => {
      if (eventRoomId && eventRoomId !== roomId) return;
      const pc = peerConnectionRef.current;
      if (!pc || !sdp) return;
      try {
        if (pc.signalingState === 'have-local-offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));
          await flushPendingIce(pc);
        }
      } catch (e) {
        console.error('Failed to set remote answer:', e);
      }
    };

    const onOffer = async ({ sdp, roomId: eventRoomId }) => {
      if (eventRoomId && eventRoomId !== roomId) return;
      const pc = peerConnectionRef.current;
      if (!pc || !sdp) return;
      try {
        if (pc.signalingState !== 'stable') {
          await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
        }
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        await flushPendingIce(pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('answer', { roomId, sdp: answer });
      } catch (e) {
        console.error('Failed to answer remote offer:', e);
      }
    };

    const onIceCandidate = async ({ candidate, roomId: eventRoomId }) => {
      if (eventRoomId && eventRoomId !== roomId) return;
      const pc = peerConnectionRef.current;
      if (!pc || !candidate) return;
      if (pc.remoteDescription && pc.remoteDescription.type) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (e) {
          console.error('ICE candidate error:', e);
        }
      } else {
        pendingIceRef.current.push(candidate);
      }
    };

    let hasReceivedRoomAck = false;
    let fallbackOfferTimer = null;

    const onRoomJoined = ({ roomId: joinedRoom, otherPeers }) => {
      if (joinedRoom === roomId) {
        hasReceivedRoomAck = true;
        if (fallbackOfferTimer) {
          clearTimeout(fallbackOfferTimer);
          fallbackOfferTimer = null;
        }
        if (Array.isArray(otherPeers) && otherPeers.length > 0) {
          sendOffer();
        }
      }
    };

    const onPeerJoined = ({ roomId: joinedRoom, role }) => {
      if ((!joinedRoom || joinedRoom === roomId) && role !== 'customer') {
        hasReceivedRoomAck = true;
        if (fallbackOfferTimer) {
          clearTimeout(fallbackOfferTimer);
          fallbackOfferTimer = null;
        }
        sendOffer();
      }
    };

    const onPeerLeft = ({ roomId: leftRoom }) => {
      if (!leftRoom || leftRoom === roomId) {
        setRemoteConnected(false);
      }
    };

    const onCallEnded = ({ roomId: endedRoom } = {}) => {
      if (!endedRoom || endedRoom === roomId) {
        handleHangup(true);
      }
    };

    const onPeerMediaToggle = ({ type, enabled }) => {
      if (type === 'front-camera') {
        setIsRemoteMirrored(Boolean(enabled));
      }
    };

    async function initWebRTC() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user' },
          audio: true
        }).catch(() =>
          navigator.mediaDevices.getUserMedia({ video: true, audio: false }).catch(() =>
            navigator.mediaDevices.getUserMedia({ video: false, audio: true }).catch(err => {
              console.warn('Camera/mic fallback on client:', err);
              return null;
            })
          )
        );

        if (!active) {
          if (stream) stream.getTracks().forEach(t => t.stop());
          return;
        }

        localStreamRef.current = stream;
        if (stream) {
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
            sendOffer();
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
            socket.emit('ice-candidate', { roomId, candidate: event.candidate });
          }
        };

        if (socket) {
          socket.on('room-joined', onRoomJoined);
          socket.on('peer-joined', onPeerJoined);
          socket.on('peer-left', onPeerLeft);
          socket.on('offer', onOffer);
          socket.on('answer', onAnswer);
          socket.on('ice-candidate', onIceCandidate);
          socket.on('peer-media-toggle', onPeerMediaToggle);
          socket.on('call-ended', onCallEnded);

          socket.emit('join-room', {
            roomId,
            role: 'customer',
            userName: `${clientDisplayName} (VIP Client)`
          });
          socket.emit('media-toggle', { roomId, type: 'front-camera', enabled: isFrontCamera });

          // Safety fallback if signaling server did not emit room-joined ack
          fallbackOfferTimer = setTimeout(() => {
            if (!hasReceivedRoomAck && active && pc.signalingState === 'stable') {
              sendOffer();
            }
          }, 700);
        }
      } catch (err) {
        console.error('Failed to initialize client WebRTC:', err);
      }
    }

    initWebRTC();

    return () => {
      active = false;
      if (fallbackOfferTimer) clearTimeout(fallbackOfferTimer);
      if (socket) {
        socket.emit('leave-room', { roomId });
        socket.off('room-joined', onRoomJoined);
        socket.off('peer-joined', onPeerJoined);
        socket.off('peer-left', onPeerLeft);
        socket.off('offer', onOffer);
        socket.off('answer', onAnswer);
        socket.off('ice-candidate', onIceCandidate);
        socket.off('peer-media-toggle', onPeerMediaToggle);
        socket.off('call-ended', onCallEnded);
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(t => t.stop());
        localStreamRef.current = null;
      }
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
      }
    };
  }, [roomId, socket]);

  const handleHangup = (isRemote = false) => {
    const isRemoteEnd = isRemote === true;
    if (socket && !isRemoteEnd) {
      socket.emit('end-call', { roomId });
    }
    if (socket) {
      socket.emit('leave-room', { roomId });
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    onEndCall();
  };

  const toggleMic = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setMicEnabled(audioTrack.enabled);
      }
    } else {
      setMicEnabled(!micEnabled);
    }
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setVideoEnabled(videoTrack.enabled);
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
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
      localVideoRef.current.play?.().catch(() => {});
    }

    if (peerConnectionRef.current) {
      const videoSender =
        peerConnectionRef.current.getSenders().find(s => s.track && s.track.kind === 'video') ||
        peerConnectionRef.current.getTransceivers().find(t => t.sender && t.receiver?.track?.kind === 'video')?.sender;
      if (videoSender) {
        await videoSender.replaceTrack(newTrack);
      }
    }
    if (socket) {
      socket.emit('media-toggle', { roomId, type: 'front-camera', enabled: nextIsFront });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 flex flex-col justify-between overflow-hidden select-none animate-fadeIn">
      {/* Remote & Local Video Stage */}
      <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
        {/* Remote Video Stream (Main fullscreen by default, clickable top-right PIP when swapped) */}
        <div
          onClick={() => {
            if (isLocalMain) setIsLocalMain(false);
          }}
          className={
            isLocalMain
              ? 'absolute top-12 right-4 w-28 aspect-[3/4] rounded-2xl overflow-hidden border-2 border-amber-400/80 bg-slate-900 shadow-2xl z-20 cursor-pointer active:scale-95 transition-all'
              : 'absolute inset-0 w-full h-full flex items-center justify-center bg-slate-950 z-0'
          }
          title={isLocalMain ? 'Tap to view concierge full screen' : undefined}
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
            <div className="relative z-10 text-center p-6 space-y-4 max-w-sm">
              <div className="w-20 h-20 rounded-full bg-slate-900 border border-amber-500/40 flex items-center justify-center mx-auto shadow-2xl animate-pulse">
                <Video className="w-8 h-8 text-amber-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white font-cinzel">Connecting to Master Concierge...</h3>
                <p className="text-xs text-slate-300 mt-1">
                  Connecting you with Alexander Drake to inspect the {car?.year} {car?.make} {car?.model}.
                </p>
              </div>
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-[11px] text-amber-300 font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                <span>WebRTC Live Room Active</span>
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
              <div className="absolute bottom-1 left-1.5 right-1.5 flex items-center justify-between text-[8px] bg-black/80 text-amber-300 px-1.5 py-0.5 rounded font-bold">
                <span className="truncate">Concierge</span>
                <Maximize2 className="w-2.5 h-2.5 shrink-0" />
              </div>
            </>
          )}
        </div>

        {/* Local Self-View Stream (Top-right PIP by default, fullscreen when clicked) */}
        <div
          onClick={() => {
            if (!isLocalMain) setIsLocalMain(true);
          }}
          className={
            isLocalMain
              ? 'absolute inset-0 w-full h-full bg-black z-0'
              : 'absolute top-12 right-4 w-28 aspect-[3/4] rounded-2xl overflow-hidden border-2 border-amber-400/80 bg-slate-900 shadow-2xl z-20 cursor-pointer active:scale-95 transition-all'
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
            <div className="absolute bottom-1 left-1.5 right-1.5 flex items-center justify-between text-[8px] bg-black/80 text-amber-300 px-1.5 py-0.5 rounded font-bold">
              <span className="truncate">You ({clientDisplayName.split(' ')[0]})</span>
              <Maximize2 className="w-2.5 h-2.5 shrink-0" />
            </div>
          )}
        </div>

        {/* Top Floating HUD: Car Specs & Session Duration */}
        <div className="absolute top-12 left-4 z-20 space-y-2 max-w-[58%] sm:max-w-[240px]">
          <div className="p-3 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200 text-slate-900 shadow-xl">
            <div className="flex items-center space-x-1.5 text-xs font-bold font-cinzel">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
              <span className="truncate">{car?.year} {car?.make} {car?.model}</span>
            </div>
            <p className="text-[11px] text-amber-700 font-extrabold mt-0.5">
              {car?.price ? formatINR(car.price) : 'Certified Luxury'} • {car?.horsepower || 500} HP
            </p>
            <div className="flex items-center space-x-2 text-[9px] text-slate-500 mt-1 font-semibold">
              <span className="font-mono">{formatDuration(callDuration)}</span>
              {settings?.enableInspectionReport !== false && (
                <>
                  <span>•</span>
                  <span className="text-emerald-700 font-bold">Score: {car?.inspectionScore || 99}/100</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Pure High-Definition In-Call Controls Toolbar (No Chat) */}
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
          className="absolute bottom-28 left-1/2 -translate-x-1/2 z-30 flex items-center space-x-2 px-4 py-2 rounded-full bg-amber-500 text-slate-950 font-bold text-xs shadow-2xl animate-bounce cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          <span>Tap to Unmute Audio</span>
        </button>
      )}
      <div className="absolute bottom-8 left-4 right-4 z-20 flex items-center justify-center space-x-2.5 sm:space-x-3.5 bg-white/90 backdrop-blur-xl border border-slate-200 py-3 sm:py-3.5 px-4 sm:px-6 rounded-3xl shadow-2xl max-w-sm mx-auto">
        <button
          onClick={toggleMic}
          className={`p-3 sm:p-3.5 rounded-full border transition-all shadow-xs cursor-pointer ${
            micEnabled ? 'bg-slate-100 border-slate-200 text-slate-700' : 'bg-red-50 border-red-200 text-red-600'
          }`}
          title={micEnabled ? 'Mute Microphone' : 'Unmute Microphone'}
        >
          {micEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
        </button>

        <button
          onClick={toggleVideo}
          className={`p-3 sm:p-3.5 rounded-full border transition-all shadow-xs cursor-pointer ${
            videoEnabled ? 'bg-slate-100 border-slate-200 text-slate-700' : 'bg-red-50 border-red-200 text-red-600'
          }`}
          title={videoEnabled ? 'Stop Video' : 'Start Video'}
        >
          {videoEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
        </button>

        <button
          onClick={flipCamera}
          className="p-3 sm:p-3.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200 transition-all shadow-xs cursor-pointer"
          title="Switch Camera"
        >
          <SwitchCamera className="w-5 h-5" />
        </button>

        <button
          onClick={() => {
            if (isLocalMain) {
              setIsSelfMirrored(prev => !prev);
            } else {
              setIsRemoteMirrored(prev => !prev);
            }
          }}
          className={`p-3 sm:p-3.5 rounded-full border transition-all shadow-xs cursor-pointer ${
            (isLocalMain ? isSelfMirrored : isRemoteMirrored)
              ? 'bg-amber-50 border-amber-300 text-amber-700'
              : 'bg-slate-100 border-slate-200 text-slate-700'
          }`}
          title="Flip / Mirror Video"
        >
          <FlipHorizontal2 className="w-5 h-5" />
        </button>

        <button
          onClick={() => handleHangup(false)}
          className="p-3 sm:p-3.5 rounded-full bg-red-600 hover:bg-red-700 text-white shadow-xl shadow-red-600/30 transition-all cursor-pointer active:scale-95"
          title="End Video Consultation"
        >
          <PhoneOff className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}