import mongoose from "mongoose";

const ProductSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    sku: { type: String, required: true },
    badge: { type: String, default: "" },
    name: { type: String, required: true },
    subtitle: { type: String, default: "" },
    category: { type: String, required: true },
    price: { type: Number, required: true },
    compareAtPrice: { type: Number, default: null },
    rating: { type: Number, default: 5.0 },
    reviews: { type: Number, default: 1 },
    stock: { type: Number, default: 50 },
    inStock: { type: Boolean, default: true },
    limited: { type: Boolean, default: false },
    colors: [
      {
        name: String,
        hex: String,
        image: String,
        filterCss: String,
      },
    ],
    sizes: [String],
    image: [String],
    gallery: [String],
    description: { type: String, default: "" },
    highlights: [String],
  },
  { timestamps: true }
);

export default mongoose.models.Product ||
  mongoose.model("Product", ProductSchema);
