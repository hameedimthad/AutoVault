import React, { useState, useEffect, useRef } from 'react';
import { 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  PhoneOff, 
  SwitchCamera, 
  Sparkles 
} from 'lucide-react';
import { formatINR } from '../utils/format';

export default function VideoCallScreen({ car, socket, onEndCall, currentUser }) {
  const [micEnabled, setMicEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [isFrontCamera, setIsFrontCamera] = useState(true);
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [callDuration, setCallDuration] = useState(0);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const peerConnectionRef = useRef(null);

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

    const onAnswer = async ({ sdp }) => {
      try {
        if (peerConnectionRef.current) {
          await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(sdp));
          setRemoteConnected(true);
        }
      } catch (e) {
        console.error(e);
      }
    };

    const onIceCandidate = async ({ candidate }) => {
      try {
        if (peerConnectionRef.current && candidate) {
          await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        }
      } catch (e) {
        console.error(e);
      }
    };

    const onCallEnded = () => {
      handleHangup(true);
    };

    async function initWebRTC() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true
        }).catch(err => {
          console.warn('Camera/mic fallback on client:', err);
          return null;
        });

        if (!active) return;

        localStreamRef.current = stream;
        if (localVideoRef.current && stream) {
          localVideoRef.current.srcObject = stream;
        }

        const configuration = {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' }
          ]
        };

        const pc = new RTCPeerConnection(configuration);
        peerConnectionRef.current = pc;

        if (stream) {
          stream.getTracks().forEach(track => pc.addTrack(track, stream));
        }

        pc.ontrack = (event) => {
          if (remoteVideoRef.current && event.streams[0]) {
            remoteVideoRef.current.srcObject = event.streams[0];
            setRemoteConnected(true);
          }
        };

        pc.onicecandidate = (event) => {
          if (event.candidate && socket) {
            socket.emit('ice-candidate', { roomId, candidate: event.candidate });
          }
        };

        if (socket) {
          socket.on('answer', onAnswer);
          socket.on('ice-candidate', onIceCandidate);
          socket.on('call-ended', onCallEnded);

          socket.emit('join-room', {
            roomId,
            role: 'customer',
            userName: `${clientDisplayName} (VIP Client)`
          });

          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('offer', { roomId, sdp: offer });
        }
      } catch (err) {
        console.error('Failed to initialize client WebRTC:', err);
      }
    }

    initWebRTC();

    return () => {
      active = false;
      if (socket) {
        socket.off('answer', onAnswer);
        socket.off('ice-candidate', onIceCandidate);
        socket.off('call-ended', onCallEnded);
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(t => t.stop());
      }
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
      }
    };
  }, [roomId]);

  const handleHangup = (isRemote = false) => {
    const isRemoteEnd = isRemote === true;
    if (socket && !isRemoteEnd) {
      socket.emit('end-call', { roomId });
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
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

  const flipCamera = () => {
    setIsFrontCamera(!isFrontCamera);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 flex flex-col justify-between overflow-hidden select-none animate-fadeIn">
      {/* Remote Video Stream (Main Fullscreen) */}
      <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className={`w-full h-full object-cover ${remoteConnected ? 'block' : 'hidden'}`}
        />

        {!remoteConnected && (
          <div className="text-center p-6 space-y-4 max-w-sm">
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

        {/* Local Self-View PIP (Top Right) */}
        <div className="absolute top-12 right-4 w-28 aspect-[3/4] rounded-2xl overflow-hidden border-2 border-amber-400/80 bg-slate-900 shadow-2xl z-20">
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-1 left-1.5 text-[8px] bg-black/80 text-amber-300 px-1 rounded font-bold">
            You ({clientDisplayName.split(' ')[0]})
          </div>
        </div>

        {/* Top Floating HUD: Car Specs & Session Duration */}
        <div className="absolute top-12 left-4 z-20 space-y-2">
          <div className="p-3 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200 text-slate-900 max-w-[240px] shadow-xl">
            <div className="flex items-center space-x-1.5 text-xs font-bold font-cinzel">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
              <span className="truncate">{car?.year} {car?.make} {car?.model}</span>
            </div>
            <p className="text-[11px] text-amber-700 font-extrabold mt-0.5">
              {car?.price ? formatINR(car.price) : 'Certified Luxury'} • {car?.horsepower || 500} HP
            </p>
            <div className="flex items-center space-x-2 text-[9px] text-slate-500 mt-1 font-semibold">
              <span className="font-mono">{formatDuration(callDuration)}</span>
              <span>•</span>
              <span className="text-emerald-700 font-bold">Score: {car?.inspectionScore || 99}/100</span>
            </div>
          </div>
        </div>
      </div>

      {/* Pure High-Definition In-Call Controls Toolbar (No Chat) */}
      <div className="absolute bottom-8 left-4 right-4 z-20 flex items-center justify-center space-x-4 bg-white/90 backdrop-blur-xl border border-slate-200 py-3.5 px-6 rounded-3xl shadow-2xl max-w-xs mx-auto">
        <button
          onClick={toggleMic}
          className={`p-3.5 rounded-full border transition-all shadow-xs cursor-pointer ${
            micEnabled ? 'bg-slate-100 border-slate-200 text-slate-700' : 'bg-red-50 border-red-200 text-red-600'
          }`}
          title={micEnabled ? 'Mute Microphone' : 'Unmute Microphone'}
        >
          {micEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
        </button>

        <button
          onClick={toggleVideo}
          className={`p-3.5 rounded-full border transition-all shadow-xs cursor-pointer ${
            videoEnabled ? 'bg-slate-100 border-slate-200 text-slate-700' : 'bg-red-50 border-red-200 text-red-600'
          }`}
          title={videoEnabled ? 'Stop Video' : 'Start Video'}
        >
          {videoEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
        </button>

        <button
          onClick={flipCamera}
          className="p-3.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200 transition-all shadow-xs cursor-pointer"
          title="Switch Camera"
        >
          <SwitchCamera className="w-5 h-5" />
        </button>

        <button
          onClick={() => handleHangup(false)}
          className="p-3.5 rounded-full bg-red-600 hover:bg-red-700 text-white shadow-xl shadow-red-600/30 transition-all cursor-pointer active:scale-95"
          title="End Video Consultation"
        >
          <PhoneOff className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}