import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary, UploadApiResponse } from "cloudinary";
import { verifyRequest } from "@/lib/server/verifyToken";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const MAX_BYTES = 5 * 1024 * 1024;
const PURPOSES = new Set(["logo", "avatar", "event", "blog"]);

/** Detect a safe raster image type from its first bytes. SVG is not accepted. */
function sniffImage(buf: Buffer): "png" | "jpg" | "webp" | "gif" | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "webp";
  if (buf.toString("ascii", 0, 4) === "GIF8") return "gif";
  return null;
}

function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

export async function POST(req: NextRequest) {
  const user = await verifyRequest(req);
  if (!user) return fail(401, "Please sign in to upload images.");

  if (!process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    console.error("[upload] Cloudinary credentials are not configured.");
    return fail(503, "Image uploads are not available right now.");
  }

  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > MAX_BYTES + 64 * 1024) return fail(413, "Images must be 5 MB or smaller.");

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const purposeRaw = String(formData.get("purpose") ?? "logo");
    const purpose = PURPOSES.has(purposeRaw) ? purposeRaw : "logo";

    if (!(file instanceof File)) return fail(400, "No file was attached.");
    if (file.size > MAX_BYTES) return fail(413, "Images must be 5 MB or smaller.");

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!sniffImage(buffer)) return fail(400, "Upload a PNG, JPG, WebP or GIF image.");

    // Folder is derived on the server from the verified user, never from the request.
    const folder = `pakstartups/${purpose}/${user.uid}`;

    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: "image",
          // Re-encode and strip metadata (EXIF/GPS) on upload.
          transformation: [{ width: 1600, height: 1600, crop: "limit", quality: "auto" }],
          image_metadata: false,
        },
        (error, uploadResult) => {
          if (error || !uploadResult) reject(error ?? new Error("Upload failed"));
          else resolve(uploadResult);
        }
      );
      stream.end(buffer);
    });

    return NextResponse.json({
      url: result.secure_url,
      secureUrl: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
      bytes: result.bytes,
    });
  } catch (error) {
    console.error("[upload] failed:", error);
    return fail(500, "The upload didn't go through. Please try again.");
  }
}
