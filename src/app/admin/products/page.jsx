"use client";

import { useState } from "react";
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  X,
  Upload,
  CheckCircle2,
  ImageIcon,
  Tag,
  Sparkles,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import AdminSidebar from "@/components/AdminSidebar";

const CATEGORIES = ["Tech & Audio", "Streetwear", "Accessories", "Outerwear"];
const BADGES = ["NEW DROP", "BESTSELLER", "LIMITED", "ARCHIVE", ""];

const CURRENCY_RATES = {
  USD: 1,
  PKR: 278,
  EUR: 0.92,
};

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80";

function getPrimaryImage(product) {
  if (Array.isArray(product?.image) && product.image.length > 0) {
    return product.image[0];
  }
  if (typeof product?.image === "string" && product.image.trim()) {
    return product.image;
  }
  if (Array.isArray(product?.gallery) && product.gallery.length > 0) {
    return product.gallery[0];
  }
  return "";
}

function compressImageFile(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxWidth = 850;
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => resolve(String(event.target?.result || ""));
      img.src = String(event.target?.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export default function AdminProductsPage() {
  const {
    products,
    addProduct,
    formatPrice,
    currencyCode = "USD",
    currencySymbol = "$",
    showToast,
  } = useStore();

  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [page, setPage] = useState(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [saving, setSaving] = useState(false);
  const [activeSlot, setActiveSlot] = useState(0);

  const [form, setForm] = useState({
    name: "",
    subtitle: "4 Gallery Views",
    category: "Streetwear",
    price: "",
    compareAtPrice: "",
    stock: "50",
    sku: "",
    badge: "NEW DROP",
    gallery: ["", "", "", ""],
    description: "",
  });

  const activeRate = CURRENCY_RATES[currencyCode] || 1;
  const pageSize = 6;

  const filteredProducts = products.filter((p) => {
    if (catFilter !== "All" && p.category !== catFilter) return false;
    if (
      query.trim() &&
      !p.name?.toLowerCase().includes(query.toLowerCase()) &&
      !p.sku?.toLowerCase().includes(query.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const openAddModal = () => {
    setEditingProduct(null);
    setActiveSlot(0);
    setForm({
      name: "",
      subtitle: "4 Gallery Views",
      category: "Streetwear",
      price: "",
      compareAtPrice: "",
      stock: "50",
      sku: `LUM-${Math.floor(100 + Math.random() * 900)}`,
      badge: "NEW DROP",
      gallery: ["", "", "", ""],
      description: "",
    });
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setActiveSlot(0);

    const convertedPrice =
      product.price != null
        ? Number(
            (Number(product.price) * activeRate).toFixed(
              currencyCode === "PKR" ? 0 : 2
            )
          )
        : "";
    const convertedCompare =
      product.compareAtPrice != null
        ? Number(
            (Number(product.compareAtPrice) * activeRate).toFixed(
              currencyCode === "PKR" ? 0 : 2
            )
          )
        : "";

    const primaryImg = getPrimaryImage(product);
    const existingGallery =
      Array.isArray(product.gallery) && product.gallery.length > 0
        ? product.gallery
        : Array.isArray(product.image) && product.image.length > 0
        ? product.image
        : primaryImg
        ? [primaryImg]
        : [];

    setForm({
      name: product.name || "",
      subtitle: product.subtitle || "4 Gallery Views",
      category: product.category || "Streetwear",
      price: String(convertedPrice),
      compareAtPrice: convertedCompare !== "" ? String(convertedCompare) : "",
      stock: String(product.stock ?? 0),
      sku: product.sku || "",
      badge: product.badge || "",
      gallery: [
        existingGallery[0] || "",
        existingGallery[1] || "",
        existingGallery[2] || "",
        existingGallery[3] || "",
      ],
      description: product.description || "",
    });
    setIsModalOpen(true);
  };

  const handleSlotImageUpload = async (slotIndex, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressedDataUrl = await compressImageFile(file);
    setForm((prev) => {
      const nextGallery = [...prev.gallery];
      nextGallery[slotIndex] = compressedDataUrl;
      return { ...prev, gallery: nextGallery };
    });
    setActiveSlot(slotIndex);
    e.target.value = "";
  };

  const handleSlotUrlChange = (slotIndex, url) => {
    setForm((prev) => {
      const nextGallery = [...prev.gallery];
      nextGallery[slotIndex] = url;
      return { ...prev, gallery: nextGallery };
    });
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSaving(true);

    const enteredPrice = Number(form.price || 0);
    const baseUsdPrice = Number((enteredPrice / activeRate).toFixed(2));

    const enteredCompare = form.compareAtPrice
      ? Number(form.compareAtPrice)
      : null;
    const baseUsdCompare =
      enteredCompare != null
        ? Number((enteredCompare / activeRate).toFixed(2))
        : null;

    const cleanGallery = form.gallery
      .map((img) => String(img || "").trim())
      .filter(Boolean);

    const finalGallery =
      cleanGallery.length > 0 ? cleanGallery : [FALLBACK_IMAGE];

    const payload = {
      id: editingProduct?.id || editingProduct?._id || `prod-${Date.now()}`,
      name: form.name,
      subtitle: form.subtitle || "4 Gallery Views",
      category: form.category,
      price: baseUsdPrice,
      compareAtPrice: baseUsdCompare,
      stock: Number(form.stock || 0),
      inStock: Number(form.stock || 0) > 0,
      sku: form.sku || `LUM-${Math.floor(100 + Math.random() * 900)}`,
      badge: form.badge,
      image: finalGallery[0],
      gallery: finalGallery,
      description: form.description,
      sizes: ["S", "M", "L", "XL"],
    };

    try {
      if (editingProduct) {
        const res = await fetch("/api/products", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          showToast?.(
            `${payload.name} updated with ${finalGallery.length} images!`,
            "success"
          );
          setIsModalOpen(false);
        } else {
          showToast?.(data.error || "Failed to update product.", "error");
        }
      } else {
        await addProduct(payload);
        setIsModalOpen(false);
      }
    } catch (err) {
      showToast?.(err?.message || "Error saving product.", "error");
    }

    setSaving(false);
  };

  const handleDeleteProduct = async (product) => {
    const id = product.id || product._id;
    try {
      const res = await fetch(`/api/products?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        showToast?.(`${product.name} deleted from catalog.`, "success");
      }
    } catch {}
  };

  const previewUsdPrice = Number(form.price || 0) / activeRate;
  const activePreviewImg =
    form.gallery[activeSlot]?.trim() ||
    form.gallery.find((u) => u && u.trim()) ||
    "";

  return (
    <div className="flex h-screen overflow-hidden bg-[#f4f6fa] text-slate-900">
      <AdminSidebar />

      <div className="min-w-0 flex-1 overflow-y-auto p-5 sm:p-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
                Products &amp; Inventory ({products.length})
              </h1>
              <p className="mt-0.5 text-xs text-slate-500">
                Manage catalog SKUs, 4-photo galleries, stock counts, and live
                pricing ({currencyCode}).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-64">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search product or SKU..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs shadow-2xs outline-none focus:border-blue-600"
                />
              </div>

              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/25 hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                <span>Add New Product</span>
              </button>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {["All", ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCatFilter(cat);
                  setPage(1);
                }}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  catFilter === cat
                    ? "bg-slate-950 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Products Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-6 py-3.5">Product</th>
                    <th className="px-6 py-3.5">SKU</th>
                    <th className="px-6 py-3.5">Category</th>
                    <th className="px-6 py-3.5">Price ({currencyCode})</th>
                    <th className="px-6 py-3.5">Stock</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedProducts.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-6 py-12 text-center text-xs font-semibold text-slate-400"
                      >
                        No products match your search or category filter.
                      </td>
                    </tr>
                  ) : (
                    paginatedProducts.map((product, idx) => {
                      const id = product.id || product._id || idx;
                      const stockVal = Number(product.stock ?? 0);
                      const thumbSrc = getPrimaryImage(product) || FALLBACK_IMAGE;

                      return (
                        <tr key={id} className="hover:bg-slate-50/70">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={thumbSrc}
                                alt={product.name}
                                className="h-11 w-11 rounded-xl bg-slate-100 object-cover"
                              />
                              <div>
                                <p className="font-bold text-slate-950">
                                  {product.name}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  {product.subtitle}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 font-mono text-slate-500">
                            {product.sku || "LUM-001"}
                          </td>
                          <td className="px-6 py-4 font-semibold text-slate-700">
                            {product.category}
                          </td>
                          <td className="px-6 py-4 font-extrabold text-slate-950">
                            {formatPrice(product.price)}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                stockVal > 5
                                  ? "bg-emerald-50 text-emerald-600"
                                  : stockVal > 0
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-red-50 text-red-600"
                              }`}
                            >
                              {stockVal} in stock
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(product)}
                                title="Edit product"
                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(product)}
                                title="Delete product"
                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-6 py-3.5 text-xs">
              <p className="text-slate-500">
                Showing{" "}
                <strong className="text-slate-900">
                  {filteredProducts.length === 0
                    ? 0
                    : (safePage - 1) * pageSize + 1}
                  –{Math.min(safePage * pageSize, filteredProducts.length)}
                </strong>{" "}
                of{" "}
                <strong className="text-slate-900">
                  {filteredProducts.length}
                </strong>{" "}
                products
              </p>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="mr-1 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  Prev
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setPage(num)}
                      className={`h-7 w-7 rounded-lg text-xs font-bold transition ${
                        safePage === num
                          ? "bg-slate-950 text-white"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {num}
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="ml-1 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add / Edit Product Modal with 4 Gallery Images */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setIsModalOpen(false)}
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
          />

          <div className="relative z-10 max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-950">
                  {editingProduct
                    ? "Edit Catalog Product"
                    : "Publish New Product"}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Upload up to 4 real product images • Active Currency:{" "}
                  <strong className="text-slate-900">
                    {currencyCode} ({currencySymbol.trim()})
                  </strong>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveProduct}
              className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12"
            >
              {/* Left Column: Live Preview + 4 Real Gallery Image Slots */}
              <div className="space-y-4 lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50">
                  <div className="relative aspect-square w-full bg-slate-100">
                    {activePreviewImg ? (
                      <img
                        src={activePreviewImg}
                        alt={form.name || "Product Preview"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
                        <ImageIcon className="h-9 w-9" />
                        <span className="text-xs font-bold">
                          Primary Product Preview
                        </span>
                      </div>
                    )}

                    {form.badge && (
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-slate-950/90 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
                        <Sparkles className="h-3 w-3 text-blue-400" />
                        {form.badge}
                      </span>
                    )}
                  </div>

                  {/* 4 Thumbnail Strip Preview */}
                  <div className="grid grid-cols-4 gap-2 border-t border-slate-200/70 bg-white p-2.5">
                    {form.gallery.map((imgUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveSlot(idx)}
                        className={`relative aspect-square overflow-hidden rounded-xl border-2 bg-slate-100 transition ${
                          activeSlot === idx
                            ? "border-blue-600 ring-2 ring-blue-600/20"
                            : "border-slate-200 hover:border-slate-400"
                        }`}
                      >
                        {imgUrl ? (
                          <img
                            src={imgUrl}
                            alt={`View ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-[10px] font-bold text-slate-400">
                            0{idx + 1}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5 border-t border-slate-100 bg-white p-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                      {form.category}
                    </p>
                    <p className="truncate text-sm font-extrabold text-slate-950">
                      {form.name || "Untitled Product"}
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-sm font-extrabold text-slate-950">
                        {formatPrice(previewUsdPrice)}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        {form.stock || 0} units
                      </span>
                    </div>
                  </div>
                </div>

                {/* 4 Gallery Image Upload / URL Inputs */}
                <div className="space-y-2 rounded-2xl border border-slate-200/80 bg-white p-3.5">
                  <p className="text-[11px] font-bold text-slate-700">
                    4 Product Gallery Images (Shown Below Main Photo)
                  </p>
                  {[0, 1, 2, 3].map((slotIdx) => (
                    <div key={slotIdx} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveSlot(slotIdx)}
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold ${
                          activeSlot === slotIdx
                            ? "bg-blue-600 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        0{slotIdx + 1}
                      </button>

                      <input
                        type="text"
                        value={form.gallery[slotIdx]}
                        onFocus={() => setActiveSlot(slotIdx)}
                        onChange={(e) =>
                          handleSlotUrlChange(slotIdx, e.target.value)
                        }
                        placeholder={
                          slotIdx === 0
                            ? "Main Image URL or Upload →"
                            : `Gallery Image #${slotIdx + 1} URL or Upload →`
                        }
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] outline-none focus:border-blue-600 focus:bg-white"
                      />

                      <label
                        title={`Upload image for slot ${slotIdx + 1}`}
                        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      >
                        <Upload className="h-3.5 w-3.5 text-blue-600" />
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleSlotImageUpload(slotIdx, e)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Product Specifications */}
              <div className="flex flex-col justify-between space-y-4 text-xs lg:col-span-7">
                <div className="space-y-4">
                  <div>
                    <label className="font-bold text-slate-700">
                      Product Title
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                      placeholder="e.g. Summer Velvet Embroidered Suit"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="font-bold text-slate-700">
                        Category
                      </label>
                      <select
                        value={form.category}
                        onChange={(e) =>
                          setForm({ ...form, category: e.target.value })
                        }
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold outline-none focus:border-blue-600 focus:bg-white"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700">
                        Subtitle / Edition
                      </label>
                      <input
                        type="text"
                        value={form.subtitle}
                        onChange={(e) =>
                          setForm({ ...form, subtitle: e.target.value })
                        }
                        placeholder="4 Gallery Views"
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-blue-600 focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* Dynamic Currency Pricing Inputs */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="font-bold text-slate-700">
                        Sale Price ({currencyCode} {currencySymbol.trim()})
                      </label>
                      <div className="relative mt-1.5">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-slate-400">
                          {currencySymbol.trim()}
                        </span>
                        <input
                          type="number"
                          step="any"
                          required
                          value={form.price}
                          onChange={(e) =>
                            setForm({ ...form, price: e.target.value })
                          }
                          placeholder={currencyCode === "PKR" ? "3400" : "95.00"}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm font-bold outline-none focus:border-blue-600 focus:bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700">
                        Compare-At ({currencyCode} {currencySymbol.trim()})
                      </label>
                      <div className="relative mt-1.5">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-slate-400">
                          {currencySymbol.trim()}
                        </span>
                        <input
                          type="number"
                          step="any"
                          value={form.compareAtPrice}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              compareAtPrice: e.target.value,
                            })
                          }
                          placeholder={
                            currencyCode === "PKR" ? "3600" : "120.00"
                          }
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm font-bold outline-none focus:border-blue-600 focus:bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="font-bold text-slate-700">
                        Stock Units
                      </label>
                      <input
                        type="number"
                        required
                        value={form.stock}
                        onChange={(e) =>
                          setForm({ ...form, stock: e.target.value })
                        }
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-bold outline-none focus:border-blue-600 focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700">
                        SKU Code
                      </label>
                      <input
                        type="text"
                        value={form.sku}
                        onChange={(e) =>
                          setForm({ ...form, sku: e.target.value })
                        }
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-xs outline-none focus:border-blue-600 focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="flex items-center gap-1 font-bold text-slate-700">
                        <Tag className="h-3 w-3 text-blue-600" />
                        <span>Badge</span>
                      </label>
                      <select
                        value={form.badge}
                        onChange={(e) =>
                          setForm({ ...form, badge: e.target.value })
                        }
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2.5 text-xs font-bold outline-none focus:border-blue-600 focus:bg-white"
                      >
                        {BADGES.map((b) => (
                          <option key={b || "none"} value={b}>
                            {b || "No Badge"}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700">
                      Product Description
                    </label>
                    <textarea
                      rows={3}
                      value={form.description}
                      onChange={(e) =>
                        setForm({ ...form, description: e.target.value })
                      }
                      placeholder="Describe fabric, build materials, and key features..."
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {saving
                        ? "Saving..."
                        : editingProduct
                        ? "Update Product"
                        : "Publish to Store"}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}