import { useState } from "react";
import { productApi } from "../../services/product.service";

interface Props {
  businessId: string;
  productId: string;
  images: string[];
  onChange: (images: string[]) => void;
}

export function ImageUploader({ businessId, productId, images, onChange }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    setUploading(true);

    try {
      const { timestamp, folder, signature, apiKey, cloudName } = await productApi.getUploadSignature(
        businessId,
        productId
      );

      if (!cloudName) {
        throw new Error("Image uploads aren't configured yet (missing Cloudinary credentials).");
      }

      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("api_key", apiKey);
        formData.append("timestamp", String(timestamp));
        formData.append("signature", signature);
        formData.append("folder", folder);

        // Direct browser -> Cloudinary upload. Our server never touches the
        // image bytes, and never sees the Cloudinary API secret.
        const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
          method: "POST",
          body: formData,
        });
        if (!res.ok) throw new Error("Upload failed");
        const data = await res.json();
        uploaded.push(data.secure_url);
      }

      onChange([...images, ...uploaded]);
    } catch (err: any) {
      setError(err.message ?? "Something went wrong uploading images.");
    } finally {
      setUploading(false);
    }
  }

  function removeImage(url: string) {
    onChange(images.filter((img) => img !== url));
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3 mb-3">
        {images.map((url) => (
          <div key={url} className="relative w-20 h-20 rounded-lg overflow-hidden border border-base-700">
            <img src={url} alt="" className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => removeImage(url)}
              className="absolute top-0.5 right-0.5 bg-black/70 rounded-full w-5 h-5 text-xs leading-none hover:bg-black"
            >
              ×
            </button>
          </div>
        ))}
      </div>

      <label className="inline-block cursor-pointer text-sm text-gold-400 hover:text-gold-400">
        {uploading ? "Uploading..." : "+ Add images"}
        <input
          type="file"
          accept="image/*"
          multiple
          disabled={uploading}
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </label>

      {error && <p className="text-red-400 text-xs mt-1">{error}</p>}
    </div>
  );
}
