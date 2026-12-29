"use client";

import { useState, useEffect, useCallback } from "react";
import { X, Upload, Check, Sparkles, Palette } from "lucide-react";
import { useStore } from "@/context/StoreContext";

const VARIANT_PALETTES = [
  { name: "Original", hex: "#0f172a", targetRgb: null },
  { name: "Cobalt Blue", hex: "#2563eb", targetRgb: [37, 99, 235] },
  { name: "Crimson Red", hex: "#dc2626", targetRgb: [220, 38, 38] },
  { name: "Emerald Olive", hex: "#059669", targetRgb: [5, 150, 105] },
];

function compressBase64Image(base64Str, maxDim = 768) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const width = Math.round(img.width * scale);
      const height = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.88));
    };
    img.onerror = () => resolve(base64Str);
    img.src = base64Str;
  });
}

function isSkinPixel(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return (
    r > 85 &&
    g > 40 &&
    b > 20 &&
    max - min > 15 &&
    Math.abs(r - g) > 12 &&
    r > g &&
    r > b
  );
}

function smartRecolorGarment(baseImageSrc, targetRgb) {
  return new Promise((resolve) => {
    if (!targetRgb) {
      resolve(baseImageSrc);
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const maxDim = 720;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;

        const cornerSamples = [
          0,
          (width - 1) * 4,
          (height - 1) * width * 4,
          ((height - 1) * width + (width - 1)) * 4,
        ];
        let bgR = 0,
          bgG = 0,
          bgB = 0;
        cornerSamples.forEach((idx) => {
          bgR += data[idx];
          bgG += data[idx + 1];
          bgB += data[idx + 2];
        });
        bgR /= 4;
        bgG /= 4;
        bgB /= 4;

        const [tr, tg, tb] = targetRgb;

        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            if (isSkinPixel(r, g, b)) continue;

            const distToCornerBg = Math.hypot(r - bgR, g - bgG, b - bgB);
            const isEdgeMargin = x < width * 0.08 || x > width * 0.92;
            if (isEdgeMargin && distToCornerBg < 45) continue;

            const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            const sat = max === 0 ? 0 : (max - min) / max;

            if (lum < 0.14) continue;

            const isNeutralFabric = sat < 0.22 && lum >= 0.45 && lum <= 0.97;
            if (!isNeutralFabric && distToCornerBg < 32) continue;

            const shade = Math.pow(lum, 1.15);
            data[i] = Math.min(255, Math.round(tr * shade * 1.08));
            data[i + 1] = Math.min(255, Math.round(tg * shade * 1.08));
            data[i + 2] = Math.min(255, Math.round(tb * shade * 1.08));
          }
        }

        ctx.putImageData(imageData, 0, 0);
        resolve(canvas.toDataURL("image/jpeg", 0.88));
      } catch {
        resolve(baseImageSrc);
      }
    };
    img.onerror = () => resolve(baseImageSrc);
    img.src = baseImageSrc;
  });
}

