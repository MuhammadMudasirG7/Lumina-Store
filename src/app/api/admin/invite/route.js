import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { connectDB } from "@/lib/mongodb";
import Admin from "@/models/Admin";

function getEnvOwnerEmail() {
  return (process.env.ADMIN_EMAIL || "admin@lumina-curated.com")
    .trim()
    .toLowerCase();
}

export async function POST(request) {
  try {
    const { name, email, role = "Fulfillment Manager" } = await request.json();
    const cleanEmail = String(email || "").trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.includes("@")) {
      return NextResponse.json(
        { success: false, error: "Enter a valid staff email address." },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await Admin.findOne({ email: cleanEmail });
    if (existing) {
      return NextResponse.json(
        {
          success: false,
          error:
            existing.status === "inactive"
              ? "This member is in your Inactive list below — click Re-Activate to generate new credentials."
              : "This email already has active admin access.",
        },
        { status: 409 }
      );
    }

    const tempPassword = `Lumina@${crypto.randomInt(1000, 9999)}`;
    const displayName =
      name?.trim() ||
      cleanEmail
        .split("@")[0]
        .replace(/[._-]/g, " ")
        .replace(/\b\w/g, (l) => l.toUpperCase());

    const created = await Admin.create({
      name: displayName,
      email: cleanEmail,
      password: tempPassword,
      role,
      status: "active",
    });

    return NextResponse.json({
      success: true,
      member: {
        id: String(created._id),
        name: created.name,
        email: created.email,
        role: created.role,
        status: "Active",
        isOwner: false,
      },
      credentials: {
        email: created.email,
        tempPassword,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

// Toggle Status: Deactivate (clears password & revokes login) OR Re-Activate (generates fresh password)
export async function PATCH(request) {
  try {
    const { email, action } = await request.json();
    const cleanEmail = String(email || "").trim().toLowerCase();

    if (!cleanEmail) {
      return NextResponse.json(
        { success: false, error: "Email is required." },
        { status: 400 }
      );
    }

    if (cleanEmail === getEnvOwnerEmail()) {
      return NextResponse.json(
        {
          success: false,
          error: "Primary .env System Owner cannot be deactivated.",
        },
        { status: 403 }
      );
    }

    await connectDB();
    const member = await Admin.findOne({ email: cleanEmail });
    if (!member) {
      return NextResponse.json(
        { success: false, error: "Team member not found." },
        { status: 404 }
      );
    }

    if (action === "deactivate") {
      member.status = "inactive";
      member.password = ""; // Wipe credentials so login is impossible
      await member.save();

      return NextResponse.json({
        success: true,
        member: {
          id: String(member._id),
          name: member.name,
          email: member.email,
          role: member.role,
          avatar: member.avatar || "",
          status: "Inactive",
          isOwner: false,
        },
      });
    }

    if (action === "reactivate") {
      const freshPassword = `Lumina@${crypto.randomInt(1000, 9999)}`;
      member.status = "active";
      member.password = freshPassword;
      await member.save();

      return NextResponse.json({
        success: true,
        member: {
          id: String(member._id),
          name: member.name,
          email: member.email,
          role: member.role,
          avatar: member.avatar || "",
          status: "Active",
          isOwner: false,
        },
        credentials: {
          email: member.email,
          tempPassword: freshPassword,
        },
      });
    }

    return NextResponse.json(
      { success: false, error: "Invalid action." },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
