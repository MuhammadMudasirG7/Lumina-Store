import mongoose from "mongoose";

const StoreSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "primary", unique: true },
    storeName: { type: String, default: "Lumina // Curated" },
    supportEmail: { type: String, default: "muhammadmudasirg7@gmail.com" },
    currency: { type: String, default: "USD ($) - United States Dollar" },
    timezone: { type: String, default: "PKT (+05:00) / UTC -05:00" },
    description: {
      type: String,
      default: "Curated apparel, accessories, and essentials.",
    },
    autoTax: { type: Boolean, default: true },
    warehouse: { type: String, default: "Warehouse 1 - New York, NY" },
    taxRatePct: { type: Number, default: 8 },
    intlShipping: { type: Boolean, default: true },
    freeShippingThreshold: { type: Number, default: 150 },
    shippingFlatFee: { type: Number, default: 15 },
    inventoryLock: { type: Boolean, default: true },
    autoFulfillment: { type: Boolean, default: true },
    liveOrderStream: { type: Boolean, default: true },
    twoFactor: { type: Boolean, default: false },
    sessionTimeout: { type: String, default: "60 Minutes (Recommended)" },
    enableCards: { type: Boolean, default: true },
    enableApplePay: { type: Boolean, default: true },
    enablePayPal: { type: Boolean, default: true },
    enableCod: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.StoreSettings ||
  mongoose.model("StoreSettings", StoreSettingsSchema);