export default function AddProductModal({ isOpen, onClose }) {
  const { addProduct } = useStore();

  const [title, setTitle] = useState("Lumina Essential Oxford Shirt");
  const [category, setCategory] = useState("Streetwear");
  const [sku, setSku] = useState("LUM-STR-092");
  const [description, setDescription] = useState(
    "Tailored heavyweight cotton shirt with breathable weave, hidden placket, and structured collar."
  );
  const [price, setPrice] = useState("95");
  const [comparePrice, setComparePrice] = useState("120");
  const [stock, setStock] = useState("150");
  const [baseImage, setBaseImage] = useState(
    "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80"
  );
  const [generatedVariants, setGeneratedVariants] = useState([]);
  const [activePreviewIdx, setActivePreviewIdx] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiStatus, setAiStatus] = useState("");

  const buildFourColorVariants = useCallback(async (sourceImg) => {
    setIsGenerating(true);
    setAiStatus("Generating 4 Colorways...");

    const variants = await Promise.all(
      VARIANT_PALETTES.map(async (palette) => {
        const recolored = await smartRecolorGarment(
          sourceImg,
          palette.targetRgb
        );
        return {
          name: palette.name,
          hex: palette.hex,
          image: recolored,
          filterCss: "none",
        };
      })
    );

    setGeneratedVariants(variants);
    setActivePreviewIdx(sourceImg.startsWith("data:") ? 1 : 0);
    setAiStatus("4 Color Editions Ready");
    setIsGenerating(false);
  }, []);

  useEffect(() => {
    if (isOpen && baseImage) {
      buildFourColorVariants(baseImage);
    }
  }, [isOpen, baseImage, buildFourColorVariants]);

  if (!isOpen) return null;

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === "string") {
        const compressed = await compressBase64Image(reader.result, 768);
        setBaseImage(compressed);
      }
    };
    reader.readAsDataURL(file);
  };

  const marginPercent =
    Number(price) > 0
      ? Math.round(((Number(price) - 32) / Number(price)) * 100)
      : 0;

  const handlePublish = async (e) => {
    e.preventDefault();
    const slug = `${title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}-${Math.floor(100 + Math.random() * 900)}`;

    const variantsToSave =
      generatedVariants.length > 0
        ? generatedVariants
        : [
            {
              name: "Original",
              hex: "#0f172a",
              image: baseImage,
              filterCss: "none",
            },
          ];

    await addProduct({
      id: slug,
      sku,
      badge: "NEW DROP",
      name: title,
      subtitle: `${category} • 4 Color Editions`,
      category,
      price: Number(price) || 95,
      compareAtPrice: Number(comparePrice) || null,
      rating: 5.0,
      reviews: 1,
      stock: Number(stock) || 50,
      inStock: true,
      limited: true,
      colors: variantsToSave,
      sizes: ["S", "M", "L", "XL"],
      image: variantsToSave[0].image,
      gallery: variantsToSave.map((v) => v.image),
      description,
      highlights: [
        "Available in 4 Auto-Curated Colorways",
        "Natural Fabric Texture & Fit",
        "2-Year Lumina Studio Warranty",
      ],
    });

    onClose();
  };

  const activeVariant = generatedVariants[activePreviewIdx];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
      />

      <div className="relative z-10 max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5 sm:px-8">
          <div>
            <h2 className="text-lg font-extrabold text-slate-950">
              Add New Product // 4-Color Studio Generator
            </h2>
            <p className="text-xs text-slate-500">
              Upload any product photo—4 color variants are automatically
              generated with skin & background protection.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handlePublish} className="p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-6">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Basic Information
                </h3>
                <div className="mt-3 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Product Title
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                      >
                        <option value="Streetwear">Streetwear</option>
                        <option value="Accessories">Accessories</option>
                        <option value="Tech & Audio">Tech & Audio</option>
                        <option value="Outerwear">Outerwear</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        SKU Code
                      </label>
                      <input
                        type="text"
                        required
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Description
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed outline-none focus:border-blue-600 focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Pricing & Stock
                  </h3>
                  <span className="text-xs font-bold text-emerald-600">
                    {marginPercent}% Est. Margin
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Price ($)
                    </label>
                    <input
                      type="number"
                      required
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold outline-none focus:border-blue-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Compare ($)
                    </label>
                    <input
                      type="number"
                      value={comparePrice}
                      onChange={(e) => setComparePrice(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Stock
                    </label>
                    <input
                      type="number"
                      required
                      value={stock}
                      onChange={(e) => setStock(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold outline-none focus:border-blue-600 focus:bg-white"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-5 lg:col-span-6">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Upload Product Image
                  </h3>
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-600">
                    <Sparkles className="h-3 w-3" />
                    {aiStatus || "4 Colors Auto-Generated"}
                  </span>
                </div>

                <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-3">
                  <div className="relative h-48 overflow-hidden rounded-xl bg-white">
                    <img
                      src={activeVariant?.image || baseImage}
                      alt="Color Variant Preview"
                      className="h-full w-full object-cover transition-all duration-300"
                    />
                    {activeVariant && (
                      <span className="absolute bottom-2.5 left-2.5 rounded-lg bg-slate-950/80 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                        Preview: {activeVariant.name}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-100">
                      <Upload className="h-3.5 w-3.5 text-blue-600" />
                      <span>Upload File</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="text"
                      value={baseImage.startsWith("data:") ? "" : baseImage}
                      onChange={(e) => setBaseImage(e.target.value)}
                      placeholder="Or paste image URL..."
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-900">
                  <Palette className="h-3.5 w-3.5 text-blue-600" />
                  <span>Generated Color Variants (Click to Preview)</span>
                </h3>

                {isGenerating ? (
                  <p className="mt-3 text-xs text-slate-500">
                    Generating 4 color editions...
                  </p>
                ) : (
                  <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {generatedVariants.map((variant, idx) => (
                      <button
                        key={variant.name}
                        type="button"
                        onClick={() => setActivePreviewIdx(idx)}
                        className={`overflow-hidden rounded-xl border-2 bg-white p-1.5 text-left transition ${
                          activePreviewIdx === idx
                            ? "border-blue-600 shadow-sm"
                            : "border-slate-200 opacity-80 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={variant.image}
                          alt={variant.name}
                          className="h-14 w-full rounded-lg object-cover"
                        />
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: variant.hex }}
                          />
                          <span className="truncate text-[11px] font-bold text-slate-800">
                            {variant.name.split(" ")[0]}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-8 flex items-center justify-end gap-3 border-t border-slate-200 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isGenerating}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              <span>Publish Product with 4 Colors</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}