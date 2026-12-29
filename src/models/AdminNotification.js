import mongoose from "mongoose";

const AdminNotificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["order", "product_add", "product_update", "product_delete"],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    actorName: { type: String, default: "Customer" },
    actorEmail: { type: String, default: "" },
    ownerOnly: { type: Boolean, default: false },
    link: { type: String, default: "/admin/orders" },
    readBy: { type: [String], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.AdminNotification ||
  mongoose.model("AdminNotification", AdminNotificationSchema);
