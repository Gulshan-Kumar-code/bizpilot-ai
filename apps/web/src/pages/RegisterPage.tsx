import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../layouts/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { GoogleAuthButton } from "../components/GoogleAuthButton";

const schema = z.object({
  name: z.string().min(2, "Name is too short"),
  email: z.string().email("Enter a valid email"),
  password: z
    .string()
    .min(8, "At least 8 characters")
    .regex(/[A-Z]/, "Needs an uppercase letter")
    .regex(/[0-9]/, "Needs a number"),
});
type FormValues = z.infer<typeof schema>;

export function RegisterPage() {
  const { register: registerUser } = useAuth();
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
      await registerUser(values.name, values.email, values.password);
      navigate("/");
    } catch (err: any) {
      setServerError(
        err?.response?.status === 409
          ? "An account with this email already exists."
          : "Something went wrong. Please try again."
      );
    }
  }

  return (
    <AuthLayout>
      <h2 className="text-2xl font-semibold mb-1">Create your workspace</h2>
      <p className="text-base-300 mb-6 text-sm">Set up your AI employee in minutes.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm mb-1 text-base-200">Full name</label>
          <input
            className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
            {...register("name")}
          />
          {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name.message}</p>}
        </div>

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
          <label className="block text-sm mb-1 text-base-200">Password</label>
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
          {isSubmitting ? "Creating account..." : "Create account"}
        </button>
      </form>

      <div className="my-4 flex items-center gap-3 text-base-500 text-xs">
        <div className="h-px bg-base-700 flex-1" />
        OR
        <div className="h-px bg-base-700 flex-1" />
      </div>

      <GoogleAuthButton />

      <p className="text-sm text-base-300 mt-6 text-center">
        Already have an account?{" "}
        <Link to="/login" className="text-gold-400 hover:text-gold-400">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
