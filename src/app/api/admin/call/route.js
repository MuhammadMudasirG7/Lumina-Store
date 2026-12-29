import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/mongodb";
import Admin from "@/models/Admin";
import TeamCallSignal from "@/models/TeamCallSignal";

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
  };
}

export async function GET(request) {
  try {
    const me = await getSessionAdmin();
    if (!me) return NextResponse.json({ success: false }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const callId = searchParams.get("callId");

    if (callId) {
      const call = await TeamCallSignal.findOne({ callId }).lean();
      return NextResponse.json({
        success: true,
        call: call ? { ...call, _id: String(call._id) } : null,
      });
    }

    // Check for any incoming ringing call addressed to me within last 60 seconds
    const recentCutoff = new Date(Date.now() - 60 * 1000);
    const incoming = await TeamCallSignal.findOne({
      calleeEmail: me.email,
      status: "ringing",
      createdAt: { $gte: recentCutoff },
    })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      incoming: incoming ? { ...incoming, _id: String(incoming._id) } : null,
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

    const body = await request.json();

    // End any stale ringing calls from caller first
    await TeamCallSignal.updateMany(
      {
        $or: [{ callerEmail: me.email }, { calleeEmail: me.email }],
        status: { $in: ["ringing", "connected"] },
      },
      { $set: { status: "ended" } }
    );

    const created = await TeamCallSignal.create({
      callId: body.callId,
      callerEmail: me.email,
      callerName: me.name,
      calleeEmail: String(body.calleeEmail).trim().toLowerCase(),
      calleeName: body.calleeName || "Team Member",
      callType: body.callType === "video" ? "video" : "audio",
      status: "ringing",
      offer: body.offer,
      callerCandidates: [],
      calleeCandidates: [],
    });

    return NextResponse.json({
      success: true,
      call: { ...created.toObject(), _id: String(created._id) },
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

    const { callId, status, answer, candidate, role } = await request.json();
    if (!callId) {
      return NextResponse.json(
        { success: false, error: "callId required" },
        { status: 400 }
      );
    }

    const updateOp = {};
    if (status) updateOp.$set = { ...(updateOp.$set || {}), status };
    if (answer) updateOp.$set = { ...(updateOp.$set || {}), answer };
    if (candidate) {
      const field =
        role === "caller" ? "callerCandidates" : "calleeCandidates";
      updateOp.$push = { [field]: candidate };
    }

    const updated = await TeamCallSignal.findOneAndUpdate(
      { callId },
      updateOp,
      { new: true }
    ).lean();

    return NextResponse.json({
      success: true,
      call: updated ? { ...updated, _id: String(updated._id) } : null,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}
