import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  PhoneOff, 
  UserCheck, 
  ShieldCheck, 
  Calendar, 
  CarFront, 
  CheckCircle2, 
  Headphones,
  Users,
  Sparkles,
  Plus,
  Key,
  Copy,
  Check,
  Power,
  LogIn,
  LogOut,
  X,
  ExternalLink,
  Lock,
  User,
  Trash2,
  RotateCcw,
  Edit3,
  MapPin,
  Building2,
  Clock,
  SlidersHorizontal
} from 'lucide-react';
import { formatINR, API_BASE_URL } from '../utils/format';

const parseTimeToMinutes = (str) => {
  if (!str) return 0;
  const match = str.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!match) return 0;
  let h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  const meridiem = match[3].toUpperCase();
  if (meridiem === 'PM' && h < 12) h += 12;
  if (meridiem === 'AM' && h === 12) h = 0;
  return h * 60 + m;
};

const formatMinutesToTime = (mins) => {
  const norm = ((mins % 1440) + 1440) % 1440;
  let h = Math.floor(norm / 60);
  const m = norm % 60;
  const meridiem = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h < 10 ? '0' : ''}${h}:${m < 10 ? '0' : ''}${m} ${meridiem}`;
};

export default function VideoConsultationRoom({ 
  socket, 
  cars = [], 
  inquiries = [], 
  showrooms = [],
  onInquiryUpdated,
  onGoLiveAppointment, 
  activeIncomingCall, 
  onCloseCall 
}) {
  const [localInquiries, setLocalInquiries] = useState(inquiries);

  useEffect(() => {
    setLocalInquiries(inquiries);
  }, [inquiries]);

  useEffect(() => {
    if (socket) {
      const handleInqUpdate = (updatedInq) => {
        setLocalInquiries(prev => prev.map(i => i.id === updatedInq.id ? updatedInq : i));
      };
      socket.on('inquiry-updated', handleInqUpdate);
      return () => {
        socket.off('inquiry-updated', handleInqUpdate);
      };
    }
  }, [socket]);
  const [desks, setDesks] = useState(() => {
    try {
      const cached = localStorage.getItem('av_desks_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [
      { id: 'desk-1', name: 'Alexander Drake', role: 'Managing Director & Lead Appraiser', username: 'alexander.drake', password: 'vault@desk1', enabled: true, isLoggedIn: true, status: 'Ready' },
      { id: 'desk-2', name: 'Priya Sharma', role: 'Senior VIP Client Partner', username: 'priya.sharma', password: 'vault@desk2', enabled: true, isLoggedIn: false, status: 'Logged Out' },
      { id: 'desk-3', name: 'Rohan Mehta', role: 'Technical Inspection Specialist', username: 'rohan.mehta', password: 'vault@desk3', enabled: true, isLoggedIn: false, status: 'Logged Out' },
      { id: 'desk-4', name: 'David Chen', role: 'Exotic Portfolio Concierge', username: 'david.chen', password: 'vault@desk4', enabled: true, isLoggedIn: false, status: 'Logged Out' },
      { id: 'desk-5', name: 'Ananya Varma', role: 'Supercar Experience Consultant', username: 'ananya.varma', password: 'vault@desk5', enabled: true, isLoggedIn: false, status: 'Logged Out' },
      { id: 'desk-6', name: 'Siddharth Roy', role: 'Bespoke Commissioning Specialist', username: 'siddharth.roy', password: 'vault@desk6', enabled: true, isLoggedIn: false, status: 'Logged Out' }
    ];
  });
  const [activeDesk, setActiveDesk] = useState('desk-1');
  const [inCall, setInCall] = useState(false);
  const [roomId, setRoomId] = useState(activeIncomingCall ? activeIncomingCall.roomId : 'call-car-001');
  const [selectedCarId, setSelectedCarId] = useState(activeIncomingCall ? activeIncomingCall.carId : 'car-001');
  const [micEnabled, setMicEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [remoteConnected, setRemoteConnected] = useState(false);

  // Desk Management Modals
  const [isAddDeskModalOpen, setIsAddDeskModalOpen] = useState(false);
  const [newDeskName, setNewDeskName] = useState('');
  const [newDeskRole, setNewDeskRole] = useState('');
  const [newDeskUsername, setNewDeskUsername] = useState('');
  const [newDeskPassword, setNewDeskPassword] = useState('');
  
  const [isCredentialsModalOpen, setIsCredentialsModalOpen] = useState(false);
  const [isMemberLoginModalOpen, setIsMemberLoginModalOpen] = useState(false);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [copiedDeskId, setCopiedDeskId] = useState(null);

  // Edit Desk Modal State
  const [isEditDeskModalOpen, setIsEditDeskModalOpen] = useState(false);
  const [editingDesk, setEditingDesk] = useState(null);
  const [editDeskName, setEditDeskName] = useState('');
  const [editDeskRole, setEditDeskRole] = useState('');
  const [editDeskUsername, setEditDeskUsername] = useState('');
  const [editDeskPassword, setEditDeskPassword] = useState('');
  const [editDeskShowroomId, setEditDeskShowroomId] = useState('showroom-001');
  const [editDeskShowroomName, setEditDeskShowroomName] = useState('AutoVault Mumbai - BKC Flagship Pavilion');

  // Location filter state (Dynamically synced with Showrooms)
  const [selectedShowroomFilter, setSelectedShowroomFilter] = useState('all');
  const [newDeskShowroomId, setNewDeskShowroomId] = useState('showroom-001');
  const [newDeskShowroomName, setNewDeskShowroomName] = useState('AutoVault Mumbai - BKC Flagship Pavilion');

  const dynamicHubs = useMemo(() => {
    const list = [{ id: 'all', label: 'All Hubs', name: 'All Hubs (Floating Concierge)' }];
    (showrooms || []).forEach(s => {
      let label = s.name.replace(/^AutoVault\s*/i, '').split('-')[0]?.trim() || s.city || s.name;
      list.push({ id: s.id, label, name: s.name });
    });
    return list;
  }, [showrooms]);

  const SHOWROOM_OPTIONS = dynamicHubs;

  // Auto-reset filter if active filtered hub was deleted
  useEffect(() => {
    if (selectedShowroomFilter !== 'all' && !showrooms.some(s => s.id === selectedShowroomFilter)) {
      setSelectedShowroomFilter('all');
    }
  }, [showrooms, selectedShowroomFilter]);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const peerConnectionRef = useRef(null);

// 1-on-1 VIP Video Tour Slot Configuration State
  const [isSlotModalOpen, setIsSlotModalOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [applyToAllDays, setApplyToAllDays] = useState(false);
  const [startTime, setStartTime] = useState('10:00 AM');
  const [endTime, setEndTime] = useState('07:00 PM');
  const [slotDuration, setSlotDuration] = useState(45);
  const [lunchBreakEnabled, setLunchBreakEnabled] = useState(true);
  const [lunchStartTime, setLunchStartTime] = useState('01:00 PM');
  const [lunchEndTime, setLunchEndTime] = useState('02:00 PM');
  const [newSlotTime, setNewSlotTime] = useState('');
  const [slotSchedule, setSlotSchedule] = useState({
    defaultSlots: ['10:30 AM', '01:00 PM', '02:30 PM', '04:30 PM', '06:00 PM'],
    dayWiseSlots: {}
  });

  const generatedSlots = useMemo(() => {
    const dur = parseInt(slotDuration, 10) || 45;
    const startMins = parseTimeToMinutes(startTime);
    const endMins = parseTimeToMinutes(endTime);
    const lunchStartMins = parseTimeToMinutes(lunchStartTime);
    const lunchEndMins = parseTimeToMinutes(lunchEndTime);

    if (startMins >= endMins || dur <= 0) return [];

    const slots = [];
    let curr = startMins;
    while (curr + dur <= endMins) {
      const slotEndMins = curr + dur;
      const overlapsWithLunch = lunchBreakEnabled && (curr < lunchEndMins && slotEndMins > lunchStartMins);
      if (!overlapsWithLunch) {
        const sStart = formatMinutesToTime(curr);
        const sEnd = formatMinutesToTime(slotEndMins);
        slots.push({
          time: sStart,
          endTime: sEnd,
          label: `${sStart} - ${sEnd}`
        });
      }
      curr += dur;
    }
    return slots;
  }, [startTime, endTime, slotDuration, lunchBreakEnabled, lunchStartTime, lunchEndTime]);

  const allDisplaySlots = useMemo(() => {
    const current = slotSchedule.dayWiseSlots?.[selectedDay] || slotSchedule.defaultSlots || [];
    const list = [...generatedSlots];
    current.forEach(cTime => {
      if (!list.some(s => s.time === cTime)) {
        list.push({
          time: cTime,
          endTime: formatMinutesToTime(parseTimeToMinutes(cTime) + Number(slotDuration)),
          label: `${cTime}`,
          isCustom: true
        });
      }
    });
    list.sort((a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));
    return list;
  }, [generatedSlots, slotSchedule, selectedDay, slotDuration]);

  const fetchVideoSlots = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/video-tour/slots`);
      const data = await res.json();
      if (data.success && data.data) {
        setSlotSchedule(data.data);
        if (data.data.startTime) setStartTime(data.data.startTime);
        if (data.data.endTime) setEndTime(data.data.endTime);
        if (data.data.slotDuration) setSlotDuration(data.data.slotDuration);
        if (data.data.lunchBreakEnabled !== undefined) setLunchBreakEnabled(data.data.lunchBreakEnabled);
        if (data.data.lunchStartTime) setLunchStartTime(data.data.lunchStartTime);
        if (data.data.lunchEndTime) setLunchEndTime(data.data.lunchEndTime);
      }
    } catch (e) {
      console.warn('Fallback video slots:', e);
    }
  };

  const persistVideoSlotsSchedule = async (newSchedule) => {
    try {
      const payload = {
        ...newSchedule,
        startTime,
        endTime,
        slotDuration,
        lunchBreakEnabled,
        lunchStartTime,
        lunchEndTime
      };
      await fetch(`${API_BASE_URL}/api/video-tour/slots`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (err) {
      console.error('Failed to save video slots:', err);
    }
  };

  const handleSaveVideoSlots = async () => {
    try {
      let finalSchedule = { ...slotSchedule };
      if (applyToAllDays) {
        const current = slotSchedule.dayWiseSlots?.[selectedDay] || slotSchedule.defaultSlots || [];
        const allDaysObj = {};
        ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].forEach(d => {
          allDaysObj[d] = [...current];
        });
        finalSchedule.dayWiseSlots = allDaysObj;
        setSlotSchedule(finalSchedule);
      }
      await persistVideoSlotsSchedule(finalSchedule);
      setIsSlotModalOpen(false);
    } catch (err) {
      console.error('Failed to save video slots:', err);
    }
  };

  const handleToggleVideoSlot = (slotTime) => {
    const current = slotSchedule.dayWiseSlots?.[selectedDay] || slotSchedule.defaultSlots || [];
    let updatedList;
    if (current.includes(slotTime)) {
      updatedList = current.filter(s => s !== slotTime);
    } else {
      updatedList = [...current, slotTime];
      updatedList.sort((a, b) => parseTimeToMinutes(a) - parseTimeToMinutes(b));
    }

    let updatedSchedule;
    if (applyToAllDays) {
      const allDaysObj = {};
      ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].forEach(d => {
        allDaysObj[d] = [...updatedList];
      });
      updatedSchedule = {
        ...slotSchedule,
        dayWiseSlots: allDaysObj
      };
    } else {
      updatedSchedule = {
        ...slotSchedule,
        dayWiseSlots: {
          ...slotSchedule.dayWiseSlots,
          [selectedDay]: updatedList
        }
      };
    }
    setSlotSchedule(updatedSchedule);
    persistVideoSlotsSchedule(updatedSchedule);
  };

  const handleApplySplitToDay = () => {
    const allTimes = generatedSlots.map(s => s.time);
    let updatedSchedule;
    if (applyToAllDays) {
      const allDaysObj = {};
      ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].forEach(d => {
        allDaysObj[d] = [...allTimes];
      });
      updatedSchedule = { ...slotSchedule, dayWiseSlots: allDaysObj };
    } else {
      updatedSchedule = {
        ...slotSchedule,
        dayWiseSlots: {
          ...slotSchedule.dayWiseSlots,
          [selectedDay]: allTimes
        }
      };
    }
    setSlotSchedule(updatedSchedule);
    persistVideoSlotsSchedule(updatedSchedule);
  };

  const handleSelectAllGenerated = () => {
    const allTimes = generatedSlots.map(s => s.time);
    let updatedSchedule;
    if (applyToAllDays) {
      const allDaysObj = {};
      ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].forEach(d => {
        allDaysObj[d] = [...allTimes];
      });
      updatedSchedule = { ...slotSchedule, dayWiseSlots: allDaysObj };
    } else {
      updatedSchedule = {
        ...slotSchedule,
        dayWiseSlots: {
          ...slotSchedule.dayWiseSlots,
          [selectedDay]: allTimes
        }
      };
    }
    setSlotSchedule(updatedSchedule);
    persistVideoSlotsSchedule(updatedSchedule);
  };

  const handleDeselectAll = () => {
    let updatedSchedule;
    if (applyToAllDays) {
      const allDaysObj = {};
      ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].forEach(d => {
        allDaysObj[d] = [];
      });
      updatedSchedule = { ...slotSchedule, dayWiseSlots: allDaysObj };
    } else {
      updatedSchedule = {
        ...slotSchedule,
        dayWiseSlots: {
          ...slotSchedule.dayWiseSlots,
          [selectedDay]: []
        }
      };
    }
    setSlotSchedule(updatedSchedule);
    persistVideoSlotsSchedule(updatedSchedule);
  };

  const handleAddCustomSlot = (e) => {
    e.preventDefault();
    if (!newSlotTime.trim()) return;
    const current = slotSchedule.dayWiseSlots?.[selectedDay] || slotSchedule.defaultSlots || [];
    if (!current.includes(newSlotTime.trim())) {
      const updated = [...current, newSlotTime.trim()];
      updated.sort((a, b) => parseTimeToMinutes(a) - parseTimeToMinutes(b));
      const updatedSchedule = {
        ...slotSchedule,
        dayWiseSlots: {
          ...slotSchedule.dayWiseSlots,
          [selectedDay]: updated
        }
      };
      setSlotSchedule(updatedSchedule);
      persistVideoSlotsSchedule(updatedSchedule);
      setNewSlotTime('');
    }
  };

  // Fetch Desks and Video Slots from Server & Listen for updates
  useEffect(() => {
    fetchDesks();
    fetchVideoSlots();

    // Check URL parameters for direct desk login link (e.g., ?desk=desk-2)
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const deskParam = params.get('desk');
      if (deskParam) {
        setActiveDesk(deskParam);
      }
    }

    if (socket) {
      socket.on('desks-updated', (updatedDesks) => {
        if (Array.isArray(updatedDesks) && updatedDesks.length > 0) {
          setDesks(updatedDesks);
        }
      });
      const handleSlotsUpdated = (updated) => {
        if (updated) setSlotSchedule(updated);
      };
      socket.on('video-tour-slots-updated', handleSlotsUpdated);
      return () => {
        socket.off('desks-updated');
        socket.off('video-tour-slots-updated', handleSlotsUpdated);
      };
    }
  }, [socket]);

  const fetchDesks = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/desks`);
      const data = await res.json();
      if (data.success && data.data && data.data.length > 0) {
        setDesks(data.data);
      }
    } catch (err) {
      console.warn('Using local desk roster fallback:', err);
    }
  };

  const currentDesk = desks.find(d => d.id === activeDesk) || desks[0];
  const activeCar = cars.find(c => c.id === selectedCarId) || cars[0] || {};

  const [queueFilter, setQueueFilter] = useState('ready'); // 'ready', 'completed', 'did-not-happen', 'all'

  // Update appointment status (e.g. Completed, Did Not Happen, Confirmed)
  const handleUpdateAppointmentStatus = async (appointmentId, newStatus) => {
    // Optimistic update
    setLocalInquiries(prev => prev.map(i => i.id === appointmentId ? { ...i, status: newStatus } : i));

    try {
      const res = await fetch(`${API_BASE_URL}/api/inquiries/${appointmentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (data.success && onInquiryUpdated) {
        onInquiryUpdated(data.data);
      }
    } catch (err) {
      console.error('Failed to update appointment status:', err);
    }
  };

  // Delete appointment
  const handleDeleteAppointment = async (appointmentId) => {
    if (!confirm('Are you sure you want to permanently delete this video appointment?')) return;
    // Optimistic delete
    setLocalInquiries(prev => prev.filter(i => i.id !== appointmentId));

    try {
      await fetch(`${API_BASE_URL}/api/inquiries/${appointmentId}`, {
        method: 'DELETE'
      });
    } catch (err) {
      console.error('Failed to delete appointment:', err);
    }
  };

  // STRICT FILTER: Only 1-on-1 Video Walkaround appointments
  const allVideoAppointments = localInquiries.filter(i => 
    i.type?.toLowerCase().includes('video')
  );

  const videoAppointments = allVideoAppointments.filter(app => {
    if (queueFilter === 'ready') return app.status !== 'Completed' && app.status !== 'Did Not Happen';
    if (queueFilter === 'completed') return app.status === 'Completed';
    if (queueFilter === 'did-not-happen') return app.status === 'Did Not Happen';
    return true;
  });

  useEffect(() => {
    if (activeIncomingCall) {
      setRoomId(activeIncomingCall.roomId || `call-${activeIncomingCall.carId}`);
      if (activeIncomingCall.carId) {
        setSelectedCarId(activeIncomingCall.carId);
      }
      if (!inCall) {
        startConsultation();
      }
    }
  }, [activeIncomingCall]);

  const startConsultation = async () => {
    setInCall(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      }).catch(err => {
        console.warn('Webcam hardware fallback on studio:', err);
        return null;
      });

      if (stream) {
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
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
        socket.emit('join-room', {
          roomId,
          role: 'concierge',
          userName: `${currentDesk.name} (${currentDesk.role})`
        });

        socket.on('offer', async ({ sdp }) => {
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('answer', { roomId, sdp: answer });
          setRemoteConnected(true);
        });

        socket.on('answer', async ({ sdp }) => {
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));
          setRemoteConnected(true);
        });

        socket.on('ice-candidate', async ({ candidate }) => {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          } catch (e) {
            console.error('Error adding ice candidate:', e);
          }
        });
      }
    } catch (err) {
      console.error('Failed to start studio WebRTC session:', err);
    }
  };

  const endCall = () => {
    if (socket) {
      socket.emit('end-call', { roomId });
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }
    setInCall(false);
    setRemoteConnected(false);
    if (onCloseCall) onCloseCall();
  };

  const toggleMic = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setMicEnabled(audioTrack.enabled);
      }
    }
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setVideoEnabled(videoTrack.enabled);
      }
    }
  };

  // Toggle desk enable/disable
  const handleToggleDeskEnabled = async (deskId, currentEnabled, e) => {
    e.stopPropagation();
    const nextState = !currentEnabled;
    const updated = desks.map(d => d.id === deskId ? { ...d, enabled: nextState } : d);
    setDesks(updated);
    try { localStorage.setItem('av_desks_cache', JSON.stringify(updated)); } catch {}

    try {
      const res = await fetch(`${API_BASE_URL}/api/desks/${deskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: nextState })
      });
      const data = await res.json();
      if (data.success) {
        fetchDesks();
      }
    } catch (err) {
      console.error('Failed to toggle desk state:', err);
    }
  };

  const handleDeleteDesk = async (deskId, deskName, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete ${deskName || deskId.toUpperCase()}? This will permanently remove this desk from concierge capacity.`)) {
      return;
    }

    const updated = desks.filter(d => d.id !== deskId);
    setDesks(updated);
    try { localStorage.setItem('av_desks_cache', JSON.stringify(updated)); } catch {}

    if (activeDesk === deskId) {
      const remaining = updated.find(d => d.enabled) || updated[0];
      if (remaining) setActiveDesk(remaining.id);
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/desks/${deskId}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        fetchDesks();
      }
    } catch (err) {
      console.error('Failed to delete desk:', err);
    }
  };

  const handleOpenEditDesk = (desk) => {
    setEditingDesk(desk);
    setEditDeskName(desk.name || '');
    setEditDeskRole(desk.role || '');
    setEditDeskUsername(desk.username || '');
    setEditDeskPassword(desk.password || '');
    setEditDeskShowroomId(desk.showroomId || 'showroom-001');
    setEditDeskShowroomName(desk.showroomName || 'AutoVault Mumbai - BKC Flagship Pavilion');
    setIsEditDeskModalOpen(true);
  };

  const handleSaveEditDesk = async (e) => {
    e.preventDefault();
    if (!editingDesk || !editDeskName || !editDeskRole) return;

    const matchedHub = SHOWROOM_OPTIONS.find(s => s.id === editDeskShowroomId);
    const chosenShowroomName = matchedHub?.name || editDeskShowroomName;

    const updated = desks.map(d => d.id === editingDesk.id ? {
      ...d,
      name: editDeskName,
      role: editDeskRole,
      username: editDeskUsername,
      password: editDeskPassword,
      showroomId: editDeskShowroomId,
      showroomName: chosenShowroomName
    } : d);

    setDesks(updated);
    try { localStorage.setItem('av_desks_cache', JSON.stringify(updated)); } catch {}

    try {
      await fetch(`${API_BASE_URL}/api/desks/${editingDesk.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editDeskName,
          role: editDeskRole,
          username: editDeskUsername,
          password: editDeskPassword,
          showroomId: editDeskShowroomId,
          showroomName: chosenShowroomName
        })
      });
      fetchDesks();
      setIsEditDeskModalOpen(false);
    } catch (err) {
      console.error('Failed to update desk:', err);
    }
  };

  // Toggle desk login state (online / offline)
  const handleToggleDeskLogin = async (deskId, currentLoggedIn, e) => {
    e.stopPropagation();
    try {
      const res = await fetch(`${API_BASE_URL}/api/desks/${deskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          isLoggedIn: !currentLoggedIn,
          status: !currentLoggedIn ? 'Ready' : 'Offline'
        })
      });
      const data = await res.json();
      if (data.success) {
        fetchDesks();
      }
    } catch (err) {
      console.error('Failed to toggle desk login state:', err);
    }
  };

  // Add new desk
  const handleAddDeskSubmit = async (e) => {
    e.preventDefault();
    if (!newDeskName || !newDeskRole) return;

    const matchedHub = SHOWROOM_OPTIONS.find(s => s.id === newDeskShowroomId);
    const chosenShowroomName = matchedHub?.name || newDeskShowroomName;

    try {
      const res = await fetch(`${API_BASE_URL}/api/desks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newDeskName,
          role: newDeskRole,
          username: newDeskUsername || newDeskName.toLowerCase().replace(/\s+/g, '.'),
          password: newDeskPassword || `vault@desk${desks.length + 1}`,
          showroomId: newDeskShowroomId,
          showroomName: chosenShowroomName
        })
      });
      const data = await res.json();
      if (data.success) {
        fetchDesks();
        setIsAddDeskModalOpen(false);
        setNewDeskName('');
        setNewDeskRole('');
        setNewDeskUsername('');
        setNewDeskPassword('');
      }
    } catch (err) {
      console.error('Failed to add desk:', err);
    }
  };

  // Assign desk caller to appointment
  const handleAssignDesk = async (appointmentId, deskId) => {
    const targetDesk = desks.find(d => d.id === deskId);
    // Instant optimistic update for 0ms delay
    setLocalInquiries(prev => prev.map(i => {
      if (i.id === appointmentId) {
        return {
          ...i,
          assignedDeskId: deskId || null,
          assignedDeskName: targetDesk ? targetDesk.name : null
        };
      }
      return i;
    }));

    try {
      const res = await fetch(`${API_BASE_URL}/api/inquiries/${appointmentId}/assign-desk`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deskId: deskId || null })
      });
      const data = await res.json();
      if (data.success && data.data) {
        setLocalInquiries(prev => prev.map(i => i.id === data.data.id ? data.data : i));
        if (onInquiryUpdated) {
          onInquiryUpdated(data.data);
        }
      }
    } catch (err) {
      console.error('Failed to assign desk caller:', err);
    }
  };

  // Member Login Submission
  const handleMemberLogin = async (e) => {
    e.preventDefault();
    setLoginError('');

    try {
      const res = await fetch(`${API_BASE_URL}/api/desks/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUsername, password: loginPassword })
      });
      const data = await res.json();
      if (data.success && data.desk) {
        setActiveDesk(data.desk.id);
        fetchDesks();
        setIsMemberLoginModalOpen(false);
        setLoginUsername('');
        setLoginPassword('');
      } else {
        setLoginError(data.message || 'Login failed. Check your User ID and password.');
      }
    } catch (err) {
      setLoginError('Unable to connect to server.');
    }
  };

  // Copy Desk Direct Login Link & Credentials
  const handleCopyCredentials = (desk) => {
    const baseUrl = typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname === '/' ? '' : window.location.pathname.replace(/\/$/, '')}`
      : 'http://localhost:3000';
    const text = `AutoVault 1-on-1 Concierge Desk Access:\nDesk: ${desk.id.toUpperCase()} (${desk.name})\nRole: ${desk.role}\nDirect Link: ${baseUrl}?desk=${desk.id}\nUser ID: ${desk.username}\nPassword: ${desk.password}`;
    navigator.clipboard.writeText(text);
    setCopiedDeskId(desk.id);
    setTimeout(() => setCopiedDeskId(null), 2500);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Title & Concierge Portal Status */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-bold text-slate-900 font-cinzel">1-on-1 VIP Video Consultation Studio</h2>
            <span className="whitespace-nowrap flex-shrink-0 px-3 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300 uppercase tracking-wider">
              MULTI-CALL READY
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium">
            Conduct private live video walkthroughs with VIP buyers worldwide • HD Audio & Video (No Chat Clutter)
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => setIsSlotModalOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center space-x-1.5 cursor-pointer shadow-xs transition-all active:scale-95"
          >
            <Clock className="w-3.5 h-3.5 text-amber-100" />
            <span>Define Daily Video Slots</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCredentialsModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold flex items-center space-x-1.5 cursor-pointer"
          >
            <Key className="w-3.5 h-3.5 text-amber-700" />
            <span>Desk Passwords & Links</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddDeskModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center space-x-1.5 cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Desk</span>
          </button>
        </div>
      </div>

      {/* MULTI-DESK CONCIERGE ASSIGNMENT BAR */}
      <div className="bg-slate-900 rounded-3xl p-5 border border-slate-800 text-white shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <Headphones className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-bold tracking-wider text-amber-400 uppercase font-cinzel">
              Active Concierge Desk Capacity ({desks.filter(d => d.enabled !== false).length}/{desks.length} Desks Available)
            </h3>
          </div>
          <p className="text-[11px] text-slate-400">
            <span className="text-emerald-400 font-bold">{desks.filter(d => d.enabled !== false).length} Desks Available</span> for bookings • <span className="text-amber-300 font-bold">{desks.filter(d => d.enabled !== false && d.isLoggedIn !== false).length} Callers Logged In</span>
          </p>
        </div>

        {/* Location-Based Desk Allocation Filter (Dynamic) */}
        <div className="flex flex-wrap items-center gap-1.5 pb-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1 flex items-center space-x-1">
            <MapPin className="w-3 h-3 text-amber-500" />
            <span>Showroom Hub:</span>
          </span>
          {dynamicHubs.map(hub => {
            const hubLabel = hub.label?.toLowerCase() || '';
            const count = hub.id === 'all' 
              ? desks.length 
              : desks.filter(d => d.showroomId === hub.id || (hubLabel && d.showroomName && d.showroomName.toLowerCase().includes(hubLabel))).length;
            const isFilterActive = selectedShowroomFilter === hub.id;
            return (
              <button
                key={hub.id}
                type="button"
                onClick={() => setSelectedShowroomFilter(hub.id)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                  isFilterActive
                    ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                    : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
                }`}
              >
                <span>{hub.label}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[9px] ${isFilterActive ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-900 text-slate-400'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Desk Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {desks.filter(desk => {
            if (selectedShowroomFilter === 'all') return true;
            const activeHub = dynamicHubs.find(h => h.id === selectedShowroomFilter);
            const hubLabel = activeHub?.label?.toLowerCase() || '';
            return desk.showroomId === selectedShowroomFilter || 
                   (hubLabel && desk.showroomName && desk.showroomName.toLowerCase().includes(hubLabel));
          }).map((desk) => {
            const isSelected = activeDesk === desk.id;
            const isEnabled = desk.enabled !== false;
            const isLoggedIn = desk.isLoggedIn !== false;

            return (
              <div
                key={desk.id}
                onClick={() => {
                  if (isEnabled && !inCall) setActiveDesk(desk.id);
                }}
                className={`p-3 rounded-2xl border transition-all cursor-pointer relative flex flex-col justify-between ${
                  !isEnabled
                    ? 'bg-slate-950/40 border-slate-800/60 opacity-60'
                    : isSelected
                    ? 'bg-amber-500/20 border-amber-500 text-white ring-2 ring-amber-500/40 shadow-lg'
                    : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:border-slate-500'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-black uppercase text-amber-400 tracking-wider whitespace-nowrap flex-shrink-0">
                      {desk.id.toUpperCase()}
                    </span>

                    {/* Desk Actions: Edit, Power Toggle & Delete */}
                    <div className="flex items-center space-x-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditDesk(desk);
                        }}
                        className="p-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 border border-slate-700 transition-all cursor-pointer"
                        title="Edit Desk Member Name, Role & Credentials"
                      >
                        <Edit3 className="w-3 h-3 text-amber-400" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleToggleDeskEnabled(desk.id, isEnabled, e)}
                        className={`p-1 rounded-lg transition-all cursor-pointer ${
                          isEnabled 
                            ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-500/50 hover:bg-emerald-900' 
                            : 'bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-700'
                        }`}
                        title={isEnabled ? 'Desk is Available for bookings. Click to Disable.' : 'Desk is Disabled. Click to Enable and add to available capacity.'}
                      >
                        <Power className={`w-3.5 h-3.5 ${isEnabled ? 'text-emerald-400' : 'text-slate-500'}`} />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleDeleteDesk(desk.id, desk.name, e)}
                        className="p-1 rounded-lg bg-slate-800 text-slate-400 hover:text-red-400 hover:bg-red-950/60 border border-slate-700 hover:border-red-500/50 transition-all cursor-pointer"
                        title="Delete Consultation Desk"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-red-400" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs font-bold text-white truncate">{desk.name}</p>
                  <p className="text-[9px] text-slate-400 truncate mt-0.5">{desk.role}</p>
                  
                  {/* Location Hub Badge */}
                  <div className="mt-2 flex items-center space-x-1 text-[9px] text-amber-300/90 font-medium bg-amber-950/40 px-1.5 py-0.5 rounded-md border border-amber-500/20">
                    <MapPin className="w-2.5 h-2.5 flex-shrink-0 text-amber-400" />
                    <span className="truncate">{desk.showroomName ? desk.showroomName.split('-')[1]?.trim() || desk.showroomName : 'All Hubs'}</span>
                  </div>
                </div>

                {/* Desk Person Login Status (Logged In vs Logged Out) */}
                <div className="mt-3 pt-2 border-t border-slate-700/50 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={(e) => handleToggleDeskLogin(desk.id, isLoggedIn, e)}
                    className={`inline-flex items-center space-x-1.5 text-[9px] font-bold px-2 py-0.5 rounded-md cursor-pointer transition-colors ${
                      isLoggedIn 
                        ? 'text-emerald-400 bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-500/40' 
                        : 'text-amber-400 bg-amber-950/60 hover:bg-amber-900/80 border border-amber-500/40'
                    }`}
                    title={isLoggedIn ? 'Desk caller is signed in. Click to switch to Logged Out.' : 'Desk caller is signed out. Click to switch to Logged In.'}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${
                      isLoggedIn ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                    }`}></span>
                    <span>{isLoggedIn ? 'Logged In' : 'Logged Out'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopyCredentials(desk);
                    }}
                    className="p-1 text-slate-400 hover:text-amber-400 transition-colors"
                    title="Copy direct desk link & credentials"
                  >
                    {copiedDeskId === desk.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SCHEDULED 1-ON-1 CLIENT APPOINTMENTS QUEUE (STRICTLY VIDEO CALLS ONLY) */}
      <div className="bg-amber-50/70 rounded-3xl border border-amber-200/90 p-5 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping"></span>
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-950 font-cinzel">
              Client Appointments Ready for Live Walkaround ({allVideoAppointments.filter(a => a.status !== 'Completed' && a.status !== 'Did Not Happen').length})
            </h3>
          </div>

          {/* Queue Filter Tabs */}
          <div className="flex items-center space-x-1.5 overflow-x-auto">
            {[
              { id: 'ready', label: 'Ready', count: allVideoAppointments.filter(a => a.status !== 'Completed' && a.status !== 'Did Not Happen').length },
              { id: 'completed', label: 'Completed', count: allVideoAppointments.filter(a => a.status === 'Completed').length },
              { id: 'did-not-happen', label: 'Call Did Not Happen', count: allVideoAppointments.filter(a => a.status === 'Did Not Happen').length },
              { id: 'all', label: 'All', count: allVideoAppointments.length },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setQueueFilter(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center space-x-1 whitespace-nowrap ${
                  queueFilter === tab.id
                    ? 'bg-amber-700 text-white shadow-2xs'
                    : 'bg-white/80 hover:bg-white text-slate-700 border border-amber-200/80'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`text-[9px] px-1.5 rounded-full font-black ${
                  queueFilter === tab.id ? 'bg-amber-900 text-white' : 'bg-slate-100 text-slate-700'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {videoAppointments.length === 0 ? (
          <div className="text-center py-8 bg-white/70 rounded-2xl border border-dashed border-amber-200 p-6 space-y-1">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <p className="text-xs font-bold text-slate-800">No appointments in this view</p>
            <p className="text-[11px] text-slate-500">Video inspection appointments booked by VIP clients will appear here.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {videoAppointments.map((app) => {
              const assignedDesk = desks.find(d => d.id === app.assignedDeskId);
              const isCompleted = app.status === 'Completed';
              const isDidNotHappen = app.status === 'Did Not Happen';

              return (
                <div
                  key={app.id}
                  className="p-4 rounded-2xl border bg-white border-slate-200 hover:border-amber-300 shadow-2xs transition-all flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2.5">
                    {/* Header Row: 1-1 Video Badge, Status, and Delete */}
                    <div className="flex items-center justify-between">
                      <span className="inline-block text-[10px] font-black text-amber-900 bg-amber-100/90 px-2.5 py-0.5 rounded-md border border-amber-300 uppercase tracking-wider">
                        1-1 Video
                      </span>

                      <div className="flex items-center space-x-1.5">
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md border uppercase ${
                          isCompleted
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : isDidNotHappen
                            ? 'bg-red-50 text-red-800 border-red-200'
                            : 'bg-blue-50 text-blue-800 border-blue-200'
                        }`}>
                          {app.status || 'Ready'}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleDeleteAppointment(app.id)}
                          className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          title="Delete appointment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5 text-[11px] text-slate-600 font-bold bg-slate-100/80 px-2.5 py-1 rounded-md w-fit">
                      <Calendar className="w-3 h-3 text-amber-700 flex-shrink-0" />
                      <span>{app.preferredTime || 'Immediate / Now'}</span>
                    </div>

                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900 truncate">
                        {app.customerName || 'Vikramaditya Singhania'}
                      </h4>
                      <p className="text-xs text-amber-700 font-bold mt-0.5 truncate">
                        Vehicle: {app.carTitle || 'Certified Luxury Vehicle'}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono mt-0.5 truncate">{app.customerPhone}</p>
                    </div>

                    {/* ASSIGN DESK CALLER DROPDOWN */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Assigned Caller:</span>
                      <select
                        value={app.assignedDeskId || ''}
                        onChange={(e) => handleAssignDesk(app.id, e.target.value ? e.target.value : null)}
                        className="text-[11px] font-bold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 focus:outline-none focus:border-amber-500 cursor-pointer"
                      >
                        <option value="">Unassigned</option>
                        {desks.filter(d => d.enabled).map(d => (
                          <option key={d.id} value={d.id}>
                            {d.name} ({d.id.toUpperCase()})
                          </option>
                        ))}
                      </select>
                    </div>

                    {assignedDesk && (
                      <div className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-800 flex items-center justify-between">
                        <span>Mapped to Desk: {assignedDesk.id.toUpperCase()}</span>
                        <span className="text-emerald-700">{assignedDesk.name.split(' ')[0]}</span>
                      </div>
                    )}
                  </div>

                  {/* DESK ACTIONS & STATUS CONTROLS (Requested by user) */}
                  <div className="pt-1 space-y-2">
                    {app.assignedDeskId ? (
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => handleAssignDesk(app.id, null)}
                          className="w-full py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 shadow-2xs"
                        >
                          <X className="w-3.5 h-3.5 text-red-600" />
                          <span>Unassign Desk</span>
                        </button>

                        {assignedDesk && (
                          <a
                            href={`?desk=${assignedDesk.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full py-2 rounded-xl text-[11px] font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all bg-slate-900 hover:bg-slate-800 text-amber-400"
                          >
                            <ExternalLink className="w-3 h-3 text-amber-400" />
                            <span>Open Desk Caller Portal ({assignedDesk.name.split(' ')[0]}) ↗</span>
                          </a>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleAssignDesk(app.id, activeDesk)}
                        className="w-full py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer bg-slate-900 hover:bg-slate-800 text-white shadow-xs"
                      >
                        <UserCheck className="w-3.5 h-3.5 text-amber-400" />
                        <span>Assign Desk ({currentDesk?.id?.toUpperCase() || 'DESK-1'})</span>
                      </button>
                    )}

                    {/* STATUS ACTION BUTTONS: Mark Complete / Call Did Not Happen */}
                    <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5">
                      {!isCompleted && !isDidNotHappen ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleUpdateAppointmentStatus(app.id, 'Did Not Happen')}
                            className="flex-1 py-1.5 px-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center space-x-1"
                            title="Mark as Call Did Not Happen"
                          >
                            <PhoneOff className="w-3 h-3 text-red-600" />
                            <span>Call Did Not Happen</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleUpdateAppointmentStatus(app.id, 'Completed')}
                            className="flex-1 py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center space-x-1 shadow-2xs"
                            title="Mark Video Consultation as Completed"
                          >
                            <CheckCircle2 className="w-3 h-3 text-white" />
                            <span>Mark Complete</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleUpdateAppointmentStatus(app.id, 'Confirmed')}
                          className="w-full py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center space-x-1"
                        >
                          <RotateCcw className="w-3 h-3 text-slate-500" />
                          <span>Re-open Appointment</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL 1: ADD NEW CONCIERGE DESK */}
      {isAddDeskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center space-x-2">
                <Plus className="w-4 h-4 text-amber-600" />
                <h3 className="text-base font-extrabold text-slate-900 font-cinzel">Add New Concierge Desk</h3>
              </div>
              <button
                onClick={() => setIsAddDeskModalOpen(false)}
                className="p-1 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddDeskSubmit} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                  Staff Member Name *
                </label>
                <input
                  type="text"
                  required
                  value={newDeskName}
                  onChange={(e) => setNewDeskName(e.target.value)}
                  placeholder="e.g. Vikramaditya Rathore"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-semibold focus:outline-none focus:bg-white focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                  Executive Role / Specialty *
                </label>
                <input
                  type="text"
                  required
                  value={newDeskRole}
                  onChange={(e) => setNewDeskRole(e.target.value)}
                  placeholder="e.g. Exotic V12 Specialist & Appraiser"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-semibold focus:outline-none focus:bg-white focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                    User ID (Username)
                  </label>
                  <input
                    type="text"
                    value={newDeskUsername}
                    onChange={(e) => setNewDeskUsername(e.target.value)}
                    placeholder="e.g. vikram.rathore"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                    Password
                  </label>
                  <input
                    type="text"
                    value={newDeskPassword}
                    onChange={(e) => setNewDeskPassword(e.target.value)}
                    placeholder={`vault@desk${desks.length + 1}`}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                  Assigned Showroom Hub Location *
                </label>
                <select
                  value={newDeskShowroomId}
                  onChange={(e) => {
                    setNewDeskShowroomId(e.target.value);
                    const opt = SHOWROOM_OPTIONS.find(s => s.id === e.target.value);
                    if (opt) setNewDeskShowroomName(opt.name);
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  {SHOWROOM_OPTIONS.map(opt => (
                    <option key={opt.id} value={opt.id}>{opt.name}</option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsAddDeskModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-amber-500 hover:bg-amber-600 text-white shadow-xs"
                >
                  Create Desk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: VIEW ALL DESK CREDENTIALS & DIRECT LINKS */}
      {isCredentialsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-2xl bg-white rounded-3xl p-6 border border-slate-200 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center space-x-2">
                <Key className="w-4 h-4 text-amber-600" />
                <h3 className="text-base font-extrabold text-slate-900 font-cinzel">Desk Member Credentials & Links</h3>
              </div>
              <button
                onClick={() => setIsCredentialsModalOpen(false)}
                className="p-1 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 font-medium">
              Share individual direct login links and credentials with your sales team so each member can access their desk independently:
            </p>

            <div className="space-y-3">
              {desks.map((d) => (
                <div key={d.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-black uppercase text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                        {d.id.toUpperCase()}
                      </span>
                      <span className="text-xs font-extrabold text-slate-900 ml-2">{d.name}</span>
                      <span className="text-[11px] text-slate-500 ml-1">({d.role})</span>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEditDesk(d)}
                        className="text-xs font-bold text-slate-700 bg-white hover:bg-amber-50 hover:text-amber-900 border border-slate-200 px-2.5 py-1 rounded-lg flex items-center space-x-1 cursor-pointer transition-colors shadow-2xs"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-amber-600" />
                        <span>Edit Desk</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyCredentials(d)}
                        className="text-xs font-bold text-amber-800 bg-white hover:bg-amber-50 border border-slate-200 px-3 py-1 rounded-lg flex items-center space-x-1 cursor-pointer transition-colors shadow-2xs"
                      >
                        {copiedDeskId === d.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-amber-700" />}
                        <span>{copiedDeskId === d.id ? 'Copied' : 'Copy Credentials & Link'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-white p-2.5 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-sans font-bold">User ID:</span>
                      <span className="text-slate-800 font-bold">{d.username}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-sans font-bold">Password:</span>
                      <span className="text-amber-800 font-bold">{d.password}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2.5: EDIT CONCIERGE DESK */}
      {isEditDeskModalOpen && editingDesk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Edit3 className="w-5 h-5 text-amber-600" />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 font-cinzel">
                    Edit Desk ({editingDesk.id.toUpperCase()})
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">Update staff details and access credentials</p>
                </div>
              </div>
              <button
                onClick={() => setIsEditDeskModalOpen(false)}
                className="p-1 rounded-full hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditDesk} className="space-y-3.5">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Staff Member Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={editDeskName}
                  onChange={(e) => setEditDeskName(e.target.value)}
                  placeholder="e.g. Alexander Drake"
                  className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Role / Specialization *
                </label>
                <input
                  type="text"
                  required
                  value={editDeskRole}
                  onChange={(e) => setEditDeskRole(e.target.value)}
                  placeholder="e.g. Managing Director & Lead Appraiser"
                  className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    User ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={editDeskUsername}
                    onChange={(e) => setEditDeskUsername(e.target.value)}
                    placeholder="alexander.drake"
                    className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Password *
                  </label>
                  <input
                    type="text"
                    required
                    value={editDeskPassword}
                    onChange={(e) => setEditDeskPassword(e.target.value)}
                    placeholder="vault@desk1"
                    className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Assigned Showroom Hub Location *
                </label>
                <select
                  value={editDeskShowroomId}
                  onChange={(e) => {
                    setEditDeskShowroomId(e.target.value);
                    const opt = SHOWROOM_OPTIONS.find(s => s.id === e.target.value);
                    if (opt) setEditDeskShowroomName(opt.name);
                  }}
                  className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  {SHOWROOM_OPTIONS.map(opt => (
                    <option key={opt.id} value={opt.id}>{opt.name}</option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                <button
                  type="button"
                  onClick={(e) => {
                    handleDeleteDesk(editingDesk.id, editingDesk.name, e);
                    setIsEditDeskModalOpen(false);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 hover:text-red-700 border border-red-200 transition-all flex items-center space-x-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Desk</span>
                </button>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setIsEditDeskModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold uppercase tracking-wider shadow-sm cursor-pointer"
                  >
                    Save Desk Changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: DESK MEMBER LOGIN */}
      {isMemberLoginModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center space-x-2">
                <LogIn className="w-4 h-4 text-amber-600" />
                <h3 className="text-base font-extrabold text-slate-900 font-cinzel">Desk Member Sign In</h3>
              </div>
              <button
                onClick={() => setIsMemberLoginModalOpen(false)}
                className="p-1 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleMemberLogin} className="space-y-3">
              {loginError && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  {loginError}
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                  User ID / Desk ID *
                </label>
                <input
                  type="text"
                  required
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="e.g. alexander.drake or desk-1"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:bg-white focus:border-amber-500 font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                  Password *
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:bg-white focus:border-amber-500 font-mono"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold uppercase tracking-wider shadow-md cursor-pointer transition-colors"
              >
                Sign In to Desk
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DEFINE DAILY 1-ON-1 VIDEO SLOTS MODAL */}
      {isSlotModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-6 my-8 border border-slate-200">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-700">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 font-cinzel tracking-wide">
                    Define Daily 1-on-1 VIP Video Slots
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Configure Start Time, End Time & Duration to auto-split video walkthrough slots
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSlotModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 1. DAY SELECTOR */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  1. Select Day to Configure:
                </span>
                <label className="flex items-center space-x-1.5 cursor-pointer text-xs font-bold text-amber-700">
                  <input
                    type="checkbox"
                    checked={applyToAllDays}
                    onChange={(e) => setApplyToAllDays(e.target.checked)}
                    className="rounded text-amber-600 focus:ring-amber-500"
                  />
                  <span>Apply changes to all 7 days</span>
                </label>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`py-2 px-1 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                      selectedDay === day
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. AUTO-SPLIT TIME BUILDER: START TIME, END TIME & DURATION */}
            <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/90 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-900 flex items-center space-x-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-amber-700" />
                  <span>2. Set Working Hours & Duration (Auto-Split)</span>
                </span>
                <span className="text-[10px] text-amber-800 font-bold bg-white border border-amber-300 px-2 py-0.5 rounded-md">
                  Splits into {generatedSlots.length} Slots
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Start Time */}
                <div>
                  <label className="text-[11px] font-bold text-slate-700 uppercase block mb-1">
                    Start Time
                  </label>
                  <select
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 cursor-pointer shadow-2xs"
                  >
                    {[
                      '08:00 AM', '08:30 AM', '09:00 AM', '09:30 AM', 
                      '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM'
                    ].map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                {/* End Time */}
                <div>
                  <label className="text-[11px] font-bold text-slate-700 uppercase block mb-1">
                    End Time
                  </label>
                  <select
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 cursor-pointer shadow-2xs"
                  >
                    {[
                      '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM', 
                      '06:00 PM', '06:30 PM', '07:00 PM', '07:30 PM', 
                      '08:00 PM', '08:30 PM', '09:00 PM', '10:00 PM'
                    ].map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                {/* Slot Duration */}
                <div>
                  <label className="text-[11px] font-bold text-slate-700 uppercase block mb-1">
                    Slot Duration
                  </label>
                  <select
                    value={slotDuration}
                    onChange={(e) => setSlotDuration(Number(e.target.value))}
                    className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 cursor-pointer shadow-2xs"
                  >
                    <option value={15}>15 Minutes</option>
                    <option value={20}>20 Minutes</option>
                    <option value={30}>30 Minutes</option>
                    <option value={45}>45 Minutes (Standard Walkthrough)</option>
                    <option value={60}>60 Minutes (1 Hour Deep Inspection)</option>
                  </select>
                </div>
              </div>

              {/* Staff Lunch Break Window */}
              <div className="p-3 bg-white rounded-xl border border-amber-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="flex items-center space-x-2 cursor-pointer text-xs font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={lunchBreakEnabled}
                      onChange={(e) => setLunchBreakEnabled(e.target.checked)}
                      className="rounded text-amber-600 focus:ring-amber-500"
                    />
                    <span>🍽️ Exclude Concierge Lunch Break (Omit slots during this window)</span>
                  </label>
                  {lunchBreakEnabled && (
                    <span className="text-[10px] bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded">
                      {lunchStartTime} - {lunchEndTime} Paused
                    </span>
                  )}
                </div>

                {lunchBreakEnabled && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                        Lunch Break Start
                      </label>
                      <select
                        value={lunchStartTime}
                        onChange={(e) => setLunchStartTime(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500 cursor-pointer"
                      >
                        {['12:00 PM', '12:30 PM', '01:00 PM', '01:30 PM', '02:00 PM'].map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                        Lunch Break End
                      </label>
                      <select
                        value={lunchEndTime}
                        onChange={(e) => setLunchEndTime(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500 cursor-pointer"
                      >
                        {['01:00 PM', '01:30 PM', '02:00 PM', '02:30 PM', '03:00 PM'].map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-1">
                <p className="text-[11px] text-amber-800 font-medium">
                  {startTime} to {endTime} • <strong>{slotDuration} mins</strong> each {lunchBreakEnabled ? `• Excludes Lunch (${lunchStartTime} - ${lunchEndTime})` : ''}
                </p>
                <button
                  type="button"
                  onClick={handleApplySplitToDay}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1 cursor-pointer shadow-xs transition-transform active:scale-95"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Apply Split to {selectedDay}</span>
                </button>
              </div>
            </div>

            {/* 3. INTERACTIVE SLOTS SHOWN AS CHECKBOXES */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 block">
                    3. Select Slots for {selectedDay} ({(slotSchedule.dayWiseSlots?.[selectedDay] || slotSchedule.defaultSlots || []).length} of {allDisplaySlots.length} active)
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Check the boxes for times you want available; uncheck for breaks or off-hours
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={handleSelectAllGenerated}
                    className="text-[11px] font-bold text-slate-700 hover:text-amber-700 bg-white border border-slate-200 px-2.5 py-1 rounded-lg cursor-pointer"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={handleDeselectAll}
                    className="text-[11px] font-bold text-slate-700 hover:text-red-700 bg-white border border-slate-200 px-2.5 py-1 rounded-lg cursor-pointer"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                {allDisplaySlots.map((slot) => {
                  const currentActive = slotSchedule.dayWiseSlots?.[selectedDay] || slotSchedule.defaultSlots || [];
                  const isChecked = currentActive.includes(slot.time);
                  return (
                    <label
                      key={slot.time}
                      onClick={() => handleToggleVideoSlot(slot.time)}
                      className={`flex items-center space-x-2.5 p-2 rounded-xl border text-xs font-bold cursor-pointer transition-all select-none ${
                        isChecked
                          ? 'bg-amber-50/70 border-amber-300 text-amber-950 shadow-2xs'
                          : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}}
                        className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 border-slate-300 cursor-pointer pointer-events-none"
                      />
                      <div className="flex-1 min-w-0">
                        <span className={`block truncate ${isChecked ? 'font-black' : 'line-through text-slate-400'}`}>
                          {slot.time}
                        </span>
                        <span className="text-[9px] text-slate-400 font-normal block truncate">
                          {slot.label}
                        </span>
                      </div>
                      {isChecked && (
                        <span className="text-[9px] px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded font-bold">
                          Active
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>

              {/* Add Custom Slot */}
              <form onSubmit={handleAddCustomSlot} className="flex items-center space-x-2 pt-2 border-t border-slate-200">
                <input
                  type="text"
                  value={newSlotTime}
                  onChange={(e) => setNewSlotTime(e.target.value)}
                  placeholder="Add custom slot, e.g. 07:15 PM"
                  className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer flex items-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Slot</span>
                </button>
              </form>
            </div>

            {/* 4. Apply to All 7 Days Option */}
            <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-900">
                  Apply Schedule to All 7 Days
                </p>
                <p className="text-[11px] text-slate-500 font-medium">
                  Replicate this day's active slots to Monday through Sunday automatically
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyToAllDays}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setApplyToAllDays(checked);
                    if (checked) {
                      const current = slotSchedule.dayWiseSlots?.[selectedDay] || slotSchedule.defaultSlots || [];
                      const allDaysObj = {};
                      ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].forEach(d => {
                        allDaysObj[d] = [...current];
                      });
                      const updatedSchedule = {
                        ...slotSchedule,
                        dayWiseSlots: allDaysObj
                      };
                      setSlotSchedule(updatedSchedule);
                      persistVideoSlotsSchedule(updatedSchedule);
                    }
                  }}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
              </label>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsSlotModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveVideoSlots}
                className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center space-x-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Save Video Schedule</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
