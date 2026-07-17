import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useBusiness } from "../../context/BusinessContext";
import { customerApi } from "../../services/order.service";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  phone: z.string().optional(),
  email: z.string().email("Enter a valid email").or(z.literal("")).optional(),
  address: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;

export function CustomersPage() {
  const { businessSlug } = useParams();
  const navigate = useNavigate();
  const { activeMembership } = useBusiness();
  const businessId = activeMembership?.businessId;
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);

  const { data: customers, isLoading } = useQuery({
    queryKey: ["customers", businessId],
    queryFn: () => customerApi.list(businessId!),
    enabled: !!businessId,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    await customerApi.create(businessId!, values);
    queryClient.invalidateQueries({ queryKey: ["customers", businessId] });
    reset();
    setShowForm(false);
  }

  if (!businessId) return null;

  return (
    <div className="min-h-screen bg-base-900 text-base-100 p-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <button onClick={() => navigate(`/b/${businessSlug}`)} className="text-xs text-base-400 hover:text-base-200 mb-1">
            ← Workspace
          </button>
          <h1 className="text-xl font-semibold">Customers</h1>
        </div>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="rounded-lg bg-gold-600 hover:bg-gold px-4 py-2 text-sm font-medium transition-colors"
        >
          {showForm ? "Cancel" : "+ Add customer"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit(onSubmit)} className="max-w-md mb-8 space-y-3 rounded-xl border border-base-700 bg-base-800 p-4">
          <div>
            <input
              placeholder="Name"
              className="w-full rounded-lg bg-base-900 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              {...register("name")}
            />
            {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name.message}</p>}
          </div>
          <input
            placeholder="Phone"
            className="w-full rounded-lg bg-base-900 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
            {...register("phone")}
          />
          <input
            placeholder="Email"
            className="w-full rounded-lg bg-base-900 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
            {...register("email")}
          />
          <input
            placeholder="Address"
            className="w-full rounded-lg bg-base-900 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
            {...register("address")}
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-gold-600 hover:bg-gold disabled:opacity-60 px-4 py-2 text-sm font-medium transition-colors"
          >
            {isSubmitting ? "Saving..." : "Save customer"}
          </button>
        </form>
      )}

      {isLoading ? (
        <p className="text-base-400 text-sm">Loading customers...</p>
      ) : !customers || customers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-base-700 p-10 text-center text-base-300">
          No customers yet.
        </div>
      ) : (
        <div className="rounded-xl border border-base-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-base-800 text-base-300 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-2">Name</th>
                <th className="text-left px-4 py-2">Phone</th>
                <th className="text-left px-4 py-2">Email</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id} className="border-t border-base-700 hover:bg-base-800/50">
                  <td className="px-4 py-2">{c.name}</td>
                  <td className="px-4 py-2 text-base-300">{c.phone ?? "—"}</td>
                  <td className="px-4 py-2 text-base-300">{c.email ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
