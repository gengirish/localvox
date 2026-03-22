"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line
} from "recharts";
import { Toaster, toast } from "sonner";
import {
  LayoutDashboard, Building2, MessageSquare, BarChart2,
  LogOut, Send, RefreshCw, Clock, Zap, Users, Activity
} from "lucide-react";
import { cn } from "@/lib/utils";
import * as api from "@/lib/api";

type Business = {
  id: number;
  name: string;
  type: string;
  description: string;
  address: string;
  phone: string;
  hours: string;
  faqs: Array<{ q: string; a: string }>;
  status: string;
};

type Stats = {
  total_businesses: number;
  total_queries: number;
  queries_today: number;
  avg_response_time_ms: number;
  intent_distribution: Record<string, number>;
  queries_by_day: Array<{ date: string; count: number }>;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  intent?: string;
  ts: string;
};

const INTENT_COLORS: Record<string, string> = {
  booking: "#6366f1",
  hours: "#f59e0b",
  menu: "#10b981",
  faq: "#3b82f6",
  greeting: "#ec4899",
  other: "#6b7280",
};

const TYPE_COLORS: Record<string, string> = {
  restaurant: "bg-orange-100 text-orange-700",
  clinic: "bg-blue-100 text-blue-700",
  salon: "bg-pink-100 text-pink-700",
  retail: "bg-purple-100 text-purple-700",
  other: "bg-gray-100 text-gray-700",
};

const PIE_COLORS = ["#6366f1", "#f59e0b", "#10b981", "#3b82f6", "#ec4899", "#6b7280"];

