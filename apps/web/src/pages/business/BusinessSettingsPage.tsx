import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useBusiness } from "../../context/BusinessContext";
import { businessProfileApi } from "../../services/product.service";

const schema = z.object({
  phone: z.string().optional(),
  email: z.string().email("Enter a valid email").or(z.literal("")).optional(),
  addressLine: z.string().optional(),
  country: z.string().optional(),
  timezone: z.string().min(1),
  currency: z.string().length(3, "Use a 3-letter code, e.g. PKR"),
  taxRatePercent: z.coerce.number().min(0).max(100),
  deliveryCharge: z.coerce.number().min(0),
});
type FormValues = z.infer<typeof schema>;

export function BusinessSettingsPage() {
  const { businessSlug } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { activeMembership } = useBusiness();
  const businessId = activeMembership?.businessId;

  const { data: profile } = useQuery({
    queryKey: ["businessProfile", businessId],
    queryFn: () => businessProfileApi.get(businessId!),
    enabled: !!businessId,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (profile) {
      reset({
        phone: profile.phone ?? "",
        email: profile.email ?? "",
        addressLine: profile.addressLine ?? "",
        country: profile.country ?? "",
        timezone: profile.timezone,
        currency: profile.currency,
        taxRatePercent: Number(profile.taxRatePercent),
        deliveryCharge: Number(profile.deliveryCharge),
      });
    }
  }, [profile, reset]);

  async function onSubmit(values: FormValues) {
    await businessProfileApi.update(businessId!, values);
    queryClient.invalidateQueries({ queryKey: ["businessProfile", businessId] });
  }

  if (!businessId) return null;

  return (
    <div className="min-h-screen bg-base-900 text-base-100 p-8">
      <button
        onClick={() => navigate(`/b/${businessSlug}`)}
        className="text-xs text-base-400 hover:text-base-200 mb-4"
      >
        ← Workspace
      </button>

      <h1 className="text-xl font-semibold mb-6">Business settings</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="max-w-lg space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-1 text-base-200">Phone</label>
            <input
              className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              {...register("phone")}
            />
          </div>
          <div>
            <label className="block text-sm mb-1 text-base-200">Email</label>
            <input
              className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              {...register("email")}
            />
            {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email.message}</p>}
          </div>
        </div>

        <div>
          <label className="block text-sm mb-1 text-base-200">Address</label>
          <input
            className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
            {...register("addressLine")}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-1 text-base-200">Country</label>
            <input
              className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              {...register("country")}
            />
          </div>
          <div>
            <label className="block text-sm mb-1 text-base-200">Timezone</label>
            <input
              className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              {...register("timezone")}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm mb-1 text-base-200">Currency</label>
            <input
              className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              {...register("currency")}
            />
            {errors.currency && <p className="text-red-400 text-xs mt-1">{errors.currency.message}</p>}
          </div>
          <div>
            <label className="block text-sm mb-1 text-base-200">Tax %</label>
            <input
              type="number"
              step="0.01"
              className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              {...register("taxRatePercent")}
            />
          </div>
          <div>
            <label className="block text-sm mb-1 text-base-200">Delivery fee</label>
            <input
              type="number"
              step="0.01"
              className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              {...register("deliveryCharge")}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-gold-600 hover:bg-gold disabled:opacity-60 px-4 py-2 text-sm font-medium transition-colors"
        >
          {isSubmitting ? "Saving..." : "Save settings"}
        </button>
      </form>
    </div>
  );
}
