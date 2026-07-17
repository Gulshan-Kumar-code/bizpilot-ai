import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../layouts/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { GoogleAuthButton } from "../components/GoogleAuthButton";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});
type FormValues = z.infer<typeof schema>;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setServerError(null);
    try {
      await login(values.email, values.password);
      navigate("/");
    } catch {
      // Deliberately generic — mirrors the backend's anti-enumeration message.
      setServerError("Invalid email or password.");
    }
  }

  return (
    <AuthLayout>
      <h2 className="text-2xl font-semibold mb-1">Welcome back</h2>
      <p className="text-base-300 mb-6 text-sm">Log in to your workspace.</p>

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

        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="block text-sm text-base-200">Password</label>
            <Link to="/forgot-password" className="text-xs text-gold-400 hover:text-gold-400">
              Forgot password?
            </Link>
          </div>
          <input
            type="password"
            className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
            {...register("password")}
          />
          {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password.message}</p>}
        </div>

        {serverError && <p className="text-red-400 text-sm">{serverError}</p>}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-gold-600 hover:bg-gold disabled:opacity-60 py-2 text-sm font-medium transition-colors"
        >
          {isSubmitting ? "Logging in..." : "Log in"}
        </button>
      </form>

      <div className="my-4 flex items-center gap-3 text-base-500 text-xs">
        <div className="h-px bg-base-700 flex-1" />
        OR
        <div className="h-px bg-base-700 flex-1" />
      </div>

      <GoogleAuthButton />

      <p className="text-sm text-base-300 mt-6 text-center">
        Don't have an account?{" "}
        <Link to="/register" className="text-gold-400 hover:text-gold-400">
          Sign up
        </Link>
      </p>
    </AuthLayout>
  );
}
