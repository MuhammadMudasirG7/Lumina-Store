import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/mongodb";
import Admin from "@/models/Admin";
import TeamMessage from "@/models/TeamMessage";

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

  const admin = await Admin.findOneAndUpdate(
    { email: lookupEmail, status: { $ne: "inactive" } },
    { $set: { lastSeen: new Date() } },
    { returnDocument: "after" }
  ).lean();

  if (!admin) return null;

  return {
    email: admin.email.toLowerCase(),
    name: admin.name,
    role: admin.role || "Fulfillment Manager",
    avatar: admin.avatar || "",
    isOwner:
      admin.email.toLowerCase() === envOwnerEmail ||
      admin.role === "System Administrator",
  };
}

export async function GET(request) {
  try {
    const me = await getSessionAdmin();
    if (!me) {
      return NextResponse.json({ success: false }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const peer = (searchParams.get("peer") || "all").trim().toLowerCase();

    await TeamMessage.updateMany(
      {
        senderEmail: { $ne: me.email },
        deliveredTo: { $ne: me.email },
        $or: [{ recipientEmail: "all" }, { recipientEmail: me.email }],
      },
      { $addToSet: { deliveredTo: me.email } }
    );

    const activeAdmins = await Admin.find({ status: { $ne: "inactive" } })
      .select("-password")
      .sort({ createdAt: 1 })
      .lean();

    const envOwnerEmail = getEnvOwnerEmail();
    const onlineCutoff = Date.now() - 15000;

    const allDmMessages = await TeamMessage.find({
      recipientEmail: { $ne: "all" },
      $or: [{ senderEmail: me.email }, { recipientEmail: me.email }],
    })
      .select("senderEmail recipientEmail readBy createdAt text audioUrl")
      .sort({ createdAt: -1 })
      .lean();

    const unreadBySender = new Map();
    const lastActivityByPeer = new Map();
    const lastPreviewByPeer = new Map();

    for (const msg of allDmMessages) {
      const otherEmail =
        msg.senderEmail === me.email ? msg.recipientEmail : msg.senderEmail;

      if (!lastActivityByPeer.has(otherEmail)) {
        lastActivityByPeer.set(otherEmail, new Date(msg.createdAt).getTime());
        lastPreviewByPeer.set(
          otherEmail,
          msg.audioUrl ? "🎤 Voice message" : msg.text || ""
        );
      }

      if (
        msg.senderEmail !== me.email &&
        (!Array.isArray(msg.readBy) || !msg.readBy.includes(me.email))
      ) {
        unreadBySender.set(
          msg.senderEmail,
          (unreadBySender.get(msg.senderEmail) || 0) + 1
        );
      }
    }

    const unreadAllCount = await TeamMessage.countDocuments({
      recipientEmail: "all",
      senderEmail: { $ne: me.email },
      readBy: { $ne: me.email },
    });

    const latestAllMsg = await TeamMessage.findOne({ recipientEmail: "all" })
      .sort({ createdAt: -1 })
      .select("senderName text audioUrl")
      .lean();

    const lastAllPreview = latestAllMsg
      ? `${latestAllMsg.senderName}: ${
          latestAllMsg.audioUrl ? "🎤 Voice message" : latestAllMsg.text
        }`
      : "";

    const members = activeAdmins
      .map((a) => {
        const email = a.email.toLowerCase();
        const isOnline =
          email === me.email ||
          (a.lastSeen && new Date(a.lastSeen).getTime() >= onlineCutoff);
        return {
          id: String(a._id),
          name: a.name,
          email,
          role: a.role || "Fulfillment Manager",
          avatar: a.avatar || "",
          isOwner:
            email === envOwnerEmail || a.role === "System Administrator",
          isOnline,
          unreadCount: unreadBySender.get(email) || 0,
          lastActivity: lastActivityByPeer.get(email) || 0,
          lastMessagePreview: lastPreviewByPeer.get(email) || "",
        };
      })
      .sort((a, b) => {
        if (b.lastActivity !== a.lastActivity) {
          return b.lastActivity - a.lastActivity;
        }
        return a.name.localeCompare(b.name);
      });

    const query =
      peer === "all"
        ? { recipientEmail: "all" }
        : {
            $or: [
              { senderEmail: me.email, recipientEmail: peer },
              { senderEmail: peer, recipientEmail: me.email },
            ],
          };

    const messages = await TeamMessage.find(query)
      .sort({ createdAt: 1 })
      .limit(120)
      .lean();

    const unreadIdsInThread = messages
      .filter(
        (m) =>
          m.senderEmail !== me.email &&
          (!Array.isArray(m.readBy) || !m.readBy.includes(me.email))
      )
      .map((m) => m._id);

    if (unreadIdsInThread.length > 0) {
      await TeamMessage.updateMany(
        { _id: { $in: unreadIdsInThread } },
        { $addToSet: { readBy: me.email, deliveredTo: me.email } }
      );
    }

    const unreadTotal = await TeamMessage.countDocuments({
      senderEmail: { $ne: me.email },
      readBy: { $ne: me.email },
      $or: [{ recipientEmail: "all" }, { recipientEmail: me.email }],
    });

    return NextResponse.json({
      success: true,
      me,
      members,
      unreadAllCount: peer === "all" ? 0 : unreadAllCount,
      lastAllPreview,
      unreadTotal,
      messages: messages.map((m) => ({
        ...m,
        _id: String(m._id),
        deliveredTo: Array.isArray(m.deliveredTo) ? m.deliveredTo : [],
        readBy: Array.isArray(m.readBy) ? m.readBy : [],
      })),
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
    if (!me) {
      return NextResponse.json({ success: false }, { status: 401 });
    }

    const {
      text = "",
      audioUrl = "",
      audioDuration = 0,
      recipientEmail = "all",
      isWarning = false,
    } = await request.json();

    const cleanText = String(text || "").trim();
    const cleanAudio = String(audioUrl || "").trim();

    if (!cleanText && !cleanAudio) {
      return NextResponse.json(
        { success: false, error: "Message or voice note is required." },
        { status: 400 }
      );
    }

    const targetEmail = String(recipientEmail).trim().toLowerCase();

    const onlineCutoff = new Date(Date.now() - 15000);
    const onlineRecipients = await Admin.find({
      status: { $ne: "inactive" },
      email: targetEmail === "all" ? { $ne: me.email } : targetEmail,
      lastSeen: { $gte: onlineCutoff },
    })
      .select("email")
      .lean();

    const deliveredEmails = onlineRecipients.map((r) => r.email.toLowerCase());

    const created = await TeamMessage.create({
      senderEmail: me.email,
      senderName: me.name,
      senderRole: me.role,
      senderAvatar: me.avatar,
      recipientEmail: targetEmail,
      text: cleanText,
      audioUrl: cleanAudio,
      audioDuration: Number(audioDuration || 0),
      isWarning: Boolean(isWarning),
      deliveredTo: deliveredEmails,
      readBy: [me.email],
    });

    return NextResponse.json(
      {
        success: true,
        message: { ...created.toObject(), _id: String(created._id) },
      },
      { status: 201 }
    );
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
    if (!me) {
      return NextResponse.json({ success: false }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));

    if (body.action === "presence") {
      return NextResponse.json({ success: true });
    }

    const peer = String(body.peer || "all").trim().toLowerCase();

    const filter =
      peer === "all"
        ? { recipientEmail: "all", senderEmail: { $ne: me.email } }
        : { senderEmail: peer, recipientEmail: me.email };

    await TeamMessage.updateMany(filter, {
      $addToSet: { readBy: me.email, deliveredTo: me.email },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}

// Real-Time Delete Message (Sender or System Owner can delete for everyone)
export async function DELETE(request) {
  try {
    const me = await getSessionAdmin();
    if (!me) {
      return NextResponse.json({ success: false }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    let id = searchParams.get("id");

    if (!id) {
      const body = await request.json().catch(() => ({}));
      id = body?.id || body?.messageId || "";
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Message ID is required." },
        { status: 400 }
      );
    }

    const msg = await TeamMessage.findById(id).lean();
    if (!msg) {
      return NextResponse.json({ success: true });
    }

    if (msg.senderEmail !== me.email && !me.isOwner) {
      return NextResponse.json(
        { success: false, error: "Not authorized to delete this message." },
        { status: 403 }
      );
    }

    await TeamMessage.deleteOne({ _id: id });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}