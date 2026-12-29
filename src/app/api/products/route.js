import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Product from "@/models/Product";
import Admin from "@/models/Admin";
import AdminNotification from "@/models/AdminNotification";
import { PRODUCTS } from "@/data/products";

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

async function notifyOwnerOfStaffProductAction({
  type,
  actionVerb,
  productName,
  sku,
}) {
  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(COOKIE_NAME)?.value;
    if (!rawCookie) return;

    const envOwnerEmail = getEnvOwnerEmail();
    const decoded = decodeURIComponent(rawCookie).trim().toLowerCase();
    if (!decoded.includes("@") || decoded === envOwnerEmail) return;

    const staff = await Admin.findOne({ email: decoded }).lean();
    if (!staff || staff.role === "System Administrator") return;

    await AdminNotification.create({
      type,
      title: `Staff ${actionVerb} Product`,
      message: `${staff.name} (${staff.role}) ${actionVerb.toLowerCase()} "${productName}"${
        sku ? ` [${sku}]` : ""
      }.`,
      actorName: staff.name,
      actorEmail: staff.email,
      ownerOnly: true,
      link: "/admin/products",
      readBy: [staff.email],
    });
  } catch {}
}

function buildIdFilter(id) {
  const cleanId = String(id || "").trim();
  const conditions = [{ id: cleanId }];
  if (mongoose.Types.ObjectId.isValid(cleanId)) {
    conditions.push({ _id: new mongoose.Types.ObjectId(cleanId) });
  }
  return { $or: conditions };
}

function normalizeProductMedia(body) {
  const galleryList = Array.isArray(body.gallery)
    ? body.gallery.map((x) => String(x || "").trim()).filter(Boolean)
    : [];

  const primaryStr = Array.isArray(body.image)
    ? String(body.image[0] || "").trim()
    : String(body.image || "").trim();

  const finalGallery =
    galleryList.length > 0 ? galleryList : primaryStr ? [primaryStr] : [];

  return {
    ...body,
    image: finalGallery[0] || primaryStr || "",
    gallery: finalGallery,
  };
}

export async function GET() {
  try {
    await connectDB();
    const count = await Product.countDocuments();

    if (count === 0) {
      await Product.insertMany(PRODUCTS);
    }

    const products = await Product.find({}).sort({ createdAt: -1 }).lean();
    return NextResponse.json({
      success: true,
      products: products.map((p) => ({
        ...p,
        _id: String(p._id),
        image: Array.isArray(p.image) ? p.image[0] || "" : p.image || "",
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
    await connectDB();
    const body = normalizeProductMedia(await request.json());
    const created = await Product.create(body);

    await notifyOwnerOfStaffProductAction({
      type: "product_add",
      actionVerb: "Added",
      productName: created.name,
      sku: created.sku,
    });

    return NextResponse.json(
      {
        success: true,
        product: { ...created.toObject(), _id: String(created._id) },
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

export async function PUT(request) {
  try {
    await connectDB();
    const rawBody = await request.json();
    const { _id, __v, createdAt, updatedAt, id, ...rest } = rawBody;

    const targetId = id || _id;
    if (!targetId) {
      return NextResponse.json(
        { success: false, error: "Product ID is required" },
        { status: 400 }
      );
    }

    const updates = normalizeProductMedia(rest);

    const updated = await Product.findOneAndUpdate(
      buildIdFilter(targetId),
      { $set: updates },
      { new: true, strict: false }
    ).lean();

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Product not found" },
        { status: 404 }
      );
    }

    await notifyOwnerOfStaffProductAction({
      type: "product_update",
      actionVerb: "Updated",
      productName: updated.name,
      sku: updated.sku,
    });

    return NextResponse.json({
      success: true,
      product: {
        ...updated,
        _id: String(updated._id),
        image: Array.isArray(updated.image)
          ? updated.image[0] || ""
          : updated.image || "",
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
    await connectDB();
    const { id, stock, price } = await request.json();
    const update = {};
    if (typeof stock === "number") update.stock = stock;
    if (typeof price === "number") update.price = price;

    const updated = await Product.findOneAndUpdate(
      buildIdFilter(id),
      { $set: update },
      { new: true }
    ).lean();

    if (updated) {
      await notifyOwnerOfStaffProductAction({
        type: "product_update",
        actionVerb: "Updated",
        productName: updated.name,
        sku: updated.sku,
      });
    }

    return NextResponse.json({ success: true, product: updated });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}

export async function DELETE(request) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    const existing = await Product.findOne(buildIdFilter(id)).lean();
    await Product.deleteOne(buildIdFilter(id));

    if (existing) {
      await notifyOwnerOfStaffProductAction({
        type: "product_delete",
        actionVerb: "Deleted",
        productName: existing.name,
        sku: existing.sku,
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
