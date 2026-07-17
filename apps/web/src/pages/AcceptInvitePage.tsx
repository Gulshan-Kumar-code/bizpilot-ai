import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { teamApi } from "../services/team.service";

export function AcceptInvitePage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const navigate = useNavigate();
  const { user, isLoading } = useAuth();
  const [status, setStatus] = useState<"pending" | "error" | "done">("pending");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(`/accept-invite?token=${token}`)}`);
      return;
    }
    if (!token) {
      setStatus("error");
      setErrorMessage("This invite link is missing a token.");
      return;
    }

    teamApi
      .acceptInvitation(token)
      .then(() => {
        setStatus("done");
        setTimeout(() => navigate(`/`), 1200);
      })
      .catch((err) => {
        setStatus("error");
        setErrorMessage(err?.response?.data?.error?.message ?? "This invite link is invalid or has expired.");
      });
  }, [isLoading, user, token, navigate]);

  return (
    <div className="min-h-screen bg-base-900 text-base-100 flex items-center justify-center p-6">
      <div className="max-w-sm text-center">
        {status === "pending" && <p className="text-base-300 text-sm">Accepting your invitation...</p>}
        {status === "done" && <p className="text-emerald-400 text-sm">You're in! Redirecting...</p>}
        {status === "error" && <p className="text-red-400 text-sm">{errorMessage}</p>}
      </div>
    </div>
  );
}
