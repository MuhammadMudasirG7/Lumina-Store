"use client";

import { useState, useEffect, useRef } from "react";
import {
  Send,
  AlertTriangle,
  Phone,
  Video,
  PhoneOff,
  Mic,
  MicOff,
  Play,
  Pause,
  Users,
  ShieldAlert,
  MessageSquare,
  Check,
  CheckCheck,
  Trash2,
} from "lucide-react";
import AdminSidebar from "@/components/AdminSidebar";
import { useStore } from "@/context/StoreContext";

const QUICK_WARNINGS = [
  "⚠️ Warning: Please do NOT delete products without Owner approval.",
  "⚠️ Please verify stock count before updating catalog items.",
  "✅ Good job on fast order fulfillment today!",
  "📞 Please join the team group call immediately.",
];

const ICE_SERVERS = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

const WAVEFORM_BARS = [
  28, 45, 72, 38, 60, 88, 42, 30, 68, 95, 55, 78, 40, 62, 85, 48, 35, 70, 92,
  58, 44, 80, 65, 36, 52, 74, 46, 86, 54, 34, 66, 48, 30,
];

function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = String(s % 60).padStart(2, "0");
  return `${m}:${rem}`;
}

function formatChatTimeAmPm(dateInput) {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function TeamAvatarStack({ members = [], size = "h-5 w-5", isActive = false }) {
  const visible = members.slice(0, 4);

  if (visible.length === 0) {
    return (
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
          isActive ? "bg-white/20 text-white" : "bg-blue-100 text-blue-600"
        }`}
      >
        <Users className="h-5 w-5" />
      </div>
    );
  }

  const ringColor = isActive ? "ring-blue-600" : "ring-white";

  return (
    <div
      className={`flex h-11 w-11 shrink-0 flex-wrap items-center justify-center rounded-xl p-1 ${
        isActive ? "bg-white/15" : "bg-blue-50"
      }`}
    >
      {visible.map((m, idx) => {
        const key = m.email || `${m.name}-${idx}`;
        return m.avatar ? (
          <img
            key={key}
            src={m.avatar}
            alt={m.name || "Team Member"}
            title={m.name || "Team Member"}
            className={`${size} rounded-full object-cover ring-1 ${ringColor} ${
              idx % 2 === 1 ? "-ml-1.5" : ""
            } ${idx >= 2 ? "-mt-1" : ""}`}
          />
        ) : (
          <div
            key={key}
            title={m.name || "Team Member"}
            className={`flex ${size} items-center justify-center rounded-full bg-slate-800 text-[8px] font-extrabold text-white ring-1 ${ringColor} ${
              idx % 2 === 1 ? "-ml-1.5" : ""
            } ${idx >= 2 ? "-mt-1" : ""}`}
          >
            {(m.name || "M").charAt(0).toUpperCase()}
          </div>
        );
      })}
    </div>
  );
}

function WhatsAppVoiceBubble({
  msg,
  isMine,
  avatarSrc,
  fallbackInitial,
  tickStatus,
}) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentSec, setCurrentSec] = useState(0);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.play().catch(() => {});
      setPlaying(true);
    }
  };

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio || !audio.duration || Number.isNaN(audio.duration)) return;
    setCurrentSec(audio.currentTime);
    setProgress((audio.currentTime / audio.duration) * 100);
  };

  const handleEnded = () => {
    setPlaying(false);
    setProgress(0);
    setCurrentSec(0);
  };

  const handleScrub = (e) => {
    const audio = audioRef.current;
    if (!audio || !audio.duration || Number.isNaN(audio.duration)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickRatio = Math.max(
      0,
      Math.min(1, (e.clientX - rect.left) / rect.width)
    );
    audio.currentTime = clickRatio * audio.duration;
    setProgress(clickRatio * 100);
    setCurrentSec(audio.currentTime);
  };

  const timeLabel = formatChatTimeAmPm(msg.createdAt);

  const AvatarWithMic = (
    <div className="relative shrink-0">
      {avatarSrc ? (
        <img
          src={avatarSrc}
          alt={msg.senderName}
          className="h-11 w-11 rounded-full object-cover"
        />
      ) : (
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-800 text-sm font-extrabold text-white">
          {fallbackInitial}
        </div>
      )}
      <span
        className={`absolute -bottom-0.5 ${
          isMine
            ? "-right-0.5 bg-[#d9fdd3] text-slate-700"
            : "-left-0.5 bg-white text-[#38bdf8]"
        } flex h-4 w-4 items-center justify-center rounded-full shadow-2xs`}
      >
        <Mic className="h-3 w-3" />
      </span>
    </div>
  );

  return (
    <div
      className={`relative w-[316px] max-w-full rounded-xl px-3 py-2 shadow-2xs ${
        isMine
          ? "rounded-tr-none bg-[#d9fdd3] text-slate-900"
          : "rounded-tl-none border border-slate-200/80 bg-white text-slate-900"
      }`}
    >
      <audio
        ref={audioRef}
        src={msg.audioUrl}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        preload="metadata"
      />

      {/* Row 1: Avatar + Play + Vibration Line (inline) */}
      <div className="flex items-center gap-3">
        {isMine && AvatarWithMic}

        <button
          type="button"
          onClick={togglePlay}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-800 transition hover:bg-black/5"
          aria-label={playing ? "Pause voice note" : "Play voice note"}
        >
          {playing ? (
            <Pause className="h-5 w-5 fill-slate-800" />
          ) : (
            <Play className="h-5 w-5 translate-x-[1px] fill-slate-800" />
          )}
        </button>

        <div
          onClick={handleScrub}
          className="relative flex h-[28px] min-w-0 flex-1 cursor-pointer items-center gap-[2px]"
        >
          <span
            className="pointer-events-none absolute top-1/2 z-10 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#38bdf8] shadow-xs transition-all duration-75"
            style={{ left: `${progress}%` }}
          />
          {WAVEFORM_BARS.map((heightPct, idx) => {
            const barPct = (idx / WAVEFORM_BARS.length) * 100;
            const isPlayed = barPct <= progress;
            return (
              <span
                key={idx}
                className={`w-[2.5px] shrink-0 rounded-full transition-colors ${
                  isPlayed
                    ? "bg-[#38bdf8]"
                    : isMine
                    ? "bg-[#9ec29a]"
                    : "bg-slate-300"
                }`}
                style={{
                  height: `${Math.max(4, Math.round((heightPct / 100) * 24))}px`,
                }}
              />
            );
          })}
        </div>

        {!isMine && AvatarWithMic}
      </div>

      {/* Row 2: Duration + AM/PM Time & Ticks */}
      <div
        className={`mt-1 flex items-center justify-between text-[11px] leading-none text-slate-500 ${
          isMine ? "pl-[56px]" : "pr-[56px]"
        }`}
      >
        <span className="tabular-nums">
          {playing
            ? formatDuration(currentSec)
            : formatDuration(msg.audioDuration)}
        </span>
        <span className="inline-flex items-center gap-1 tabular-nums">
          <span>{timeLabel}</span>
          {isMine && (
            <span
              title={
                tickStatus === "read"
                  ? "Read"
                  : tickStatus === "delivered"
                  ? "Delivered"
                  : "Sent"
              }
              className="inline-flex items-center"
            >
              {tickStatus === "read" ? (
                <CheckCheck className="h-3.5 w-3.5 text-[#53bdeb]" />
              ) : tickStatus === "delivered" ? (
                <CheckCheck className="h-3.5 w-3.5 text-slate-500" />
              ) : (
                <Check className="h-3.5 w-3.5 text-slate-500" />
              )}
            </span>
          )}
        </span>
      </div>
    </div>
  );
}

function RemoteParticipantTile({ participant, stream, isVideoCall }) {
  const videoRef = useRef(null);
  const audioRef = useRef(null);

  useEffect(() => {
    if (!stream) return;
    if (videoRef.current) videoRef.current.srcObject = stream;
    if (audioRef.current) audioRef.current.srcObject = stream;
  }, [stream]);

  return (
    <div className="relative flex aspect-video flex-col items-center justify-center overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-white shadow-md">
      <audio ref={audioRef} autoPlay playsInline />
      {isVideoCall && stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex flex-col items-center gap-2">
          {participant.avatar ? (
            <img
              src={participant.avatar}
              alt={participant.name}
              className="h-14 w-14 rounded-full border-2 border-blue-500 object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-lg font-extrabold">
              {(participant.name || "M").charAt(0).toUpperCase()}
            </div>
          )}
          <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400">
            ● Live Audio
          </span>
        </div>
      )}

      <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between rounded-lg bg-slate-950/75 px-2.5 py-1 text-[11px] backdrop-blur-xs">
        <span className="truncate font-bold">{participant.name}</span>
        <span className="shrink-0 text-[10px] text-slate-300">
          {participant.role}
        </span>
      </div>
    </div>
  );
}

export default function AdminTeamChatPage() {
  const { showToast } = useStore();
  const [me, setMe] = useState(null);
  const [members, setMembers] = useState([]);
  const [unreadAllCount, setUnreadAllCount] = useState(0);
  const [lastAllPreview, setLastAllPreview] = useState("");
  const [selectedPeer, setSelectedPeer] = useState("all");
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sendAsWarning, setSendAsWarning] = useState(false);
  const [sending, setSending] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Voice Note Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const recordSecondsRef = useRef(0);

  // 1-on-1 Direct Call State
  const [activeCall, setActiveCall] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localVideoRef = useRef(null);
  const appliedCandidatesRef = useRef(new Set());

  // Multi-Participant Group Call State
  const [liveGroupBanner, setLiveGroupBanner] = useState(null);
  const [groupRoom, setGroupRoom] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({});
  const groupStreamRef = useRef(null);
  const groupLocalVideoRef = useRef(null);
  const groupPeersRef = useRef({});
  const processedSignalsRef = useRef(new Set());

  const chatEndRef = useRef(null);

  const selectedMemberObj =
    selectedPeer === "all"
      ? null
      : members.find((m) => m.email === selectedPeer);

  const allTeamAvatars = me
    ? [me, ...members.filter((m) => m.email !== me.email)]
    : members;

  // Presence heartbeat
  useEffect(() => {
    const sendPresence = () => {
      if (document.visibilityState === "hidden") return;
      fetch("/api/admin/chat", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "presence" }),
      }).catch(() => {});
    };

    sendPresence();
    const timer = setInterval(sendPresence, 12000);
    window.addEventListener("focus", sendPresence);
    document.addEventListener("visibilitychange", sendPresence);

    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", sendPresence);
      document.removeEventListener("visibilitychange", sendPresence);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadChat = async () => {
      try {
        const res = await fetch(
          `/api/admin/chat?peer=${encodeURIComponent(selectedPeer)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (active && data.success) {
          setMe(data.me);
          setMembers(data.members || []);
          setUnreadAllCount(
            data.unreadAllCount ??
              data.allUnreadCount ??
              data.broadcastUnreadCount ??
              0
          );
          setLastAllPreview(data.lastAllPreview || "");
          setMessages(data.messages || []);
        }
      } catch {}
    };
    loadChat();
    const timer = setInterval(loadChat, 2500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [selectedPeer]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleDeleteMessage = async (msgId) => {
    if (!msgId || deletingId) return;
    setDeletingId(msgId);
    const snapshot = messages;
    setMessages((prev) => prev.filter((m) => (m._id || m.id) !== msgId));
    try {
      let res = await fetch(
        `/api/admin/chat?id=${encodeURIComponent(msgId)}`,
        { method: "DELETE" }
      );
      let data = await res.json().catch(() => ({}));

      if (!res.ok && !data.success) {
        res = await fetch("/api/admin/chat", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: msgId, messageId: msgId }),
        });
        data = await res.json().catch(() => ({}));
      }

      if (res.ok && data.success) {
        showToast?.("Message deleted for everyone.", "success");
      } else {
        setMessages(snapshot);
        showToast?.(data.error || "Could not delete message.", "error");
      }
    } catch {
      setMessages(snapshot);
      showToast?.("Failed to delete message.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recordSecondsRef.current = 0;
      setRecordSeconds(0);
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        clearInterval(recordTimerRef.current);
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        if (blob.size < 150) return;
        const finalDuration = Math.max(1, recordSecondsRef.current);
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64Audio = reader.result;
          setSending(true);
          try {
            const res = await fetch("/api/admin/chat", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                text: "",
                audioUrl: base64Audio,
                audioDuration: finalDuration,
                recipientEmail: selectedPeer,
                isWarning: false,
              }),
            });
            const data = await res.json();
            if (data.success && data.message) {
              setMessages((prev) => [...prev, data.message]);
            }
          } catch {}
          setSending(false);
          setRecordSeconds(0);
          recordSecondsRef.current = 0;
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      recordTimerRef.current = setInterval(() => {
        recordSecondsRef.current += 1;
        setRecordSeconds(recordSecondsRef.current);
      }, 1000);
    } catch {
      showToast?.("Microphone permission denied or unavailable.", "error");
    }
  };

  const stopAndSendVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const cancelVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      audioChunksRef.current = [];
      mediaRecorderRef.current.onstop = () => {
        mediaRecorderRef.current?.stream?.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current.stop();
      clearInterval(recordTimerRef.current);
      setIsRecording(false);
      setRecordSeconds(0);
      recordSecondsRef.current = 0;
    }
  };

  const createGroupPeerConnection = (roomId, peerEmail) => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    groupPeersRef.current[peerEmail] = pc;
    if (groupStreamRef.current) {
      groupStreamRef.current
        .getTracks()
        .forEach((track) => pc.addTrack(track, groupStreamRef.current));
    }
    pc.ontrack = (event) => {
      const [stream] = event.streams;
      if (stream) {
        setRemoteStreams((prev) => ({ ...prev, [peerEmail]: stream }));
      }
    };
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        fetch("/api/admin/group-call", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            roomId,
            action: "signal",
            toEmail: peerEmail,
            type: "candidate",
            payload: event.candidate.toJSON(),
          }),
        }).catch(() => {});
      }
    };
    return pc;
  };

  const cleanupGroupCall = () => {
    Object.values(groupPeersRef.current).forEach((pc) => pc.close());
    groupPeersRef.current = {};
    if (groupStreamRef.current) {
      groupStreamRef.current.getTracks().forEach((t) => t.stop());
      groupStreamRef.current = null;
    }
    processedSignalsRef.current.clear();
    setRemoteStreams({});
    setGroupRoom(null);
    setLiveGroupBanner(null);
    setIsMuted(false);
  };

  // Group Call Signaling Polling
  useEffect(() => {
    let active = true;
    const checkActiveGroupRoom = async () => {
      try {
        const url = groupRoom?.roomId
          ? `/api/admin/group-call?roomId=${encodeURIComponent(groupRoom.roomId)}`
          : "/api/admin/group-call";
        const res = await fetch(url, { cache: "no-store" });
        const data = await res.json();
        if (!active || !data.success) return;
        if (!groupRoom) {
          setLiveGroupBanner(
            data.room && data.room.status === "active" ? data.room : null
          );
          return;
        }
        if (!data.room || data.room.status === "ended") {
          cleanupGroupCall();
          showToast?.("Group call ended.", "error");
          return;
        }
        setGroupRoom(data.room);
        fetch("/api/admin/group-call", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            roomId: data.room.roomId,
            action: "heartbeat",
          }),
        }).catch(() => {});
        if (me?.email && groupStreamRef.current) {
          const others = (data.room.participants || []).filter(
            (p) => p.email !== me.email
          );
          const liveEmails = new Set(others.map((p) => p.email));
          Object.keys(groupPeersRef.current).forEach((peerEmail) => {
            if (!liveEmails.has(peerEmail)) {
              groupPeersRef.current[peerEmail]?.close();
              delete groupPeersRef.current[peerEmail];
              setRemoteStreams((prev) => {
                const copy = { ...prev };
                delete copy[peerEmail];
                return copy;
              });
            }
          });
          for (const other of others) {
            if (
              !groupPeersRef.current[other.email] &&
              me.email < other.email
            ) {
              const pc = createGroupPeerConnection(
                data.room.roomId,
                other.email
              );
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              await fetch("/api/admin/group-call", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  roomId: data.room.roomId,
                  action: "signal",
                  toEmail: other.email,
                  type: "offer",
                  payload: { type: offer.type, sdp: offer.sdp },
                }),
              });
            }
          }
          for (const sig of data.signals || []) {
            if (processedSignalsRef.current.has(sig._id)) continue;
            processedSignalsRef.current.add(sig._id);
            let pc = groupPeersRef.current[sig.fromEmail];
            if (!pc) {
              pc = createGroupPeerConnection(data.room.roomId, sig.fromEmail);
            }
            if (sig.type === "offer") {
              await pc.setRemoteDescription(
                new RTCSessionDescription(sig.payload)
              );
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              await fetch("/api/admin/group-call", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  roomId: data.room.roomId,
                  action: "signal",
                  toEmail: sig.fromEmail,
                  type: "answer",
                  payload: { type: answer.type, sdp: answer.sdp },
                }),
              });
            } else if (sig.type === "answer" && !pc.currentRemoteDescription) {
              await pc.setRemoteDescription(
                new RTCSessionDescription(sig.payload)
              );
            } else if (sig.type === "candidate" && sig.payload) {
              await pc
                .addIceCandidate(new RTCIceCandidate(sig.payload))
                .catch(() => {});
            }
          }
        }
      } catch {}
    };
    const interval = setInterval(checkActiveGroupRoom, 2000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [groupRoom?.roomId, me?.email]);

  const handleStartOrJoinGroupCall = async (callType = "video") => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === "video",
      });
      groupStreamRef.current = stream;
      const res = await fetch("/api/admin/group-call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callType }),
      });
      const data = await res.json();
      if (data.success && data.room) {
        setGroupRoom(data.room);
        setLiveGroupBanner(null);
        fetch("/api/admin/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: `📞 ${me?.name || "Admin"} started a Team ${
              callType === "video" ? "Video" : "Voice"
            } Conference — click Join Group Call above!`,
            recipientEmail: "all",
            isWarning: false,
          }),
        }).catch(() => {});
        setTimeout(() => {
          if (groupLocalVideoRef.current && callType === "video") {
            groupLocalVideoRef.current.srcObject = stream;
          }
        }, 120);
      }
    } catch {
      showToast?.(
        "Microphone/Camera permission blocked or unavailable.",
        "error"
      );
      cleanupGroupCall();
    }
  };

  const handleLeaveGroupCall = async (endForEveryone = false) => {
    const rId = groupRoom?.roomId;
    cleanupGroupCall();
    if (rId) {
      await fetch("/api/admin/group-call", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: rId,
          action: endForEveryone ? "end_all" : "leave",
        }),
      }).catch(() => {});
    }
  };

  const cleanupCall = () => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    appliedCandidatesRef.current.clear();
    setActiveCall(null);
    setIsMuted(false);
  };

  // 1-on-1 Direct Call Polling
  useEffect(() => {
    if (!activeCall?.callId) return;
    let active = true;
    const pollCall = async () => {
      try {
        const res = await fetch(
          `/api/admin/call?callId=${encodeURIComponent(activeCall.callId)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!active || !data.success || !data.call) return;
        const callDoc = data.call;
        if (callDoc.status === "ended" || callDoc.status === "declined") {
          cleanupCall();
          showToast?.(
            callDoc.status === "declined" ? "Call declined." : "Call ended.",
            "error"
          );
          return;
        }
        const pc = pcRef.current;
        if (!pc) return;
        if (
          activeCall.role === "caller" &&
          callDoc.answer &&
          !pc.currentRemoteDescription
        ) {
          await pc.setRemoteDescription(
            new RTCSessionDescription(callDoc.answer)
          );
          setActiveCall((prev) =>
            prev ? { ...prev, status: "connected" } : null
          );
        }
        const remoteList =
          activeCall.role === "caller"
            ? callDoc.calleeCandidates || []
            : callDoc.callerCandidates || [];
        for (let i = 0; i < remoteList.length; i++) {
          const key = `${activeCall.callId}-${i}`;
          if (!appliedCandidatesRef.current.has(key) && remoteList[i]) {
            appliedCandidatesRef.current.add(key);
            await pc
              .addIceCandidate(new RTCIceCandidate(remoteList[i]))
              .catch(() => {});
          }
        }
      } catch {}
    };
    const timer = setInterval(pollCall, 1500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [activeCall?.callId, activeCall?.role]);

  const startCall = async (callType = "audio") => {
    if (!selectedMemberObj) {
      handleStartOrJoinGroupCall(callType);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === "video",
      });
      localStreamRef.current = stream;
      const callId = `call-${Date.now()}`;
      const pc = new RTCPeerConnection(ICE_SERVERS);
      pcRef.current = pc;
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      pc.ontrack = (event) => {
        const [remoteStream] = event.streams;
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = remoteStream;
        }
        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = remoteStream;
        }
      };
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          fetch("/api/admin/call", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              callId,
              role: "caller",
              candidate: event.candidate.toJSON(),
            }),
          }).catch(() => {});
        }
      };
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const res = await fetch("/api/admin/call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          callId,
          calleeEmail: selectedMemberObj.email,
          calleeName: selectedMemberObj.name,
          callType,
          offer: { type: offer.type, sdp: offer.sdp },
        }),
      });
      const data = await res.json();
      if (data.success) {
        setActiveCall({
          callId,
          role: "caller",
          peerName: selectedMemberObj.name,
          callType,
          status: "ringing",
        });
        setTimeout(() => {
          if (localVideoRef.current && callType === "video") {
            localVideoRef.current.srcObject = stream;
          }
        }, 100);
      }
    } catch {
      showToast?.(
        "Microphone/Camera permission blocked or unavailable.",
        "error"
      );
      cleanupCall();
    }
  };

  const endActiveCall = async () => {
    const currentId = activeCall?.callId;
    cleanupCall();
    if (currentId) {
      await fetch("/api/admin/call", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callId: currentId, status: "ended" }),
      }).catch(() => {});
    }
  };

  const toggleMute = () => {
    const activeStream = groupStreamRef.current || localStreamRef.current;
    if (!activeStream) return;
    activeStream.getAudioTracks().forEach((t) => {
      t.enabled = !t.enabled;
    });
    setIsMuted((m) => !m);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/admin/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: text.trim(),
          recipientEmail: selectedPeer,
          isWarning: sendAsWarning,
        }),
      });
      const data = await res.json();
      if (data.success && data.message) {
        setMessages((prev) => [...prev, data.message]);
        setText("");
        setSendAsWarning(false);
      }
    } catch {}
    setSending(false);
  };

  const getWhatsAppTickStatus = (msg) => {
    const readList = (msg.readBy || []).filter((e) => e !== me?.email);
    const deliveredList = (msg.deliveredTo || []).filter(
      (e) => e !== me?.email
    );
    if (msg.recipientEmail === "all") {
      if (readList.length > 0) return "read";
      if (deliveredList.length > 0) return "delivered";
      return "sent";
    }
    if (readList.includes(msg.recipientEmail)) return "read";
    if (
      deliveredList.includes(msg.recipientEmail) ||
      selectedMemberObj?.isOnline
    ) {
      return "delivered";
    }
    return "sent";
  };

  const otherMembers = members.filter((m) => m.email !== me?.email);
  const remoteGroupParticipants = (groupRoom?.participants || []).filter(
    (p) => p.email !== me?.email
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#f4f6fa] text-slate-900">
      <AdminSidebar />

      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-6">
        <div className="mx-auto flex h-full w-full max-w-7xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
          {/* Left Contacts / Channels Panel */}
          <div className="flex w-72 shrink-0 flex-col border-r border-slate-200 bg-slate-50/70">
            <div className="border-b border-slate-200 p-4">
              <h1 className="flex items-center gap-2 text-base font-extrabold text-slate-950">
                <MessageSquare className="h-4 w-4 text-blue-600" />
                <span>Team Chat &amp; Calls</span>
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Direct Owner &amp; Staff communication
              </p>
            </div>

            <div className="flex-1 space-y-1 overflow-y-auto p-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedPeer("all");
                  setUnreadAllCount(0);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-2xl p-3 text-left transition ${
                  selectedPeer === "all"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-800 hover:bg-white"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <TeamAvatarStack
                    members={allTeamAvatars}
                    size="h-5 w-5"
                    isActive={selectedPeer === "all"}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-extrabold">
                      All Team Announcements
                    </p>
                    <p
                      className={`truncate text-[10px] ${
                        selectedPeer === "all"
                          ? "text-blue-100"
                          : "text-slate-500"
                      }`}
                    >
                      {lastAllPreview ||
                        `${members.length} active members • Group Call`}
                    </p>
                  </div>
                </div>
                {unreadAllCount > 0 && selectedPeer !== "all" && (
                  <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-600 px-1.5 text-[10px] font-extrabold text-white">
                    {unreadAllCount}
                  </span>
                )}
              </button>

              <p className="px-2 pt-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Direct Messages &amp; Calls
              </p>

              {otherMembers.map((member) => {
                const isSelected = selectedPeer === member.email;
                return (
                  <button
                    key={member.email}
                    type="button"
                    onClick={() => setSelectedPeer(member.email)}
                    className={`flex w-full items-center justify-between gap-2 rounded-2xl p-3 text-left transition ${
                      isSelected
                        ? "border border-blue-200 bg-blue-50 text-blue-950 shadow-xs"
                        : "border border-transparent text-slate-800 hover:bg-white"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative shrink-0">
                        {member.avatar ? (
                          <img
                            src={member.avatar}
                            alt={member.name}
                            className="h-10 w-10 rounded-full object-cover"
                          />
                        ) : (
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-extrabold ${
                              isSelected
                                ? "bg-blue-600 text-white"
                                : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {member.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span
                          className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ${
                            isSelected ? "ring-blue-50" : "ring-white"
                          } ${
                            member.isOnline ? "bg-emerald-500" : "bg-slate-400"
                          }`}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-xs font-bold">
                            {member.name}
                          </p>
                          {member.isOwner && (
                            <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-600">
                              OWNER
                            </span>
                          )}
                        </div>
                        <p
                          className={`truncate text-[10px] ${
                            isSelected ? "text-blue-700/80" : "text-slate-500"
                          }`}
                        >
                          {member.lastMessagePreview ||
                            `${member.isOnline ? "Online" : "Offline"} • ${
                              member.role
                            }`}
                        </p>
                      </div>
                    </div>

                    {member.unreadCount > 0 && !isSelected && (
                      <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-600 px-1.5 text-[10px] font-extrabold text-white">
                        {member.unreadCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Live Chat & Call Area */}
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
              <div className="flex items-center gap-3">
                {selectedMemberObj ? (
                  <div className="relative shrink-0">
                    {selectedMemberObj.avatar ? (
                      <img
                        src={selectedMemberObj.avatar}
                        alt={selectedMemberObj.name}
                        className="h-10 w-10 rounded-full object-cover ring-2 ring-blue-100"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-xs font-extrabold text-white ring-2 ring-blue-100">
                        {selectedMemberObj.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span
                      className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                        selectedMemberObj.isOnline
                          ? "bg-emerald-500"
                          : "bg-slate-400"
                      }`}
                    />
                  </div>
                ) : (
                  <TeamAvatarStack
                    members={allTeamAvatars}
                    size="h-5 w-5"
                    isActive={false}
                  />
                )}

                <div>
                  <h2 className="text-sm font-extrabold text-slate-950">
                    {selectedMemberObj
                      ? `${selectedMemberObj.name} (${selectedMemberObj.role})`
                      : "All Team Announcements & Warnings"}
                  </h2>
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    {selectedMemberObj ? (
                      selectedMemberObj.isOnline ? (
                        <span className="text-emerald-600">● Online now</span>
                      ) : (
                        <span className="text-slate-400">○ Offline</span>
                      )
                    ) : (
                      <span className="text-emerald-600">
                        ● Real-time encrypted workspace channel
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startCall("audio")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>
                    {selectedMemberObj ? "Voice Call" : "Group Voice Call"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => startCall("video")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700"
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>
                    {selectedMemberObj ? "Video Call" : "Group Video Call"}
                  </span>
                </button>
              </div>
            </div>

            {liveGroupBanner && !groupRoom && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200 bg-emerald-50 px-5 py-3 text-xs text-emerald-950">
                <p className="font-bold">
                  {liveGroupBanner.hostName} is hosting a live Team{" "}
                  {liveGroupBanner.callType === "video" ? "Video" : "Voice"}{" "}
                  Call ({liveGroupBanner.participants?.length || 1} in room)
                </p>
                <button
                  type="button"
                  onClick={() =>
                    handleStartOrJoinGroupCall(liveGroupBanner.callType)
                  }
                  className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700"
                >
                  Join Group Call Now
                </button>
              </div>
            )}

            {groupRoom && (
              <div className="space-y-4 border-b border-slate-700 bg-slate-950 p-5 text-white">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-extrabold text-emerald-400">
                    ● Team Group{" "}
                    {groupRoom.callType === "video" ? "Video" : "Voice"} Room (
                    {groupRoom.participants?.length || 1} Active)
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleMute}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      {isMuted ? (
                        <>
                          <MicOff className="h-3.5 w-3.5 text-amber-400" />
                          <span>Unmute</span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5 text-emerald-400" />
                          <span>Mute</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLeaveGroupCall(false)}
                      className="inline-flex items-center gap-1 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-500"
                    >
                      <PhoneOff className="h-3.5 w-3.5" />
                      <span>Leave</span>
                    </button>
                    {me?.isOwner && (
                      <button
                        type="button"
                        onClick={() => handleLeaveGroupCall(true)}
                        className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-500"
                      >
                        <PhoneOff className="h-3.5 w-3.5" />
                        <span>End for All</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="relative flex aspect-video flex-col items-center justify-center overflow-hidden rounded-2xl border border-blue-500/60 bg-slate-900 shadow-md">
                    {groupRoom.callType === "video" ? (
                      <video
                        ref={groupLocalVideoRef}
                        autoPlay
                        playsInline
                        muted
                        className="h-full w-full -scale-x-100 object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-lg font-extrabold">
                          {(me?.name || "Y").charAt(0).toUpperCase()}
                        </div>
                        <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold text-slate-200">
                          {isMuted ? "Muted" : "● Speaking"}
                        </span>
                      </div>
                    )}
                    <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between rounded-lg bg-slate-950/75 px-2.5 py-1 text-[11px] backdrop-blur-xs">
                      <span className="truncate font-bold">
                        You ({me?.name})
                      </span>
                      <span className="shrink-0 text-[10px] text-blue-300">
                        {me?.role}
                      </span>
                    </div>
                  </div>

                  {remoteGroupParticipants.map((participant) => (
                    <RemoteParticipantTile
                      key={participant.email}
                      participant={participant}
                      stream={remoteStreams[participant.email]}
                      isVideoCall={groupRoom.callType === "video"}
                    />
                  ))}
                </div>
              </div>
            )}

            {activeCall && !groupRoom && (
              <div className="border-b border-blue-200 bg-slate-950 px-5 py-3.5 text-white">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-extrabold">
                      {activeCall.callType === "video"
                        ? "Video Call"
                        : "Voice Call"}{" "}
                      with {activeCall.peerName}
                    </p>
                    <p className="text-[11px] text-blue-300">
                      {activeCall.status === "connected"
                        ? "Connected • Live audio active"
                        : "Ringing recipient..."}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleMute}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      {isMuted ? (
                        <>
                          <MicOff className="h-3.5 w-3.5 text-amber-400" />
                          <span>Unmute</span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5 text-emerald-400" />
                          <span>Mute</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={endActiveCall}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                    >
                      <PhoneOff className="h-3.5 w-3.5" />
                      <span>End Call</span>
                    </button>
                  </div>
                </div>
                <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
                {activeCall.callType === "video" && (
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <video
                      ref={remoteVideoRef}
                      autoPlay
                      playsInline
                      className="h-44 w-full rounded-xl bg-slate-900 object-cover"
                    />
                    <video
                      ref={localVideoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-44 w-full rounded-xl bg-slate-900 object-cover"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Authentic WhatsApp Wallpaper Chat Feed with Real-Time Delete */}
            <div className="flex-1 space-y-3 overflow-y-auto bg-[#efeae2]/60 p-5">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <p className="text-xs font-bold text-slate-700">
                    No messages in this channel yet
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Type a message or click the Mic button to record a voice note.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const msgId = msg._id || msg.id;
                  const isMine = msg.senderEmail === me?.email;
                  const canDelete = isMine || Boolean(me?.isOwner);
                  const tickStatus = isMine
                    ? getWhatsAppTickStatus(msg)
                    : null;
                  const senderMember = members.find(
                    (m) => m.email === msg.senderEmail
                  );
                  const avatarSrc = isMine
                    ? me?.avatar || msg.senderAvatar
                    : senderMember?.avatar || msg.senderAvatar;
                  const timeLabel = formatChatTimeAmPm(msg.createdAt);

                  return (
                    <div
                      key={msgId}
                      className={`group flex flex-col ${
                        isMine ? "items-end" : "items-start"
                      }`}
                    >
                      {selectedPeer === "all" && !isMine && (
                        <span className="mb-1 px-1 text-[10px] font-semibold text-slate-500">
                          {msg.senderName} • {msg.senderRole}
                        </span>
                      )}
                      <div
                        className={`flex items-center gap-1.5 ${
                          isMine ? "flex-row" : "flex-row-reverse"
                        }`}
                      >
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteMessage(msgId)}
                            disabled={deletingId === msgId}
                            title="Delete message for everyone"
                            className="rounded-full bg-white/80 p-1.5 text-slate-500 opacity-100 shadow-2xs transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 sm:opacity-0 sm:group-hover:opacity-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {msg.audioUrl ? (
                          <WhatsAppVoiceBubble
                            msg={msg}
                            isMine={isMine}
                            avatarSrc={avatarSrc}
                            fallbackInitial={(msg.senderName || "A")
                              .charAt(0)
                              .toUpperCase()}
                            tickStatus={tickStatus}
                          />
                        ) : (
                          <div
                            className={`relative max-w-md rounded-xl px-3.5 py-2 text-[13px] leading-snug shadow-2xs ${
                              msg.isWarning
                                ? "border-2 border-red-400 bg-red-50 text-red-950"
                                : isMine
                                ? "rounded-tr-none bg-[#d9fdd3] text-slate-900"
                                : "rounded-tl-none border border-slate-200/80 bg-white text-slate-900"
                            }`}
                          >
                            {msg.isWarning && (
                              <p className="mb-1 flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-red-600">
                                <ShieldAlert className="h-3.5 w-3.5" />
                                <span>Official Admin Warning</span>
                              </p>
                            )}
                            <div className="flex flex-wrap items-end gap-x-2 gap-y-1">
                              <span className="break-words">{msg.text}</span>
                              <span
                                className={`ml-auto inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[10px] tabular-nums ${
                                  msg.isWarning
                                    ? "text-red-500"
                                    : "text-slate-500"
                                }`}
                              >
                                <span>{timeLabel}</span>
                                {isMine && (
                                  <span
                                    title={
                                      tickStatus === "read"
                                        ? "Read"
                                        : tickStatus === "delivered"
                                        ? "Delivered"
                                        : "Sent (Recipient Offline)"
                                    }
                                    className="inline-flex items-center"
                                  >
                                    {tickStatus === "read" ? (
                                      <CheckCheck className="h-3.5 w-3.5 text-[#53bdeb]" />
                                    ) : tickStatus === "delivered" ? (
                                      <CheckCheck className="h-3.5 w-3.5 text-slate-500" />
                                    ) : (
                                      <Check className="h-3.5 w-3.5 text-slate-500" />
                                    )}
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            {me?.isOwner && (
              <div className="flex flex-wrap items-center gap-1.5 border-t border-amber-200/80 bg-amber-50/70 px-5 py-2.5">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Quick Warn:</span>
                </span>
                {QUICK_WARNINGS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setText(preset);
                      setSendAsWarning(true);
                    }}
                    className="rounded-lg border border-amber-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-amber-100/60"
                  >
                    {preset.slice(0, 36)}...
                  </button>
                ))}
              </div>
            )}

            {isRecording ? (
              <div className="flex items-center justify-between gap-3 border-t border-red-200 bg-red-50 px-5 py-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-red-700">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-600" />
                  <span>
                    Recording Voice Message... {formatDuration(recordSeconds)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={cancelVoiceRecording}
                    className="rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={stopAndSendVoiceRecording}
                    className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
                  >
                    Send Voice
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSendMessage}
                className="flex items-center gap-2.5 border-t border-slate-200 bg-white px-5 py-3.5"
              >
                <button
                  type="button"
                  onClick={() => setSendAsWarning((w) => !w)}
                  title="Mark as Official Warning"
                  className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                    sendAsWarning
                      ? "border-red-300 bg-red-600 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-red-50 hover:text-red-600"
                  }`}
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>{sendAsWarning ? "Warning ON" : "Warn"}</span>
                </button>
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={
                    sendAsWarning
                      ? "Write official warning message..."
                      : "Type a message..."
                  }
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs outline-none focus:border-emerald-600"
                />
                <button
                  type="button"
                  onClick={startVoiceRecording}
                  disabled={sending}
                  title="Record Voice Message"
                  className="inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-50"
                >
                  <Mic className="h-4 w-4" />
                </button>
                <button
                  type="submit"
                  disabled={sending || !text.trim()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-600 disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}