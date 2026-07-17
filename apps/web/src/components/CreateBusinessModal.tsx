import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";

const schema = z.object({ name: z.string().min(2, "Business name is too short") });
type FormValues = z.infer<typeof schema>;

export function CreateBusinessModal({ onClose }: { onClose: () => void }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setServerError(null);
    try {
      const res = await api.post("/businesses", values);
      onClose();
      navigate(`/b/${res.data.business.slug}`);
    } catch {
      setServerError("Couldn't create your business. Please try again.");
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-base-800 border border-base-700 rounded-xl p-6 w-full max-w-sm">
        <h3 className="text-lg font-semibold mb-1">Create your business</h3>
        <p className="text-base-300 text-sm mb-4">
          This becomes your private workspace — you'll be the Owner.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <input
              autoFocus
              placeholder="e.g. Clay & Co Jewelry"
              className="w-full rounded-lg bg-base-900 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              {...register("name")}
            />
            {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name.message}</p>}
          </div>

          {serverError && <p className="text-red-400 text-sm">{serverError}</p>}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-base-700 py-2 text-sm hover:bg-base-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-lg bg-gold-600 hover:bg-gold disabled:opacity-60 py-2 text-sm font-medium transition-colors"
            >
              {isSubmitting ? "Creating..." : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
