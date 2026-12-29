"use client";

import { useState, useRef, useEffect } from "react";
import { X, ZoomIn, ZoomOut, RotateCw, Check, Move } from "lucide-react";

export default function AvatarCropModal({ imageSrc, onClose, onSave }) {
  const [zoom, setZoom] = useState(1.2);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [imgDimensions, setImgDimensions] = useState({ w: 300, h: 300 });

  const imgRef = useRef(null);
  const CROP_SIZE = 260;

  useEffect(() => {
    setZoom(1.2);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  }, [imageSrc]);

  if (!imageSrc) return null;

  const handleImageLoad = (e) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    const minSide = Math.min(naturalWidth, naturalHeight);
    const baseScale = CROP_SIZE / minSide;
    setImgDimensions({
      w: naturalWidth * baseScale,
      h: naturalHeight * baseScale,
    });
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    setDragging(true);
    setDragStart({
      x: e.clientX - offset.x,
      y: e.clientY - offset.y,
    });
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const handleCropConfirm = () => {
    const img = imgRef.current;
    if (!img) return;

    const outputSize = 320;
    const canvas = document.createElement("canvas");
    canvas.width = outputSize;
    canvas.height = outputSize;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, outputSize, outputSize);

    const ratio = outputSize / CROP_SIZE;

    ctx.save();
    ctx.translate(
      outputSize / 2 + offset.x * ratio,
      outputSize / 2 + offset.y * ratio
    );
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(zoom * ratio, zoom * ratio);
    ctx.drawImage(
      img,
      -imgDimensions.w / 2,
      -imgDimensions.h / 2,
      imgDimensions.w,
      imgDimensions.h
    );
    ctx.restore();

    const croppedDataUrl = canvas.toDataURL("image/jpeg", 0.88);
    onSave(croppedDataUrl);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
      />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-950">
              Adjust Profile Photo
            </h3>
            <p className="text-[11px] text-slate-500">
              Drag to position your face inside the circle
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Circular Crop Viewport */}
        <div className="flex flex-col items-center bg-slate-950 py-8 select-none">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            style={{ width: CROP_SIZE, height: CROP_SIZE }}
            className="relative cursor-grab overflow-hidden rounded-full border-4 border-white shadow-2xl active:cursor-grabbing touch-none"
          >
            <img
              ref={imgRef}
              src={imageSrc}
              alt="Crop preview"
              onLoad={handleImageLoad}
              draggable={false}
              style={{
                width: imgDimensions.w,
                height: imgDimensions.h,
                maxWidth: "none",
                transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) rotate(${rotation}deg) scale(${zoom})`,
                position: "absolute",
                top: "50%",
                left: "50%",
              }}
            />

            {/* Subtle Center Guide Ring */}
            <div className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/40" />
          </div>

          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-slate-300">
            <Move className="h-3 w-3 text-blue-400" />
            <span>Drag photo to center face</span>
          </div>
        </div>

        {/* Zoom & Rotate Controls */}
        <div className="space-y-4 px-6 py-5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            >
              <ZoomOut className="h-4 w-4" />
            </button>

            <input
              type="range"
              min="0.8"
              max="3"
              step="0.05"
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-blue-600"
            />

            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            >
              <ZoomIn className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              title="Rotate 90°"
              className="ml-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <RotateCw className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCropConfirm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/25 hover:bg-blue-700"
            >
              <Check className="h-4 w-4" />
              <span>Save Profile Photo</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
