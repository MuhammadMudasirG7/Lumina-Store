import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/mongodb";
import Admin from "@/models/Admin";
import TeamGroupCall from "@/models/TeamGroupCall";

const COOKIE_NAME = "lumina_admin_session";

function getEnvOwnerEmail() {
  return (
    process.env.ADMIN_EMAIL ||
    process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
    "admin@lumina-curated.com"
  )
    .trim()
    .toLowerCase();
}

async function getSessionAdmin() {
  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(COOKIE_NAME)?.value;
  if (!rawCookie) return null;

  await connectDB();
  const envOwnerEmail = getEnvOwnerEmail();
  const decoded = decodeURIComponent(rawCookie).trim().toLowerCase();
  const lookupEmail = decoded.includes("@") ? decoded : envOwnerEmail;

  const admin = await Admin.findOne({ email: lookupEmail }).lean();
  if (!admin || admin.status === "inactive") return null;

  return {
    email: admin.email.toLowerCase(),
    name: admin.name,
    role: admin.role || "Fulfillment Manager",
    avatar: admin.avatar || "",
  };
}

export async function GET(request) {
  try {
    const me = await getSessionAdmin();
    if (!me) return NextResponse.json({ success: false }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const roomId = searchParams.get("roomId");

    // Clean up stale rooms older than 4 hours
    const staleCutoff = new Date(Date.now() - 4 * 60 * 60 * 1000);
    await TeamGroupCall.updateMany(
      { status: "active", updatedAt: { $lt: staleCutoff } },
      { $set: { status: "ended" } }
    );

    const query = roomId ? { roomId } : { status: "active" };
    const room = await TeamGroupCall.findOne(query)
      .sort({ createdAt: -1 })
      .lean();

    if (!room) {
      return NextResponse.json({ success: true, room: null, signals: [] });
    }

    // Filter active participants seen in the last 15 seconds
    const activeCutoff = Date.now() - 15000;
    const liveParticipants = (room.participants || []).filter(
      (p) => new Date(p.lastSeen).getTime() >= activeCutoff
    );

    // Return signals addressed to me
    const mySignals = (room.signals || [])
      .filter((s) => s.toEmail === me.email)
      .map((s) => ({ ...s, _id: String(s._id) }));

    return NextResponse.json({
      success: true,
      room: {
        _id: String(room._id),
        roomId: room.roomId,
        hostEmail: room.hostEmail,
        hostName: room.hostName,
        callType: room.callType,
        status: room.status,
        participants: liveParticipants,
      },
      signals: mySignals,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const me = await getSessionAdmin();
    if (!me) return NextResponse.json({ success: false }, { status: 401 });

    const { callType = "video" } = await request.json();

    // Check if an active room already exists; if so, join it instead of creating a duplicate
    let room = await TeamGroupCall.findOne({ status: "active" });

    if (!room) {
      const roomId = `grp-${Date.now()}`;
      room = await TeamGroupCall.create({
        roomId,
        hostEmail: me.email,
        hostName: me.name,
        callType: callType === "audio" ? "audio" : "video",
        status: "active",
        participants: [
          {
            email: me.email,
            name: me.name,
            role: me.role,
            avatar: me.avatar,
            lastSeen: new Date(),
          },
        ],
        signals: [],
      });
    } else {
      const others = (room.participants || []).filter(
        (p) => p.email !== me.email
      );
      room.participants = [
        ...others,
        {
          email: me.email,
          name: me.name,
          role: me.role,
          avatar: me.avatar,
          lastSeen: new Date(),
        },
      ];
      await room.save();
    }

    return NextResponse.json({
      success: true,
      room: {
        _id: String(room._id),
        roomId: room.roomId,
        hostEmail: room.hostEmail,
        hostName: room.hostName,
        callType: room.callType,
        status: room.status,
        participants: room.participants,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}

export async function PATCH(request) {
  try {
    const me = await getSessionAdmin();
    if (!me) return NextResponse.json({ success: false }, { status: 401 });

    const { roomId, action, toEmail, type, payload } = await request.json();
    if (!roomId) {
      return NextResponse.json(
        { success: false, error: "roomId required" },
        { status: 400 }
      );
    }

    const room = await TeamGroupCall.findOne({ roomId });
    if (!room) {
      return NextResponse.json(
        { success: false, error: "Room not found" },
        { status: 404 }
      );
    }

    if (action === "heartbeat") {
      const others = (room.participants || []).filter(
        (p) => p.email !== me.email
      );
      room.participants = [
        ...others,
        {
          email: me.email,
          name: me.name,
          role: me.role,
          avatar: me.avatar,
          lastSeen: new Date(),
        },
      ];
      await room.save();
      return NextResponse.json({ success: true });
    }

    if (action === "leave") {
      room.participants = (room.participants || []).filter(
        (p) => p.email !== me.email
      );
      room.signals = (room.signals || []).filter(
        (s) => s.fromEmail !== me.email && s.toEmail !== me.email
      );
      if (room.participants.length === 0) {
        room.status = "ended";
      }
      await room.save();
      return NextResponse.json({ success: true });
    }

    if (action === "end_all") {
      room.status = "ended";
      room.participants = [];
      room.signals = [];
      await room.save();
      return NextResponse.json({ success: true });
    }

    if (action === "signal" && toEmail && type && payload) {
      room.signals.push({
        fromEmail: me.email,
        toEmail: String(toEmail).trim().toLowerCase(),
        type,
        payload,
      });
      // Keep last 200 signals to keep document lightweight
      if (room.signals.length > 200) {
        room.signals = room.signals.slice(-200);
      }
      await room.save();
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}
