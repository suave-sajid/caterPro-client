export const MAX_PROFILE_IMAGE_SIZE = 5 * 1024 * 1024;
export const MAX_PROFILE_IMAGE_PAYLOAD_LENGTH = 900_000;

export function validateProfileImage(file) {
  if (!file.type.startsWith("image/")) {
    return "Choose an image file.";
  }
  if (file.size > MAX_PROFILE_IMAGE_SIZE) {
    return "Choose an image smaller than 5 MB.";
  }
  return "";
}

export async function resizeProfileImage(file) {
  const bitmap = await createImageBitmap(file);
  const maxDimension = 512;
  const scale = Math.min(
    1,
    maxDimension / Math.max(bitmap.width, bitmap.height),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));

  try {
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Image processing is unavailable in this browser.");
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    bitmap.close();
  }
}

export function isDisplayableProfileImage(image) {
  if (typeof image !== "string" || image.length === 0) return false;
  if (/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(image)) {
    return true;
  }
  try {
    const url = new URL(image);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
