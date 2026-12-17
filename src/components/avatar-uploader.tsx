"use client";

import { useRef, useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import { Avatar, Button } from "./ui";
import { useToast } from "./providers";

const OUTPUT_SIZE = 320;
const MAX_INPUT_BYTES = 12 * 1024 * 1024;

async function toSquareJpeg(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser can't process images.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
  if (!blob) throw new Error("Could not process that image.");
  return blob;
}

export function AvatarUploader({
  name,
  src,
  size = 72,
  onChanged,
}: {
  name: string;
  src?: string | null;
  size?: number;
  onChanged: () => void;
}) {
  const { push } = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    if (!file.type.startsWith("image/")) return push("Choose an image file.", "error");
    if (file.size > MAX_INPUT_BYTES) return push("That image is too large. Choose one under 12 MB.", "error");
    setBusy(true);
    try {
      const blob = await toSquareJpeg(file);
      const res = await fetch("/api/profile/me/avatar", { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: blob });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data?.error === "string" ? data.error : "Upload failed.");
      push("Photo updated.", "success");
      onChanged();
    } catch (e) {
      push(e instanceof Error ? e.message : "Upload failed.", "error");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove() {
    setBusy(true);
    try {
      const res = await fetch("/api/profile/me/avatar", { method: "DELETE" });
      if (!res.ok) throw new Error("Could not remove your photo.");
      push("Photo removed.", "info");
      onChanged();
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not remove your photo.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative">
        <Avatar name={name} src={src} size={size} />
        {busy && <span className="absolute inset-0 animate-pulse rounded-full bg-surface/60" aria-hidden />}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        aria-label="Upload a profile photo"
        onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
      />
      <div className="flex gap-1.5">
        <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => input.current?.click()}>
          <Camera size={13} /> {src ? "Change" : "Add photo"}
        </Button>
        {src && (
          <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={remove} aria-label="Remove photo">
            <Trash2 size={13} />
          </Button>
        )}
      </div>
    </div>
  );
}
