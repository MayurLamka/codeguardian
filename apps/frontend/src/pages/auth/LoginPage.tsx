
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AxiosError } from "axios";

import AuthLayout from "../../components/auth/AuthLayout";
import { loginUser } from "../../services/auth.service";
import { useAuthStore } from "../../store/auth.store";

const loginSchema = z.object({
    email: z.string().email("Enter a valid email address"),
    password: z.string().min(1, "Password is required"),
});

type LoginFormData = z.infer<typeof loginSchema>;

interface ApiError {
    message?: string;
}

function LoginPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const setAuth = useAuthStore((state) => state.setAuth);

    const [apiError, setApiError] = useState("");
    const [loading, setLoading] = useState(false);

    const successMessage = (
        location.state as { message?: string } | null
    )?.message;

    const { register, handleSubmit, formState: { errors },} = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
    });

    const onSubmit = async (data: LoginFormData) => {
        try {
            setLoading(true);
            setApiError("");

            const response = await loginUser(data);

            setAuth(response.token, response.user);

            navigate("/dashboard", { replace: true });
        } catch (error) {
            const err = error as AxiosError<ApiError>;

            setApiError(
                err.response?.data?.message ||
                "Unable to login. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Welcome back"
            subtitle="Sign in to continue to your dashboard."
            footer={
                <p className="text-center text-sm text-zinc-400">
                    Don't have an account?{" "}
                    <Link
                        to="/register"
                        className="text-blue-400 hover:text-blue-300 font-medium"
                    >
                        Create account
                    </Link>
                </p>
            }
        >
            {successMessage && (
                <div className="bg-green-500/10 border border-green-500/30 text-green-400 p-3 rounded-lg text-sm">
                    {successMessage}
                </div>
            )}

            {apiError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg text-sm">
                    {apiError}
                </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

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
                        placeholder="Enter your password"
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
                    {loading ? "Signing in..." : "Sign in"}
                </button>

            </form>
        </AuthLayout>
    );
}

export default LoginPage;
