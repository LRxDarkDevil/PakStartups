// lib/cloudinary.ts
// Client-side Cloudinary helper for uploading images via secure Next.js API Route (/api/upload)

export interface CloudinaryUploadResponse {
  url: string;
  secureUrl: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

export interface UploadOptions {
  /** What the image is for. The server decides the storage folder from the signed-in user. */
  purpose?: "logo" | "avatar" | "event" | "blog";
  maxSizeMB?: number;
}

/**
 * Uploads an image through /api/upload. Requires a signed-in user: the request
 * carries a Firebase ID token, and the server verifies it before uploading.
 */
export async function uploadToCloudinary(
  file: File,
  options: UploadOptions = {}
): Promise<CloudinaryUploadResponse> {
  if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) {
    throw new Error("Upload a PNG, JPG, WebP or GIF image.");
  }

  const maxSizeMB = Math.min(options.maxSizeMB || 5, 5);
  if (file.size > maxSizeMB * 1024 * 1024) {
    throw new Error(`Images must be ${maxSizeMB} MB or smaller.`);
  }

  const { auth } = await import("@/lib/firebase/config");
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error("Please sign in to upload images.");

  const formData = new FormData();
  formData.append("file", file);
  formData.append("purpose", options.purpose ?? "logo");

  const response = await fetch("/api/upload", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || `Upload failed with status ${response.status}`);
  }

  return {
    url: data.url,
    secureUrl: data.secureUrl,
    publicId: data.publicId,
    width: data.width,
    height: data.height,
    format: data.format,
    bytes: data.bytes,
  };
}
