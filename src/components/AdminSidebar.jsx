"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Users,
  BarChart3,
  Settings,
  ExternalLink,
  Camera,
  Image as ImageIcon,
  LogOut,
  Pencil,
  Check,
  Bell,
  CheckCheck,
  X,
  MessageSquare,
  Phone,
  PhoneOff,
  Video,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import AvatarCropModal from "@/components/AvatarCropModal";

const ADMIN_CACHE_KEY = "lumina_admin_profile_cache";

const ICE_SERVERS = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

function compressAvatarDataUrl(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 300;
      canvas.height = 300;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, 300, 300);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function formatTimeAgo(dateInput) {
  if (!dateInput) return "Just now";
  const diffSec = Math.max(
    1,
    Math.floor((Date.now() - new Date(dateInput).getTime()) / 1000)
  );
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

function readCachedAdmin() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(ADMIN_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCachedAdmin(adminObj) {
  if (typeof window === "undefined") return;
  try {
    if (adminObj) {
      window.sessionStorage.setItem(ADMIN_CACHE_KEY, JSON.stringify(adminObj));
    } else {
      window.sessionStorage.removeItem(ADMIN_CACHE_KEY);
    }
  } catch {}
}

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { orders, products, showToast, storeSettings } = useStore();

  // Keep initial state null on both SSR and client hydration, then hydrate from sessionStorage in useEffect
  const [admin, setAdmin] = useState(null);
  const [cropImageSrc, setCropImageSrc] = useState(null);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");

  // Photo Source Menu & Live Webcam Capture State
  const [photoMenuOpen, setPhotoMenuOpen] = useState(false);
  const [webcamOpen, setWebcamOpen] = useState(false);
  const fileInputRef = useRef(null);
  const webcamVideoRef = useRef(null);
  const webcamStreamRef = useRef(null);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const latestNotifIdRef = useRef(null);

  // Global Incoming / Connected Call State
  const [incomingCall, setIncomingCall] = useState(null);
  const [connectedCall, setConnectedCall] = useState(null);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const appliedCandidatesRef = useRef(new Set());

  // Hydrate cached profile right after mount to avoid SSR/client hydration mismatch
  useEffect(() => {
    const cached = readCachedAdmin();
    if (cached) {
      setAdmin((prev) => prev || cached);
      setNameDraft((prev) => prev || cached.name || "");
    }
  }, []);

  useEffect(() => {
    let active = true;

    const pollWorkspace = async () => {
      try {
        const res = await fetch("/api/admin/auth", { cache: "no-store" });
        if (res.status === 401) {
          writeCachedAdmin(null);
          await fetch("/api/admin/auth", { method: "DELETE" });
          if (active) router.replace("/admin/login?revoked=1");
          return;
        }
        const data = await res.json();
        if (active && data.success && data.admin) {
          setAdmin(data.admin);
          writeCachedAdmin(data.admin);
          setNameDraft((prev) => prev || data.admin.name);

          if (
            data.admin.isOwner === false &&
            pathname?.startsWith("/admin/settings")
          ) {
            router.replace("/admin");
            return;
          }
        }

        const nRes = await fetch("/api/admin/notifications", {
          cache: "no-store",
        });
        const nData = await nRes.json();
        if (active && nData.success && Array.isArray(nData.notifications)) {
          setNotifications(nData.notifications);
          setUnreadCount(nData.unreadCount || 0);

          const newest = nData.notifications[0];
          if (newest) {
            if (
              latestNotifIdRef.current &&
              latestNotifIdRef.current !== newest._id &&
              newest.isUnread
            ) {
              showToast?.(`${newest.title}: ${newest.message}`, "success");
            }
            latestNotifIdRef.current = newest._id;
          } else {
            latestNotifIdRef.current = "empty";
          }
        }

        const cRes = await fetch("/api/admin/chat?peer=all", {
          cache: "no-store",
        });
        const cData = await cRes.json();
        if (active && cData.success) {
          setUnreadChatCount(cData.unreadTotal || 0);
        }

        const callRes = await fetch("/api/admin/call", { cache: "no-store" });
        const callData = await callRes.json();
        if (active && callData.success) {
          setIncomingCall(callData.incoming || null);
        }
      } catch {}
    };

    pollWorkspace();
    const interval = setInterval(pollWorkspace, 3500);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [pathname, router, showToast]);

  useEffect(() => {
    if (webcamOpen && webcamVideoRef.current && webcamStreamRef.current) {
      webcamVideoRef.current.srcObject = webcamStreamRef.current;
    }
  }, [webcamOpen]);

  useEffect(() => {
    if (!connectedCall?.callId) return;
    let active = true;

    const checkConnected = async () => {
      try {
        const res = await fetch(
          `/api/admin/call?callId=${encodeURIComponent(connectedCall.callId)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!active || !data.success || !data.call) return;

        if (data.call.status === "ended") {
          cleanupReceiverCall();
          showToast?.("Call ended.", "error");
          return;
        }

        const pc = pcRef.current;
        const list = data.call.callerCandidates || [];
        if (pc) {
          for (let i = 0; i < list.length; i++) {
            const key = `${connectedCall.callId}-${i}`;
            if (!appliedCandidatesRef.current.has(key) && list[i]) {
              appliedCandidatesRef.current.add(key);
              await pc
                .addIceCandidate(new RTCIceCandidate(list[i]))
                .catch(() => {});
            }
          }
        }
      } catch {}
    };

    const t = setInterval(checkConnected, 1500);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [connectedCall?.callId, showToast]);

  const cleanupReceiverCall = () => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((tr) => tr.stop());
      localStreamRef.current = null;
    }
    appliedCandidatesRef.current.clear();
    setConnectedCall(null);
    setIncomingCall(null);
  };

  const handleAcceptCall = async () => {
    if (!incomingCall) return;
    const callObj = incomingCall;
    setIncomingCall(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callObj.callType === "video",
      });
      localStreamRef.current = stream;

      const pc = new RTCPeerConnection(ICE_SERVERS);
      pcRef.current = pc;

      stream.getTracks().forEach((tr) => pc.addTrack(tr, stream));

      pc.ontrack = (event) => {
        const [remoteStream] = event.streams;
        if (remoteAudioRef.current)
          remoteAudioRef.current.srcObject = remoteStream;
        if (remoteVideoRef.current)
          remoteVideoRef.current.srcObject = remoteStream;
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          fetch("/api/admin/call", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              callId: callObj.callId,
              role: "callee",
              candidate: event.candidate.toJSON(),
            }),
          }).catch(() => {});
        }
      };

      await pc.setRemoteDescription(new RTCSessionDescription(callObj.offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      await fetch("/api/admin/call", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          callId: callObj.callId,
          status: "connected",
          answer: { type: answer.type, sdp: answer.sdp },
        }),
      });

      setConnectedCall(callObj);
    } catch {
      showToast?.("Could not access microphone/camera.", "error");
      cleanupReceiverCall();
    }
  };

  const handleDeclineOrEndCall = async (callId, status = "declined") => {
    cleanupReceiverCall();
    if (callId) {
      await fetch("/api/admin/call", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callId, status }),
      }).catch(() => {});
    }
  };

  const handleMarkAllRead = async () => {
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isUnread: false })));
    try {
      await fetch("/api/admin/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
    } catch {}
  };

  const handleNotificationClick = async (notif) => {
    setNotifOpen(false);
    if (notif.isUnread) {
      setUnreadCount((c) => Math.max(0, c - 1));
      setNotifications((prev) =>
        prev.map((n) => (n._id === notif._id ? { ...n, isUnread: false } : n))
      );
      fetch("/api/admin/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: notif._id }),
      }).catch(() => {});
    }
    if (notif.link) {
      router.push(notif.link);
    }
  };

  const handlePhotoSelect = (e) => {
    setPhotoMenuOpen(false);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCropImageSrc(reader.result);
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleStartWebcam = async () => {
    setPhotoMenuOpen(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 640 },
        },
        audio: false,
      });
      webcamStreamRef.current = stream;
      setWebcamOpen(true);
    } catch {
      showToast?.("Camera permission denied or no camera found.", "error");
    }
  };

  const stopWebcam = () => {
    if (webcamStreamRef.current) {
      webcamStreamRef.current.getTracks().forEach((t) => t.stop());
      webcamStreamRef.current = null;
    }
    setWebcamOpen(false);
  };

  const handleCaptureWebcamPhoto = () => {
    const video = webcamVideoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 640;
    const ctx = canvas.getContext("2d");
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const capturedDataUrl = canvas.toDataURL("image/jpeg", 0.9);
    stopWebcam();
    setCropImageSrc(capturedDataUrl);
  };

  const handleSaveCroppedAvatar = async (croppedDataUrl) => {
    setCropImageSrc(null);
    const compressed = await compressAvatarDataUrl(croppedDataUrl);
    setAdmin((prev) => {
      const next = prev ? { ...prev, avatar: compressed } : null;
      writeCachedAdmin(next);
      return next;
    });
    try {
      const res = await fetch("/api/admin/auth", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar: compressed }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.admin) {
        setAdmin(data.admin);
        writeCachedAdmin(data.admin);
        showToast?.("Admin profile photo updated!", "success");
      } else {
        showToast?.(data.error || "Failed to save admin photo.", "error");
      }
    } catch (err) {
      showToast?.(err.message || "Error updating photo.", "error");
    }
  };

  const handleSaveAdminName = async () => {
    setEditingName(false);
    if (!admin || !nameDraft.trim() || nameDraft.trim() === admin.name) return;
    try {
      const res = await fetch("/api/admin/auth", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: nameDraft.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.admin) {
        setAdmin(data.admin);
        writeCachedAdmin(data.admin);
        showToast?.("Admin name updated!", "success");
      }
    } catch {}
  };

  const handleAdminLogout = async () => {
    writeCachedAdmin(null);
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.push("/admin/login");
    router.refresh();
  };

  const isOwner = Boolean(admin?.isOwner);

  const navItems = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    {
      href: "/admin/orders",
      label: "Orders",
      icon: ShoppingBag,
      badge: orders.length,
    },
    {
      href: "/admin/products",
      label: "Products & Inventory",
      icon: Package,
      badge: products.length,
    },
    { href: "/admin/customers", label: "Customers", icon: Users },
    { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    {
      href: "/admin/team-chat",
      label: "Team Chat & Calls",
      icon: MessageSquare,
      badge: unreadChatCount > 0 ? unreadChatCount : undefined,
    },
    ...(isOwner
      ? [{ href: "/admin/settings", label: "Settings", icon: Settings }]
      : []),
  ];

  const initials = (admin?.name || "AD")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const storeBaseTitle = (storeSettings?.storeName || "LUMINA")
    .split("//")[0]
    .trim();

  return (
    <>
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      <AvatarCropModal
        imageSrc={cropImageSrc}
        onClose={() => setCropImageSrc(null)}
        onSave={handleSaveCroppedAvatar}
      />

      {webcamOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900 p-5 text-white shadow-2xl">
            <div className="flex items-center justify-between pb-3">
              <h3 className="text-sm font-extrabold">Capture Live Profile Photo</h3>
              <button
                type="button"
                onClick={stopWebcam}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-hidden rounded-2xl bg-black">
              <video
                ref={webcamVideoRef}
                autoPlay
                playsInline
                muted
                className="aspect-square w-full -scale-x-100 object-cover"
              />
            </div>
            <div className="mt-4 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={stopWebcam}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCaptureWebcamPhoto}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500"
              >
                <Camera className="h-4 w-4" />
                <span>Take Photo</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {incomingCall && !connectedCall && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl border border-slate-700 bg-slate-900 p-6 text-center text-white shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600/20 text-blue-400">
              {incomingCall.callType === "video" ? (
                <Video className="h-7 w-7 animate-pulse" />
              ) : (
                <Phone className="h-7 w-7 animate-pulse" />
              )}
            </div>
            <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-blue-400">
              Incoming {incomingCall.callType} Call
            </p>
            <h3 className="mt-1 text-lg font-extrabold">
              {incomingCall.callerName}
            </h3>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleAcceptCall}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
              >
                <Phone className="h-4 w-4" />
                <span>Accept Call</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDeclineOrEndCall(incomingCall.callId, "declined")
                }
                className="rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-500"
              >
                Decline
              </button>
            </div>
          </div>
        </div>
      )}

      {connectedCall && (
        <div className="fixed bottom-5 right-5 z-50 w-80 rounded-2xl border border-slate-700 bg-slate-950 p-4 text-white shadow-2xl">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
                ● Live Call Connected
              </p>
              <p className="text-xs font-bold">{connectedCall.callerName}</p>
            </div>
            <button
              type="button"
              onClick={() =>
                handleDeclineOrEndCall(connectedCall.callId, "ended")
              }
              className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-500"
            >
              <PhoneOff className="h-3.5 w-3.5" />
              <span>End</span>
            </button>
          </div>
          {connectedCall.callType === "video" && (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="mt-3 h-40 w-full rounded-xl bg-slate-900 object-cover"
            />
          )}
        </div>
      )}

      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between overflow-y-auto bg-slate-950 p-5 text-white lg:flex">
        <div>
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-5">
            <Link href="/admin" className="flex min-w-0 flex-1 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600">
                <div className="h-4 w-4 rotate-45 border-2 border-white" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-baseline gap-1 whitespace-nowrap text-xs font-extrabold uppercase tracking-wider">
                  <span className="truncate" title={storeBaseTitle}>
                    {storeBaseTitle}
                  </span>
                  <span className="shrink-0 text-slate-400">// ADMIN</span>
                </div>
                {admin ? (
                  <span className="mt-0.5 inline-block whitespace-nowrap rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-bold text-blue-400">
                    {admin.isOwner ? "Owner Protected" : "Staff Access"}
                  </span>
                ) : (
                  <span className="mt-1 inline-block h-4 w-20 animate-pulse rounded bg-slate-800" />
                )}
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setNotifOpen(!notifOpen)}
              title="Live Notifications"
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-extrabold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>
          </div>

          {/* Profile Card — Hydrates From Session Cache After Mount */}
          {admin ? (
            <div className="relative mt-5 flex items-center gap-3 rounded-2xl bg-slate-900 p-3">
              <div className="relative shrink-0">
                {admin.avatar ? (
                  <img
                    src={admin.avatar}
                    alt={admin.name}
                    className="h-11 w-11 rounded-full border-2 border-blue-500 object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-600 text-xs font-extrabold">
                    {initials}
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => setPhotoMenuOpen((o) => !o)}
                  title="Change Admin Photo"
                  className="absolute -bottom-1 -right-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-white text-slate-950 shadow transition hover:bg-blue-500 hover:text-white"
                >
                  <Camera className="h-3 w-3" />
                </button>
              </div>

              <div className="min-w-0 flex-1">
                {editingName ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      onKeyDown={(e) =>
                        e.key === "Enter" && handleSaveAdminName()
                      }
                      className="w-full rounded bg-slate-800 px-1.5 py-0.5 text-xs font-bold text-white outline-none"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={handleSaveAdminName}
                      className="rounded bg-blue-600 p-1 text-white"
                    >
                      <Check className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-1">
                    <p className="truncate text-xs font-bold">{admin.name}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setNameDraft(admin.name);
                        setEditingName(true);
                      }}
                      title="Edit Name"
                      className="text-slate-500 hover:text-white"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                  </div>
                )}
                <p className="truncate text-[11px] text-slate-400">
                  {admin.role}
                </p>
              </div>

              {photoMenuOpen && (
                <div className="absolute left-3 top-16 z-30 w-52 rounded-2xl border border-slate-700 bg-slate-900 p-1.5 text-xs shadow-2xl">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left font-semibold text-slate-200 transition hover:bg-slate-800 hover:text-white"
                  >
                    <ImageIcon className="h-4 w-4 text-blue-400" />
                    <span>Select Device / Gallery</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleStartWebcam}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left font-semibold text-slate-200 transition hover:bg-slate-800 hover:text-white"
                  >
                    <Camera className="h-4 w-4 text-emerald-400" />
                    <span>Take Live Photo (Camera)</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-5 flex items-center gap-3 rounded-2xl bg-slate-900 p-3">
              <div className="h-11 w-11 shrink-0 animate-pulse rounded-full bg-slate-800" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-24 animate-pulse rounded bg-slate-800" />
                <div className="h-2.5 w-16 animate-pulse rounded bg-slate-800" />
              </div>
            </div>
          )}

          <nav className="mt-6 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                    isActive
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30"
                      : "text-slate-400 hover:bg-slate-900 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.badge === "number" && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-slate-800 text-blue-400"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-slate-800 pt-4">
          <Link
            href="/"
            className="flex items-center justify-between rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-slate-800"
          >
            <span>View Live Store</span>
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
          </Link>

          <button
            type="button"
            onClick={handleAdminLogout}
            className="flex w-full items-center justify-between rounded-xl border border-slate-800 px-4 py-2.5 text-xs font-bold text-rose-400 transition hover:bg-rose-950/40 hover:text-rose-300"
          >
            <span>Admin Sign Out</span>
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </aside>

      {notifOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            onClick={() => setNotifOpen(false)}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-2xs"
          />
          <div className="relative z-10 flex h-full w-full max-w-sm flex-col bg-white text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-sm font-extrabold text-slate-950">
                  Live Activity &amp; Alerts
                </h3>
                <p className="text-[11px] text-slate-500">
                  {admin?.isOwner
                    ? "New customer orders & staff product updates"
                    : "New customer orders"}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-600 hover:bg-blue-100"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    <span>Mark read</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="px-6 py-16 text-center">
                  <p className="text-xs font-bold text-slate-700">
                    No notifications yet
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    New orders and team product changes will appear here in real
                    time.
                  </p>
                </div>
              ) : (
                notifications.map((notif) => {
                  const isOrder = notif.type === "order";
                  const isDelete = notif.type === "product_delete";
                  return (
                    <button
                      key={notif._id}
                      type="button"
                      onClick={() => handleNotificationClick(notif)}
                      className={`flex w-full items-start gap-3 px-5 py-3.5 text-left transition hover:bg-slate-50 ${
                        notif.isUnread ? "bg-blue-50/40" : ""
                      }`}
                    >
                      <span
                        className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                          isOrder
                            ? "bg-emerald-500"
                            : isDelete
                            ? "bg-red-500"
                            : "bg-blue-600"
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-bold text-slate-900">
                            {notif.title}
                          </p>
                          <span className="shrink-0 text-[10px] text-slate-400">
                            {formatTimeAgo(notif.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-600">
                          {notif.message}
                        </p>
                        {notif.ownerOnly && (
                          <span className="mt-1.5 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                            Owner Audit Alert
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}