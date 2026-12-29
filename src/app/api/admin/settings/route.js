import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import StoreSettings from "@/models/StoreSettings";
import Admin from "@/models/Admin";

function getEnvOwnerEmail() {
  return (process.env.ADMIN_EMAIL || "admin@lumina-curated.com")
    .trim()
    .toLowerCase();
}

export async function GET() {
  try {
    await connectDB();
    let settings = await StoreSettings.findOne({ key: "primary" }).lean();

    if (!settings) {
      const created = await StoreSettings.create({ key: "primary" });
      settings = created.toObject();
    }

    const admins = await Admin.find({})
      .select("-password")
      .sort({ createdAt: 1 })
      .lean();

    const ownerEmail = getEnvOwnerEmail();

    return NextResponse.json({
      success: true,
      settings: { ...settings, _id: String(settings._id) },
      team: admins.map((a) => ({
        id: String(a._id),
        name: a.name,
        email: a.email,
        role: a.role || "Fulfillment Manager",
        avatar: a.avatar || "",
        status: a.status === "inactive" ? "Inactive" : "Active",
        isOwner: a.email.toLowerCase() === ownerEmail,
        updatedAt: a.updatedAt,
      })),
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const body = await request.json();
    await connectDB();

    const { _id, __v, createdAt, updatedAt, key, ...updates } = body;

    const updated = await StoreSettings.findOneAndUpdate(
      { key: "primary" },
      { $set: { key: "primary", ...updates } },
      { upsert: true, new: true }
    ).lean();

    return NextResponse.json({
      success: true,
      settings: { ...updated, _id: String(updated._id) },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}
