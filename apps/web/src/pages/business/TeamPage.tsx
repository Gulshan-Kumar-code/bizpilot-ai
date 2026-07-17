import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useBusiness } from "../../context/BusinessContext";
import { teamApi } from "../../services/team.service";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  role: z.enum(["OWNER", "MANAGER", "EMPLOYEE"]),
});
type FormValues = z.infer<typeof schema>;

export function TeamPage() {
  const { businessSlug } = useParams();
  const navigate = useNavigate();
  const { activeMembership } = useBusiness();
  const businessId = activeMembership?.businessId;
  const queryClient = useQueryClient();
  const [inviteError, setInviteError] = useState<string | null>(null);

  const { data: members } = useQuery({
    queryKey: ["members", businessId],
    queryFn: () => teamApi.listMembers(businessId!),
    enabled: !!businessId,
  });

  const { data: invitations } = useQuery({
    queryKey: ["invitations", businessId],
    queryFn: () => teamApi.listInvitations(businessId!),
    enabled: !!businessId,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { role: "EMPLOYEE" } });

  async function onSubmit(values: FormValues) {
    setInviteError(null);
    try {
      await teamApi.invite(businessId!, values.email, values.role);
      queryClient.invalidateQueries({ queryKey: ["invitations", businessId] });
      reset({ email: "", role: "EMPLOYEE" });
    } catch (err: any) {
      setInviteError(
        err?.response?.status === 409
          ? "That person is already a member of this business."
          : err?.response?.data?.error?.message ?? "Couldn't send the invitation."
      );
    }
  }

  async function revoke(invitationId: string) {
    await teamApi.revokeInvitation(businessId!, invitationId);
    queryClient.invalidateQueries({ queryKey: ["invitations", businessId] });
  }

  if (!businessId) return null;

  return (
    <div className="min-h-screen bg-base-900 text-base-100 p-8">
      <button onClick={() => navigate(`/b/${businessSlug}`)} className="text-xs text-base-400 hover:text-base-200 mb-4">
        ← Workspace
      </button>
      <h1 className="text-xl font-semibold mb-6">Team</h1>

      <div className="mb-8 max-w-md">
        <h2 className="text-sm font-medium text-base-200 mb-2">Invite someone</h2>
        <form onSubmit={handleSubmit(onSubmit)} className="flex gap-2">
          <input
            placeholder="email@example.com"
            className="flex-1 rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
            {...register("email")}
          />
          <select
            className="rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
            {...register("role")}
          >
            <option value="EMPLOYEE">Employee</option>
            <option value="MANAGER">Manager</option>
            <option value="OWNER">Owner</option>
          </select>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-gold-600 hover:bg-gold disabled:opacity-60 px-4 py-2 text-sm font-medium transition-colors"
          >
            Invite
          </button>
        </form>
        {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email.message}</p>}
        {inviteError && <p className="text-red-400 text-xs mt-1">{inviteError}</p>}
      </div>

      <div className="mb-8">
        <h2 className="text-sm font-medium text-base-200 mb-2">Members</h2>
        <div className="rounded-xl border border-base-700 divide-y divide-base-700">
          {members?.map((m) => (
            <div key={m.userId} className="flex justify-between px-4 py-3 text-sm">
              <div>
                <div>{m.name}</div>
                <div className="text-xs text-base-400">{m.email}</div>
              </div>
              <span className="text-xs text-base-300 self-center">{m.role}</span>
            </div>
          ))}
        </div>
      </div>

      {invitations && invitations.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-base-200 mb-2">Pending invitations</h2>
          <div className="rounded-xl border border-base-700 divide-y divide-base-700">
            {invitations.map((inv) => (
              <div key={inv.id} className="flex justify-between items-center px-4 py-3 text-sm">
                <div>
                  <div>{inv.email}</div>
                  <div className="text-xs text-base-400">
                    {inv.role} · expires {new Date(inv.expiresAt).toLocaleDateString()}
                  </div>
                </div>
                <button onClick={() => revoke(inv.id)} className="text-red-400 hover:text-red-300 text-xs">
                  Revoke
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
