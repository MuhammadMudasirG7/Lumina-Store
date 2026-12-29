import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    avatar: { type: String, default: "" },
    provider: { type: String, default: "credentials" },
    points: { type: Number, default: 100 },
    cart: { type: Array, default: [] },
    wishlist: { type: Array, default: [] },
    savedProfile: {
      fullName: { type: String, default: "" },
      dialCode: { type: String, default: "+92" },
      phoneLocal: { type: String, default: "" },
      country: { type: String, default: "PK" },
      address: { type: String, default: "" },
      city: { type: String, default: "" },
      postalCode: { type: String, default: "" },
      deliveryNote: { type: String, default: "" },
      preferredPayment: { type: String, default: "card" },
      stripeCustomerId: { type: String, default: "" },
      stripePaymentMethodId: { type: String, default: "" },
      cardBrand: { type: String, default: "" },
      cardLast4: { type: String, default: "" },
      cardExpiry: { type: String, default: "" },
    },
    resetCode: { type: String, default: null },
    resetCodeExpiry: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", UserSchema);
