"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Shield,
  Eye,
  EyeOff,
  LogIn,
  Loader2,
  Users,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

export default function LoginPage() {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showDemoAccounts, setShowDemoAccounts] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        login,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid username/email or password");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (demoUsername: string) => {
    setLogin(demoUsername);
    setPassword("password");
    setError("");
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        login: demoUsername,
        password: "password",
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid username/email or password");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-sky-100">


      <div className="relative z-10 w-full max-w-md px-6 animate-scale-in">
        {/* Logo / Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-32 h-32 mb-6 rounded-full overflow-hidden">
            <Image src="/logo.png" alt="BMPC CNAG Logo" width={128} height={128} className="w-full h-full object-cover scale-[1.15] mix-blend-multiply" priority />
          </div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
            BMPC CNAG
          </h1>
          <p className="text-slate-500 mt-2 text-sm">
            Cooperative Network and Governance
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white/80 backdrop-blur-xl border border-white/50 rounded-2xl p-8 shadow-2xl shadow-slate-900/10">
          <div className="flex items-center gap-2 mb-6">
            <Shield className="w-5 h-5 text-slate-600" />
            <h2 className="text-lg font-semibold text-slate-800">
              Sign in to your account
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Error Message */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-300 text-sm animate-fade-in">
                {error}
              </div>
            )}

            {/* Username/Email Field */}
            <div>
              <label
                htmlFor="login"
                className="block text-sm font-medium text-slate-600 mb-2"
              >
                Username or Email
              </label>
              <input
                id="login"
                type="text"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                placeholder="Enter your username or email"
                required
                className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all duration-200"
              />
            </div>

            {/* Password Field */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-600 mb-2"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full px-4 py-3 pr-12 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all duration-200"
                />
                <button
                  type="button"
                  onClick={() => {
                    console.log("toggle show password");
                    setShowPassword(!showPassword);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-slate-700 hover:bg-slate-800 text-white font-semibold rounded-xl shadow-lg shadow-slate-500/25 transition-all duration-200 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  Sign In
                </>
              )}
            </button>
          </form>


          <div className="mt-8 pt-6 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowDemoAccounts(!showDemoAccounts)}
              className="flex items-center justify-between w-full text-slate-500 hover:text-slate-700 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">Demo Accounts</span>
              </div>
              {showDemoAccounts ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {showDemoAccounts && (
              <div className="grid grid-cols-1 gap-2 mt-4 animate-in fade-in slide-in-from-top-2 duration-200">
                <button
                  type="button"
                  onClick={() => handleDemoLogin("superadmin")}
                  className="flex items-center justify-between px-4 py-3 bg-slate-50 hover:bg-blue-50 border border-slate-100 hover:border-blue-200 rounded-xl transition-all duration-200 group"
                >
                  <div className="text-left">
                    <p className="text-sm font-semibold text-slate-700 group-hover:text-blue-700">Super Admin</p>
                    <p className="text-[10px] text-slate-400">Full System Access</p>
                  </div>
                  <div className="px-2 py-1 bg-white border border-slate-200 rounded text-[10px] font-mono text-slate-500">
                    superadmin
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDemoLogin("boardsec")}
                  className="flex items-center justify-between px-4 py-3 bg-slate-50 hover:bg-emerald-50 border border-slate-100 hover:border-emerald-200 rounded-xl transition-all duration-200 group"
                >
                  <div className="text-left">
                    <p className="text-sm font-semibold text-slate-700 group-hover:text-emerald-700">Board Secretary</p>
                    <p className="text-[10px] text-slate-400">Officer Management</p>
                  </div>
                  <div className="px-2 py-1 bg-white border border-slate-200 rounded text-[10px] font-mono text-slate-500">
                    boardsec
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDemoLogin("hrdev")}
                  className="flex items-center justify-between px-4 py-3 bg-slate-50 hover:bg-amber-50 border border-slate-100 hover:border-amber-200 rounded-xl transition-all duration-200 group"
                >
                  <div className="text-left">
                    <p className="text-sm font-semibold text-slate-700 group-hover:text-amber-700">HR Specialist</p>
                    <p className="text-[10px] text-slate-400">Training Management</p>
                  </div>
                  <div className="px-2 py-1 bg-white border border-slate-200 rounded text-[10px] font-mono text-slate-500">
                    hrdev
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-slate-500 text-xs mt-6">
          © 2026 BMPC CNAG. All rights reserved.
        </p>
      </div>
    </div>
  );
}
