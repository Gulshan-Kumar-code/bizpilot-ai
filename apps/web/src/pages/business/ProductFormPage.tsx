import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useBusiness } from "../../context/BusinessContext";
import { productApi, categoryApi } from "../../services/product.service";
import { ImageUploader } from "../../components/products/ImageUploader";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  categoryId: z.string().optional(),
  description: z.string().optional(),
  sku: z.string().optional(),
  barcode: z.string().optional(),
  price: z.coerce.number().positive("Price must be greater than 0"),
  discountPct: z.coerce.number().min(0).max(100).default(0),
  stock: z.coerce.number().int().min(0).default(0),
  minStock: z.coerce.number().int().min(0).default(0),
});
type FormValues = z.infer<typeof schema>;

export function ProductFormPage() {
  const { businessSlug, productId } = useParams();
  const isNew = !productId || productId === "new";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { activeMembership } = useBusiness();
  const businessId = activeMembership?.businessId;

  const [images, setImages] = useState<string[]>([]);
  const [savedProductId, setSavedProductId] = useState<string | undefined>(isNew ? undefined : productId);
  const [serverError, setServerError] = useState<string | null>(null);

  const { data: categories } = useQuery({
    queryKey: ["categories", businessId],
    queryFn: () => categoryApi.list(businessId!),
    enabled: !!businessId,
  });

  const { data: existing } = useQuery({
    queryKey: ["product", businessId, productId],
    queryFn: () => productApi.getOne(businessId!, productId!),
    enabled: !!businessId && !isNew,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (existing) {
      reset({
        name: existing.name,
        categoryId: existing.categoryId ?? "",
        description: existing.description ?? "",
        sku: existing.sku ?? "",
        barcode: existing.barcode ?? "",
        price: Number(existing.price),
        discountPct: Number(existing.discountPct),
        stock: existing.stock,
        minStock: existing.minStock,
      });
      setImages(existing.images);
    }
  }, [existing, reset]);

  async function onSubmit(values: FormValues) {
    setServerError(null);
    const payload = { ...values, categoryId: values.categoryId || null, images };

    try {
      if (savedProductId) {
        await productApi.update(businessId!, savedProductId, payload);
      } else {
        const created = await productApi.create(businessId!, payload);
        setSavedProductId(created.id);
        // Swap the URL to edit mode without a full navigation/remount,
        // now that image uploads have a real productId to attach to.
        navigate(`/b/${businessSlug}/products/${created.id}`, { replace: true });
      }
      queryClient.invalidateQueries({ queryKey: ["products", businessId] });
    } catch (err: any) {
      setServerError(
        err?.response?.status === 409
          ? "That SKU is already used by another product in this business."
          : "Couldn't save the product. Please check the form and try again."
      );
    }
  }

  if (!businessId) return null;

  return (
    <div className="min-h-screen bg-base-900 text-base-100 p-8">
      <button
        onClick={() => navigate(`/b/${businessSlug}/products`)}
        className="text-xs text-base-400 hover:text-base-200 mb-4"
      >
        ← Products
      </button>

      <h1 className="text-xl font-semibold mb-6">{isNew ? "Add product" : "Edit product"}</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="max-w-xl space-y-4">
        <div>
          <label className="block text-sm mb-1 text-base-200">Name</label>
          <input
            className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
            {...register("name")}
          />
          {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name.message}</p>}
        </div>

        <div>
          <label className="block text-sm mb-1 text-base-200">Category</label>
          <select
            className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
            {...register("categoryId")}
          >
            <option value="">No category</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm mb-1 text-base-200">Description</label>
          <textarea
            rows={3}
            className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
            {...register("description")}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-1 text-base-200">SKU</label>
            <input
              className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              {...register("sku")}
            />
          </div>
          <div>
            <label className="block text-sm mb-1 text-base-200">Barcode</label>
            <input
              className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              {...register("barcode")}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-1 text-base-200">Price</label>
            <input
              type="number"
              step="0.01"
              className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              {...register("price")}
            />
            {errors.price && <p className="text-red-400 text-xs mt-1">{errors.price.message}</p>}
          </div>
          <div>
            <label className="block text-sm mb-1 text-base-200">Discount %</label>
            <input
              type="number"
              step="0.01"
              className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              {...register("discountPct")}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-1 text-base-200">Stock</label>
            <input
              type="number"
              className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              {...register("stock")}
            />
          </div>
          <div>
            <label className="block text-sm mb-1 text-base-200">Minimum stock (low-stock alert)</label>
            <input
              type="number"
              className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              {...register("minStock")}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm mb-1 text-base-200">Images</label>
          {savedProductId ? (
            <ImageUploader businessId={businessId} productId={savedProductId} images={images} onChange={setImages} />
          ) : (
            <p className="text-xs text-base-400">Save the product once to enable image uploads.</p>
          )}
        </div>

        {serverError && <p className="text-red-400 text-sm">{serverError}</p>}

        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-gold-600 hover:bg-gold disabled:opacity-60 px-4 py-2 text-sm font-medium transition-colors"
        >
          {isSubmitting ? "Saving..." : savedProductId ? "Save changes" : "Create product"}
        </button>
      </form>
    </div>
  );
}