export default function DashboardClient() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("overview");
  const [stats, setStats] = useState<Stats | null>(null);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);

  // Chat state
  const [chatBusiness, setChatBusiness] = useState<Business | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Edit state
  const [editingBiz, setEditingBiz] = useState<Business | null>(null);
  const [editHours, setEditHours] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editFaqs, setEditFaqs] = useState("");
  const [inlineChatBiz, setInlineChatBiz] = useState<Business | null>(null);
  const [inlineMessages, setInlineMessages] = useState<ChatMessage[]>([]);
  const [inlineInput, setInlineInput] = useState("");
  const [inlineLoading, setInlineLoading] = useState(false);
  const [inlineSession, setInlineSession] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const auth = localStorage.getItem("localvox_auth");
      if (!auth) {
        router.push("/login");
        return;
      }
    }
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [s, b] = await Promise.all([api.getStats(), api.getBusinesses()]);
      setStats(s);
      setBusinesses(b);
      if (b.length > 0 && !chatBusiness) {
        setChatBusiness(b[0]);
      }
    } catch {
      toast.error("Failed to load data from API");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const handleLogout = () => {
    localStorage.removeItem("localvox_auth");
    router.push("/login");
  };

  const sendChat = async () => {
    if (!chatInput.trim() || !chatBusiness || chatLoading) return;
    const msg = chatInput.trim();
    setChatInput("");
    setChatLoading(true);
    setChatMessages((prev) => [...prev, { role: "user", content: msg, ts: new Date().toISOString() }]);
    try {
      const res = await api.chat(chatBusiness.id, sessionId, msg);
      setSessionId(res.session_id);
      setChatMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.response, intent: res.intent, ts: new Date().toISOString() },
      ]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, I couldn't connect to the AI. Please try again.", ts: new Date().toISOString() },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const sendInlineChat = async (biz: Business) => {
    if (!inlineInput.trim() || inlineLoading) return;
    const msg = inlineInput.trim();
    setInlineInput("");
    setInlineLoading(true);
    setInlineMessages((prev) => [...prev, { role: "user", content: msg, ts: new Date().toISOString() }]);
    try {
      const res = await api.chat(biz.id, inlineSession, msg);
      setInlineSession(res.session_id);
      setInlineMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.response, intent: res.intent, ts: new Date().toISOString() },
      ]);
    } catch {
      setInlineMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Connection error. Please try again.", ts: new Date().toISOString() },
      ]);
    } finally {
      setInlineLoading(false);
    }
  };

  const startInlineChat = (biz: Business) => {
    setInlineChatBiz(biz);
    setInlineMessages([]);
    setInlineSession(null);
    setInlineInput("");
  };

  const saveEdit = async (biz: Business) => {
    try {
      let faqs = biz.faqs;
      if (editFaqs) {
        try { faqs = JSON.parse(editFaqs); } catch { /* keep original */ }
      }
      await api.updateBusiness(biz.id, {
        hours: editHours || biz.hours,
        description: editDesc || biz.description,
        faqs,
      });
      toast.success("Business updated successfully");
      setEditingBiz(null);
      loadData();
    } catch {
      toast.error("Failed to update business");
    }
  };

  const tabs = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "businesses", label: "Businesses", icon: Building2 },
    { id: "chat", label: "Live Chat Demo", icon: MessageSquare },
    { id: "analytics", label: "Analytics", icon: BarChart2 },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500">Loading LocalVox...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Toaster richColors position="top-right" />

      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 flex flex-col fixed top-0 bottom-0 left-0 z-10">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold">LV</span>
            </div>
            <div>
              <p className="text-white font-bold text-lg leading-none">LocalVox</p>
              <p className="text-slate-500 text-xs mt-0.5">AI Receptionist</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
                  activeTab === tab.id
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-white hover:bg-slate-800"
                )}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 text-sm font-medium transition-all"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
          <p className="text-slate-600 text-xs text-center mt-3">BuildwithAiGiri · MVP #26</p>
        </div>
      </aside>

      {/* Main content */}
      <main className="ml-64 flex-1 p-8 min-h-screen">
        {/* TAB 1: Overview */}
        {activeTab === "overview" && stats && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-slate-900">Overview</h1>
              <button
                onClick={loadData}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-all"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
            </div>

            {/* Stat cards */}
            <div className="grid grid-cols-4 gap-4">
              {[
                { label: "Active Businesses", value: stats.total_businesses, icon: Building2, color: "text-indigo-600", bg: "bg-indigo-50" },
                { label: "Total Queries", value: stats.total_queries, icon: MessageSquare, color: "text-emerald-600", bg: "bg-emerald-50" },
                { label: "Queries Today", value: stats.queries_today, icon: Activity, color: "text-amber-600", bg: "bg-amber-50" },
                { label: "Avg Response (ms)", value: Math.round(stats.avg_response_time_ms), icon: Zap, color: "text-pink-600", bg: "bg-pink-50" },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                    <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-4", stat.bg)}>
                      <Icon className={cn("w-5 h-5", stat.color)} />
                    </div>
                    <p className="text-3xl font-bold text-slate-900">{stat.value.toLocaleString()}</p>
                    <p className="text-sm text-slate-500 mt-1">{stat.label}</p>
                  </div>
                );
              })}
            </div>

            {/* Bar chart: queries per business */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Queries by Day</h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={stats.queries_by_day}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#94a3b8" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#94a3b8" }} />
                  <Tooltip contentStyle={{ borderRadius: "12px", border: "none", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }} />
                  <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Intent distribution table */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Intent Distribution</h2>
              <div className="space-y-3">
                {Object.entries(stats.intent_distribution).map(([intent, count]) => (
                  <div key={intent} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: INTENT_COLORS[intent] || "#6b7280" }}
                      />
                      <span className="text-sm font-medium text-slate-700 capitalize">{intent}</span>
                    </div>
                    <span className="text-sm font-bold text-slate-900">{count}</span>
                  </div>
                ))}
                {Object.keys(stats.intent_distribution).length === 0 && (
                  <p className="text-slate-400 text-sm">No queries yet. Try the Live Chat Demo!</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Businesses */}
        {activeTab === "businesses" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold text-slate-900">Businesses</h1>
            <div className="grid grid-cols-2 gap-4">
              {businesses.map((biz) => (
                <div key={biz.id} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                  {editingBiz?.id === biz.id ? (
                    <div className="space-y-3">
                      <h3 className="font-bold text-slate-900">{biz.name}</h3>
                      <div>
                        <label className="text-xs text-slate-500 font-medium">Hours</label>
                        <input
                          value={editHours}
                          onChange={(e) => setEditHours(e.target.value)}
                          className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm"
                          placeholder={biz.hours}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-500 font-medium">Description</label>
                        <textarea
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm"
                          rows={2}
                          placeholder={biz.description}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-500 font-medium">FAQs (JSON)</label>
                        <textarea
                          value={editFaqs}
                          onChange={(e) => setEditFaqs(e.target.value)}
                          className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono"
                          rows={3}
                          placeholder={JSON.stringify(biz.faqs, null, 2)}
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => saveEdit(biz)}
                          className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingBiz(null)}
                          className="px-4 py-2 bg-slate-100 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-200"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-bold text-slate-900">{biz.name}</h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium capitalize", TYPE_COLORS[biz.type] || TYPE_COLORS.other)}>
                              {biz.type}
                            </span>
                            <span className={cn(
                              "text-xs px-2 py-0.5 rounded-full font-medium",
                              biz.status === "active" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"
                            )}>
                              {biz.status}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-slate-500 text-sm mb-4">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{biz.hours}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setEditingBiz(biz);
                            setEditHours(biz.hours);
                            setEditDesc(biz.description);
                            setEditFaqs(JSON.stringify(biz.faqs, null, 2));
                          }}
                          className="flex-1 px-3 py-2 bg-slate-100 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-200 transition-all"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => {
                            startInlineChat(biz);
                            setInlineChatBiz(biz);
                          }}
                          className="flex-1 px-3 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-all"
                        >
                          Test Chat
                        </button>
                      </div>

                      {/* Inline chat panel */}
                      {inlineChatBiz?.id === biz.id && (
                        <div className="mt-4 border-t border-slate-100 pt-4">
                          <div className="flex items-center justify-between mb-3">
                            <p className="text-xs font-medium text-slate-500">Chat with {biz.name} AI</p>
                            <button
                              onClick={() => setInlineChatBiz(null)}
                              className="text-slate-400 hover:text-slate-600 text-xs"
                            >
                              Close
                            </button>
                          </div>
                          <div className="bg-slate-50 rounded-xl p-3 max-h-40 overflow-y-auto space-y-2 mb-3">
                            {inlineMessages.length === 0 && (
                              <p className="text-slate-400 text-xs text-center">Say hello to test the AI</p>
                            )}
                            {inlineMessages.map((m, i) => (
                              <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                                <div className={cn(
                                  "max-w-[80%] px-3 py-2 rounded-xl text-xs",
                                  m.role === "user" ? "bg-indigo-600 text-white" : "bg-white text-slate-700 border border-slate-100"
                                )}>
                                  {m.content}
                                </div>
                              </div>
                            ))}
                            {inlineLoading && (
                              <div className="flex justify-start">
                                <div className="bg-white border border-slate-100 rounded-xl px-3 py-2">
                                  <div className="flex gap-1">
                                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <input
                              value={inlineInput}
                              onChange={(e) => setInlineInput(e.target.value)}
                              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendInlineChat(biz)}
                              placeholder="Ask something..."
                              className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            />
                            <button
                              onClick={() => sendInlineChat(biz)}
                              disabled={inlineLoading}
                              className="px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: Live Chat Demo */}
        {activeTab === "chat" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Live Chat Demo</h1>
                <p className="text-slate-500 text-sm mt-1">Experience the AI receptionist in action</p>
              </div>
              <div className="flex items-center gap-3">
                <select
                  value={chatBusiness?.id || ""}
                  onChange={(e) => {
                    const biz = businesses.find((b) => b.id === Number(e.target.value));
                    setChatBusiness(biz || null);
                    setChatMessages([]);
                    setSessionId(null);
                  }}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  {businesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => { setChatMessages([]); setSessionId(null); }}
                  className="flex items-center gap-2 px-4 py-2 border border-slate-200 bg-white text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50 transition-all"
                >
                  <RefreshCw className="w-4 h-4" />
                  New Conversation
                </button>
              </div>
            </div>

            {chatBusiness && (
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 flex flex-col" style={{ height: "calc(100vh - 220px)" }}>
                {/* Chat header */}
                <div className="p-4 border-b border-slate-100 flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
                    <span className="text-indigo-600 font-bold text-sm">{chatBusiness.name.charAt(0)}</span>
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">{chatBusiness.name}</p>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                      <span className="text-xs text-slate-500">AI Receptionist · Online</span>
                    </div>
                  </div>
                  <div className="ml-auto">
                    <span className={cn("text-xs px-3 py-1 rounded-full font-medium capitalize", TYPE_COLORS[chatBusiness.type] || TYPE_COLORS.other)}>
                      {chatBusiness.type}
                    </span>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {chatMessages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                      <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mb-4">
                        <MessageSquare className="w-8 h-8 text-indigo-600" />
                      </div>
                      <p className="text-slate-700 font-semibold mb-1">Start a conversation</p>
                      <p className="text-slate-400 text-sm max-w-sm">
                        Ask about hours, booking, menu, or anything about {chatBusiness.name}
                      </p>
                      <div className="flex flex-wrap gap-2 mt-4 justify-center">
                        {["What are your hours?", "Can I make a reservation?", "What do you offer?"].map((q) => (
                          <button
                            key={q}
                            onClick={() => { setChatInput(q); }}
                            className="px-3 py-1.5 bg-indigo-50 text-indigo-700 text-sm rounded-full hover:bg-indigo-100 transition-all border border-indigo-100"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {chatMessages.map((msg, i) => (
                    <div key={i} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
                      <div className={cn(
                        "max-w-[70%] space-y-1"
                      )}>
                        <div className={cn(
                          "px-4 py-3 rounded-2xl text-sm",
                          msg.role === "user"
                            ? "bg-indigo-600 text-white rounded-br-md"
                            : "bg-slate-100 text-slate-800 rounded-bl-md"
                        )}>
                          {msg.content}
                        </div>
                        {msg.role === "assistant" && msg.intent && (
                          <div className="flex items-center gap-2 pl-1">
                            <span
                              className="text-xs px-2 py-0.5 rounded-full font-medium capitalize text-white"
                              style={{ backgroundColor: INTENT_COLORS[msg.intent] || "#6b7280" }}
                            >
                              {msg.intent}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                  {chatLoading && (
                    <div className="flex justify-start">
                      <div className="bg-slate-100 rounded-2xl rounded-bl-md px-4 py-3">
                        <div className="flex gap-1 items-center">
                          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Input */}
                <div className="p-4 border-t border-slate-100">
                  <div className="flex gap-3">
                    <input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendChat()}
                      placeholder={`Ask ${chatBusiness.name} AI anything...`}
                      className="flex-1 px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50"
                    />
                    <button
                      onClick={sendChat}
                      disabled={chatLoading || !chatInput.trim()}
                      className="px-4 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-all"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Analytics */}
        {activeTab === "analytics" && stats && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Analytics</h1>
                <div className="mt-1 inline-flex items-center gap-1.5 bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full">
                  <span className="text-xs text-indigo-700 font-medium">Starter Plan</span>
                  <span className="text-xs text-indigo-400">· Upgrade for advanced insights</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              {/* Pie: Intent distribution */}
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                <h2 className="text-lg font-bold text-slate-900 mb-4">Intent Distribution</h2>
                {Object.keys(stats.intent_distribution).length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={Object.entries(stats.intent_distribution).map(([name, value]) => ({ name, value }))}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {Object.keys(stats.intent_distribution).map((key, index) => (
                          <Cell key={key} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-48 text-slate-400 text-sm">
                    No data yet — start chatting to see analytics!
                  </div>
                )}
              </div>

              {/* Line: Queries by day */}
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                <h2 className="text-lg font-bold text-slate-900 mb-4">Queries (Last 7 Days)</h2>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={stats.queries_by_day}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
                    <Tooltip contentStyle={{ borderRadius: "12px", border: "none", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }} />
                    <Line type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2} dot={{ r: 4, fill: "#6366f1" }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Summary stats */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Performance Summary</h2>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-4 bg-slate-50 rounded-xl">
                  <p className="text-2xl font-bold text-indigo-600">{stats.total_queries}</p>
                  <p className="text-sm text-slate-500 mt-1">Total Queries</p>
                </div>
                <div className="text-center p-4 bg-slate-50 rounded-xl">
                  <p className="text-2xl font-bold text-emerald-600">{Math.round(stats.avg_response_time_ms)}ms</p>
                  <p className="text-sm text-slate-500 mt-1">Avg Response Time</p>
                </div>
                <div className="text-center p-4 bg-slate-50 rounded-xl">
                  <p className="text-2xl font-bold text-amber-600">{stats.queries_today}</p>
                  <p className="text-sm text-slate-500 mt-1">Today&apos;s Queries</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
