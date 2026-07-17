import { v2 as cloudinary } from "cloudinary";
import { env } from "../config/env";

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
});

// We never hand the Cloudinary API secret to the frontend. Instead, the
// backend signs a short-lived upload payload; the browser uploads directly
// to Cloudinary using that signature. This keeps large image bytes off our
// own server while still keeping the secret private.
export const uploadService = {
  createSignedUploadParams(businessId: string, productId: string) {
    const timestamp = Math.round(Date.now() / 1000);
    const folder = `bizpilot/${businessId}/products/${productId}`;

    const paramsToSign = { timestamp, folder };
    const signature = cloudinary.utils.api_sign_request(paramsToSign, env.CLOUDINARY_API_SECRET);

    return {
      timestamp,
      folder,
      signature,
      apiKey: env.CLOUDINARY_API_KEY,
      cloudName: env.CLOUDINARY_CLOUD_NAME,
    };
  },

  // PDFs are parsed server-side (unlike product images), so they're
  // uploaded from our backend rather than directly from the browser.
  // resource_type "raw" is required for non-image files on Cloudinary.
  async uploadRawFile(businessId: string, buffer: Buffer, filename: string): Promise<string> {
    if (!env.CLOUDINARY_CLOUD_NAME) {
      throw new Error("Cloudinary is not configured — document uploads require CLOUDINARY_* env vars.");
    }
    const dataUri = `data:application/pdf;base64,${buffer.toString("base64")}`;
    const result = await cloudinary.uploader.upload(dataUri, {
      resource_type: "raw",
      folder: `bizpilot/${businessId}/documents`,
      public_id: filename.replace(/\.pdf$/i, ""),
    });
    return result.secure_url;
  },
};
