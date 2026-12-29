import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/mongodb";
import AdminNotification from "@/models/AdminNotification";
import Admin from "@/models/Admin";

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

async function getCurrentAdminSession() {
  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(COOKIE_NAME)?.value;
  if (!rawCookie) return null;

  await connectDB();
  const envOwnerEmail = getEnvOwnerEmail();
  const decoded = decodeURIComponent(rawCookie).trim().toLowerCase();
  const lookupEmail = decoded.includes("@") ? decoded : envOwnerEmail;

  const admin = await Admin.findOne({ email: lookupEmail }).lean();
  const isOwner =
    lookupEmail === envOwnerEmail || admin?.role === "System Administrator";

  return {
    email: admin?.email || lookupEmail,
    name: admin?.name || "System Administrator",
    isOwner,
  };
}

export async function GET() {
  try {
    const session = await getCurrentAdminSession();
    if (!session) {
      return NextResponse.json({ success: false }, { status: 401 });
    }

    const filter = session.isOwner ? {} : { ownerOnly: false };

    const list = await AdminNotification.find(filter)
      .sort({ createdAt: -1 })
      .limit(25)
      .lean();

    const formatted = list.map((n) => ({
      ...n,
      _id: String(n._id),
      isUnread: !Array.isArray(n.readBy) || !n.readBy.includes(session.email),
    }));

    const unreadCount = formatted.filter((n) => n.isUnread).length;

    return NextResponse.json({
      success: true,
      notifications: formatted,
      unreadCount,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const session = await getCurrentAdminSession();
    if (!session) {
      return NextResponse.json({ success: false }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const filter = session.isOwner ? {} : { ownerOnly: false };

    if (body.id) {
      await AdminNotification.updateOne(
        { _id: body.id },
        { $addToSet: { readBy: session.email } }
      );
    } else {
      await AdminNotification.updateMany(filter, {
        $addToSet: { readBy: session.email },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}
