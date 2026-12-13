// Direct unsigned upload to Cloudinary (cloud name and preset come from .env.local).
const CLOUD = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";
const PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_PRESET_NAME ?? "";

export const LOGO_ACCEPT = "image/png,image/jpeg,image/webp";

export function isCloudinaryConfigured(): boolean {
  return Boolean(CLOUD && PRESET);
}

export async function uploadImage(file: File): Promise<string> {
  if (!isCloudinaryConfigured()) {
    throw new Error("Image upload is not configured. Set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_PRESET_NAME in .env.local.");
  }
  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", PRESET);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: "POST", body: form });
  const json = (await res.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
  if (!res.ok || !json.secure_url) throw new Error(json.error?.message ?? "Could not upload the image.");
  return json.secure_url;
}
export const uploadImageToCloudinary = uploadImage;
