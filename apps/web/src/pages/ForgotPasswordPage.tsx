import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "react-router-dom";
import { AuthLayout } from "../layouts/AuthLayout";
import { authApi } from "../services/auth.service";

const schema = z.object({ email: z.string().email("Enter a valid email") });
type FormValues = z.infer<typeof schema>;

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    await authApi.forgotPassword(values.email);
    // Always show the same success state, matching the backend's
    // anti-enumeration behavior — never reveal whether the email exists.
    setSent(true);
  }

  return (
    <AuthLayout>
      <h2 className="text-2xl font-semibold mb-1">Reset your password</h2>
      <p className="text-base-300 mb-6 text-sm">
        We'll email you a link to reset it.
      </p>

      {sent ? (
        <p className="text-sm text-base-200 bg-base-800 border border-base-700 rounded-lg p-4">
          If that email exists, a reset link has been sent. Check your inbox.
        </p>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm mb-1 text-base-200">Email</label>
            <input
              type="email"
              className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              {...register("email")}
            />
            {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-gold-600 hover:bg-gold disabled:opacity-60 py-2 text-sm font-medium transition-colors"
          >
            {isSubmitting ? "Sending..." : "Send reset link"}
          </button>
        </form>
      )}

      <p className="text-sm text-base-300 mt-6 text-center">
        <Link to="/login" className="text-gold-400 hover:text-gold-400">
          Back to login
        </Link>
      </p>
    </AuthLayout>
  );
}
