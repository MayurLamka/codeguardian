
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AxiosError } from "axios";

import AuthLayout from "../../components/auth/AuthLayout";
import { registerUser } from "../../services/auth.service";

const registerSchema = z.object({
  name: z.string()
    .min(2, "Name must contain at least 2 characters")
    .max(100, "Name cannot exceed 100 characters"),

  email: z.string().email("Enter a valid email address"),

  password: z.string()
    .min(8, "Password must contain at least 8 characters")
    .max(72, "Password cannot exceed 72 characters"),
});

type RegisterFormData = z.infer<typeof registerSchema>;

interface ApiError {
  message?: string;
}

function RegisterPage() {
  const navigate = useNavigate();

  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterFormData) => {
    try {
      setLoading(true);
      setApiError("");

      const response = await registerUser(data);

      navigate("/login", {
        replace: true,
        state: {
          message: response.message || "Account created successfully. Please sign in.",
        },
      });
    } catch (error) {
      const err = error as AxiosError<ApiError>;

      setApiError(
        err.response?.data?.message ||
        "Unable to create account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start reviewing your code with CodeGuardian."
      footer={
        <p className="text-center text-sm text-zinc-400">
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-blue-400 hover:text-blue-300 font-medium"
          >
            Sign in
          </Link>
        </p>
      }
    >
      {apiError && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg text-sm">
          {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

        <div className="space-y-2">
          <label className="text-sm text-zinc-300">Full name</label>

          <input
            {...register("name")}
            type="text"
            placeholder="Your name"
            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 outline-none focus:border-blue-500"
          />

          {errors.name && (
            <p className="text-red-400 text-xs">
              {errors.name.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm text-zinc-300">Email address</label>

          <input
            {...register("email")}
            type="email"
            placeholder="you@example.com"
            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 outline-none focus:border-blue-500"
          />

          {errors.email && (
            <p className="text-red-400 text-xs">
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm text-zinc-300">Password</label>

          <input
            {...register("password")}
            type="password"
            placeholder="Create a password"
            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 outline-none focus:border-blue-500"
          />

          {errors.password && (
            <p className="text-red-400 text-xs">
              {errors.password.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg py-3 font-semibold transition"
        >
          {loading ? "Creating account..." : "Create account"}
        </button>

      </form>
    </AuthLayout>
  );
}

export default RegisterPage;
