import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/mongodb";
import Admin from "@/models/Admin";

const COOKIE_NAME = "lumina_admin_session";

function getEnvOwnerCredentials() {
  const email = (
    process.env.ADMIN_EMAIL ||
    process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
    "admin@lumina-curated.com"
  )
    .trim()
    .toLowerCase();

  const password = (
    process.env.ADMIN_PASSWORD ||
    process.env.NEXT_PUBLIC_ADMIN_PASSWORD ||
    "Admin@1234"
  ).trim();

  return { email, password };
}

async function ensurePrimaryOwner() {
  const { email: ownerEmail, password: ownerPass } = getEnvOwnerCredentials();
  let owner = await Admin.findOne({ email: ownerEmail });

  if (!owner) {
    owner = await Admin.create({
      name: "Muhammad Mudasir",
      email: ownerEmail,
      password: ownerPass,
      role: "System Administrator",
      status: "active",
    });
  } else {
    let changed = false;
    if (owner.status !== "active") {
      owner.status = "active";
      changed = true;
    }
    if (!owner.password) {
      owner.password = ownerPass;
      changed = true;
    }
    if (changed) await owner.save();
  }
  return owner;
}

function checkIsOwner(adminDoc, envOwnerEmail) {
  if (!adminDoc) return false;
  const emailMatch = adminDoc.email?.trim().toLowerCase() === envOwnerEmail;
  const isSystemAdminRole = adminDoc.role === "System Administrator";
  return emailMatch || isSystemAdminRole;
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(COOKIE_NAME)?.value;
    if (!rawCookie) {
      return NextResponse.json({ success: false }, { status: 401 });
    }

    await connectDB();
    const owner = await ensurePrimaryOwner();
    const { email: envOwnerEmail } = getEnvOwnerCredentials();

    const decoded = decodeURIComponent(rawCookie).trim().toLowerCase();
    const lookupEmail = decoded.includes("@") ? decoded : owner.email;

    const admin = await Admin.findOne({ email: lookupEmail })
      .select("-password")
      .lean();

    if (!admin || admin.status === "inactive") {
      return NextResponse.json(
        { success: false, revoked: true },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      admin: {
        ...admin,
        _id: String(admin._id),
        isOwner: checkIsOwner(admin, envOwnerEmail),
      },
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
    const { email, password } = await request.json();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPass = String(password || "").trim();

    await connectDB();
    await ensurePrimaryOwner();
    const { email: envOwnerEmail, password: envOwnerPass } =
      getEnvOwnerCredentials();

    const isEnvOwnerLogin =
      cleanEmail === envOwnerEmail && cleanPass === envOwnerPass;

    let admin = await Admin.findOne({ email: cleanEmail });

    if (isEnvOwnerLogin) {
      if (!admin) {
        admin = await Admin.create({
          name: "Muhammad Mudasir",
          email: envOwnerEmail,
          password: envOwnerPass,
          role: "System Administrator",
          status: "active",
        });
      } else {
        admin.status = "active";
        admin.password = envOwnerPass;
        admin.role = "System Administrator";
        await admin.save();
      }
    } else {
      if (!admin || admin.status === "inactive" || !admin.password) {
        return NextResponse.json(
          {
            success: false,
            error:
              admin?.status === "inactive"
                ? "Your admin access is currently inactive. Ask the System Owner to re-activate your account."
                : "Invalid administrator email or password.",
          },
          { status: 401 }
        );
      }

      if (admin.password !== cleanPass) {
        return NextResponse.json(
          { success: false, error: "Invalid administrator email or password." },
          { status: 401 }
        );
      }
    }

    const res = NextResponse.json({
      success: true,
      admin: {
        id: String(admin._id),
        name: admin.name,
        email: admin.email,
        role: admin.role,
        avatar: admin.avatar || "",
        isOwner: checkIsOwner(admin, envOwnerEmail),
      },
    });

    res.cookies.set(COOKIE_NAME, encodeURIComponent(admin.email), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(COOKIE_NAME)?.value;
    if (!rawCookie) {
      return NextResponse.json(
        { success: false, error: "Not authenticated" },
        { status: 401 }
      );
    }

    const body = await request.json();
    await connectDB();
    const owner = await ensurePrimaryOwner();

    const { email: envOwnerEmail } = getEnvOwnerCredentials();
    const decoded = decodeURIComponent(rawCookie).trim().toLowerCase();
    const lookupEmail = decoded.includes("@") ? decoded : owner.email;

    const updates = {};
    if (body.name) updates.name = String(body.name).trim();
    if (typeof body.avatar === "string") updates.avatar = body.avatar;
    if (body.newPassword && body.newPassword.length >= 6) {
      updates.password = body.newPassword;
    }

    const updated = await Admin.findOneAndUpdate(
      { email: lookupEmail },
      { $set: updates },
      { new: true, strict: false }
    )
      .select("-password")
      .lean();

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Admin record not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      admin: {
        ...updated,
        _id: String(updated._id),
        isOwner: checkIsOwner(updated, envOwnerEmail),
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    path: "/",
    maxAge: 0,
  });
  return res;
}
