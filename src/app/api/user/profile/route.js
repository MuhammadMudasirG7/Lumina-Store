import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get("email")?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ success: false, error: "Email required" }, { status: 400 });
    }

    await connectDB();
    const user = await User.findOne({ email }).select("-password -resetCode -resetCodeExpiry").lean();
    if (!user) {
      return NextResponse.json({ success: false, error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      user: { ...user, id: String(user._id) },
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const body = await request.json();
    const email = body.email?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ success: false, error: "Email required" }, { status: 400 });
    }

    await connectDB();
    const user = await User.findOne({ email });
    if (!user) {
      return NextResponse.json({ success: false, error: "User not found" }, { status: 404 });
    }

    if (body.name) {
      user.name = body.name.trim();
    }
    if (typeof body.avatar === "string") {
      user.avatar = body.avatar;
    }
    if (body.savedProfile) {
      user.savedProfile = {
        ...(user.savedProfile?.toObject ? user.savedProfile.toObject() : user.savedProfile || {}),
        ...body.savedProfile,
      };
    }

    if (body.newPassword) {
      if (user.provider === "credentials") {
        if (!body.currentPassword) {
          return NextResponse.json(
            { success: false, error: "Please enter your current password." },
            { status: 400 }
          );
        }
        const isMatch = await bcrypt.compare(body.currentPassword, user.password);
        if (!isMatch) {
          return NextResponse.json(
            { success: false, error: "Current password is incorrect." },
            { status: 400 }
          );
        }
      }
      user.password = await bcrypt.hash(body.newPassword, 10);
    }

    await user.save();

    const cleanUser = user.toObject();
    delete cleanUser.password;

    return NextResponse.json({
      success: true,
      user: { ...cleanUser, id: String(cleanUser._id) },
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
