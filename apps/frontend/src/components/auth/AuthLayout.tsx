
import { ShieldCheck, Code2, GitPullRequest } from "lucide-react";
import type { ReactNode } from "react";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-zinc-950 text-white grid lg:grid-cols-2">

      <div className="hidden lg:flex flex-col justify-between p-12 border-r border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-xl">
            <ShieldCheck size={26} />
          </div>
          <span className="text-2xl font-bold">
            CodeGuardian
          </span>
        </div>

        <div className="max-w-lg space-y-6">
          <p className="text-blue-400 font-semibold tracking-widest text-sm uppercase">
            AI-powered code intelligence
          </p>

          <h1 className="text-5xl font-bold leading-tight">
            Ship better code.
            <span className="text-blue-500"> Every pull request.</span>
          </h1>

          <p className="text-zinc-400 text-lg leading-relaxed">
            Automatically analyze pull requests, identify
            security vulnerabilities, and improve code quality
            with AI-powered reviews.
          </p>

          <div className="flex gap-5 pt-5 text-zinc-400">
            <div className="flex items-center gap-2">
              <Code2 size={18} />
              <span className="text-sm">Code Analysis</span>
            </div>

            <div className="flex items-center gap-2">
              <GitPullRequest size={18} />
              <span className="text-sm">PR Reviews</span>
            </div>
          </div>
        </div>

        <p className="text-zinc-600 text-sm">
          © 2026 CodeGuardian. All rights reserved.
        </p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-8">

          <div className="lg:hidden flex items-center justify-center gap-2">
            <ShieldCheck className="text-blue-500" size={28} />
            <span className="text-xl font-bold">CodeGuardian</span>
          </div>

          <div className="space-y-2">
            <h2 className="text-3xl font-bold">{title}</h2>
            <p className="text-zinc-400">{subtitle}</p>
          </div>

          {children}

          {footer}
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;
