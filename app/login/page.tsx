"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    setTimeout(() => {
      if (
        (email === "demo@localvox.ai" && password === "demo123") ||
        (email.includes("@") && password.length >= 4)
      ) {
        localStorage.setItem("localvox_auth", "true");
        router.push("/dashboard");
      } else {
        setError("Invalid credentials. Use demo@localvox.ai / demo123");
        setLoading(false);
      }
    }, 600);
  };

  return (
    <div className="min-h-screen bg-white flex">
      {/* Left: Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-slate-900 flex-col justify-between p-12">
        <div>
          <div className="flex items-center gap-3 mb-16">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-lg">LV</span>
            </div>
            <span className="text-white text-2xl font-bold">LocalVox</span>
          </div>
          <h1 className="text-5xl font-bold text-white leading-tight mb-6">
            Your Local Business.{" "}
            <span className="text-indigo-400">Always On.</span>
          </h1>
          <p className="text-slate-400 text-xl leading-relaxed mb-12">
            Give every customer an instant AI answer — 24/7, no staff needed.
          </p>

          {/* Stat Pills */}
          <div className="space-y-3 mb-12">
            <div className="bg-slate-800 rounded-full px-5 py-3 text-slate-300 text-sm inline-block">
              4.2B queries/day go unanswered globally
            </div>
            <br />
            <div className="bg-slate-800 rounded-full px-5 py-3 text-slate-300 text-sm inline-block">
              67% of customers won&apos;t call back after voicemail
            </div>
            <br />
            <div className="bg-indigo-600/30 border border-indigo-500/50 rounded-full px-5 py-3 text-indigo-300 text-sm inline-block">
              Setup in 5 minutes — no code required
            </div>
          </div>

          {/* Features */}
          <div className="space-y-4">
            {[
              { icon: "AI Receptionist", desc: "Answers every customer instantly" },
              { icon: "Business Context Engine", desc: "Knows your hours, menu, FAQs" },
              { icon: "Conversation History", desc: "Full chat logs, intent tracking" },
              { icon: "Multi-location", desc: "Manage all branches from one dash" },
            ].map((f) => (
              <div key={f.icon} className="flex items-center gap-3">
                <div className="w-2 h-2 bg-indigo-500 rounded-full flex-shrink-0" />
                <div>
                  <span className="text-white font-medium">{f.icon}</span>
                  <span className="text-slate-500 ml-2 text-sm">{f.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="text-indigo-400 font-semibold text-lg">
            From €29/mo — less than one missed customer
          </p>
          <p className="text-slate-600 text-sm mt-1">BuildwithAiGiri by Girish B. Hiremath</p>
        </div>
      </div>

      {/* Right: Login form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-10">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-lg">LV</span>
            </div>
            <span className="text-slate-900 text-2xl font-bold">LocalVox</span>
          </div>

          <h2 className="text-3xl font-bold text-slate-900 mb-2">Welcome back</h2>
          <p className="text-slate-500 mb-8">Sign in to your LocalVox dashboard</p>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="demo@localvox.ai"
                required
                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-slate-900"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="demo123"
                required
                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-slate-900"
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={cn(
                "w-full py-3 px-4 bg-indigo-600 text-white font-semibold rounded-xl transition-all",
                loading ? "opacity-70 cursor-not-allowed" : "hover:bg-indigo-700 active:scale-95"
              )}
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          {/* Demo creds */}
          <div className="mt-8 bg-indigo-50 border border-indigo-100 rounded-xl p-4">
            <p className="text-sm font-semibold text-indigo-700 mb-2">Demo Credentials</p>
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Email:</span>
                <span className="font-mono text-slate-800">demo@localvox.ai</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Password:</span>
                <span className="font-mono text-slate-800">demo123</span>
              </div>
            </div>
          </div>

          <p className="text-center text-slate-400 text-xs mt-8">
            LocalVox AI · BuildwithAiGiri Series · MVP #26
          </p>
        </div>
      </div>
    </div>
  );
}
