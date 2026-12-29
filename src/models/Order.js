import mongoose from "mongoose";

const OrderSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    customer: { type: String, required: true },
    email: { type: String, default: "guest@lumina.com" },
    phone: { type: String, required: true, default: "" },
    deliveryNote: { type: String, default: "" },
    date: { type: String, required: true },
    status: {
      type: String,
      enum: [
        "Order Placed",
        "Preparing Shipment",
        "Out for Delivery",
        "Delivered",
      ],
      default: "Order Placed",
    },
    payment: { type: String, default: "Card" },
    address: { type: String, default: "" },
    total: { type: Number, required: true },
    items: [
      {
        productId: String,
        name: String,
        variant: String,
        qty: Number,
        price: Number,
        image: String,
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.models.Order || mongoose.model("Order", OrderSchema);
