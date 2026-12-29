import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";
import Product from "@/models/Product";
import AdminNotification from "@/models/AdminNotification";

export async function GET() {
  try {
    await connectDB();
    const orders = await Order.find({}).sort({ createdAt: -1 }).lean();
    return NextResponse.json({
      success: true,
      orders: orders.map((o) => ({ ...o, _id: String(o._id) })),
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
    const body = await request.json();

    const orderId =
      body.id || `LUM-${Math.floor(10000 + Math.random() * 90000)}`;

    const created = await Order.create({
      ...body,
      id: orderId,
      status: body.status || "Order Placed",
      date:
        body.date ||
        new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
    });

    // Deduct stock for ordered items
    if (Array.isArray(body.items)) {
      for (const item of body.items) {
        const pid = item.productId || item.id;
        const qty = Number(item.qty ?? item.quantity ?? 1);
        if (pid && qty > 0) {
          await Product.updateOne(
            { id: String(pid), stock: { $gte: qty } },
            { $inc: { stock: -qty } }
          ).catch(() => {});
        }
      }
    }

    // Create real-time admin notification
    try {
      await AdminNotification.create({
        type: "order",
        title: `New Order #${created.id}`,
        message: `${created.customer} placed an order ($${Number(
          created.total ?? 0
        ).toFixed(2)}) via ${created.payment || "Checkout"}.`,
        actorName: created.customer || "Customer",
        actorEmail: created.email || "",
        ownerOnly: false,
        link: "/admin/orders",
        readBy: [],
      });
    } catch {}

    return NextResponse.json(
      {
        success: true,
        order: { ...created.toObject(), _id: String(created._id) },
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
    await connectDB();
    const { id, status } = await request.json();
    if (!id || !status) {
      return NextResponse.json(
        { success: false, error: "Order ID and status are required." },
        { status: 400 }
      );
    }

    const updated = await Order.findOneAndUpdate(
      { id: String(id) },
      { $set: { status } },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Order not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      order: { ...updated, _id: String(updated._id) },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}
