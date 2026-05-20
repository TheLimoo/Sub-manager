"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Subscription } from "@/lib/db";
import { motion, AnimatePresence } from "motion/react";
import { 
  Check, 
  Copy, 
  QrCode, 
  Cpu, 
  Clock, 
  Database, 
  Network, 
  ExternalLink, 
  ShieldCheck, 
  AlertTriangle, 
  HelpCircle,
  Smartphone,
  Laptop,
  ArrowUpRight,
  RefreshCw,
  Eye,
  EyeOff
} from "lucide-react";

interface SubscriberViewClientProps {
  initialSub: Subscription;
}

export default function SubscriberViewClient({ initialSub }: SubscriberViewClientProps) {
  const [sub, setSub] = useState<Subscription>(initialSub);
  const [isMounted, setIsMounted] = useState(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedRaw, setCopiedRaw] = useState(false);
  const [copiedConfigId, setCopiedConfigId] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(true);
  const [activeTab, setActiveTab] = useState<"android" | "ios" | "desktop">("android");
  const [isLoading, setIsLoading] = useState(false);
  const [revealConfigs, setRevealConfigs] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
      setCurrentTime(Date.now());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const subLink = isMounted ? `${window.location.origin}/api/sub/${initialSub.id}` : "";


  // Read latest info from API on user manual refresh
  const handleRefresh = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/subscriptions/${initialSub.id}`);
      if (res.ok) {
        const data = await res.json();
        setSub(data);
      }
    } catch (err) {
      console.error("Failed to refresh status", err);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string, type: "link" | "raw" | string) => {
    navigator.clipboard.writeText(text);
    if (type === "link") {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } else if (type === "raw") {
      setCopiedRaw(true);
      setTimeout(() => setCopiedRaw(false), 2000);
    } else {
      setCopiedConfigId(type);
      setTimeout(() => setCopiedConfigId(null), 2000);
    }
  };

  // Safe percentage calculation
  const limitGb = sub.dataLimitGb;
  const usedGb = sub.dataUsedGb;
  const isInfinite = limitGb === "infinite";
  const usedPercent = isInfinite ? 0 : Math.min(100, Math.max(0, (usedGb / (limitGb as number)) * 100));
  const remainingGb = isInfinite ? "Unlimited" : Math.max(0, (limitGb as number) - usedGb).toFixed(1);

  // Status badge details
  const getStatusBadge = () => {
    const isExceeded = !isInfinite && usedGb >= (limitGb as number);
    const activeTime = currentTime || 1782240000000; // stable landmark timestamp to guarantee purity
    const isExpired = sub.expiryDate !== "never" && new Date(sub.expiryDate).getTime() < activeTime;

    if (sub.status === "suspended") {
      return (
        <span id="badge-suspended" className="px-3 py-1 text-xs font-semibold rounded-full bg-red-500/10 text-red-400 border border-red-500/30 flex items-center gap-1.5 shadow-[0_0_12px_rgba(239,68,68,0.1)]">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
          Suspended by Admin
        </span>
      );
    } else if (sub.status === "expired" || isExpired) {
      return (
        <span id="badge-expired" className="px-3 py-1 text-xs font-semibold rounded-full bg-zinc-500/10 text-zinc-400 border border-zinc-500/30 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
          Expired
        </span>
      );
    } else if (isExceeded) {
      return (
        <span id="badge-limit" className="px-3 py-1 text-xs font-semibold rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center gap-1.5 shadow-[0_0_12px_rgba(245,158,11,0.1)]">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
          Quota Limit Reached
        </span>
      );
    } else {
      return (
        <span id="badge-active" className="px-3 py-1 text-xs font-semibold rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5 shadow-[0_0_12px_rgba(16,185,129,0.1)]">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Active
        </span>
      );
    }
  };

  // Expiry date format
  const getExpiryText = () => {
    if (sub.expiryDate === "never" || !sub.expiryDate) {
      return "Lifetime / Never Expire";
    }
    const expDate = new Date(sub.expiryDate);
    const activeTime = currentTime || 1782240000000;
    const distance = expDate.getTime() - activeTime;
    if (distance < 0) {
      return `Expired on ${expDate.toLocaleDateString()}`;
    }
    const days = Math.ceil(distance / (1000 * 60 * 60 * 24));
    return `${expDate.toLocaleDateString()} (${days} days left)`;
  };

  return (
    <div id="pub-sub-root" className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-teal-500/30 selection:text-teal-200">
      
      {/* Background patterns */}
      <div className="absolute top-0 left-0 right-0 h-96 bg-gradient-to-b from-teal-950/15 via-transparent to-transparent pointer-events-none" />
      <div className="absolute top-40 inset-x-0 mx-auto w-full max-w-4xl h-80 bg-teal-500/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Mini Top Banner */}
      <header id="pub-header" className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-teal-600 to-emerald-400 flex items-center justify-center font-bold text-white text-sm shadow-[0_0_15px_rgba(20,184,166,0.3)]">
              SV
            </div>
            <span className="font-bold tracking-tight text-white font-sans text-md">SubVessel Subscriber Premium Hub</span>
          </div>

          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-all active:scale-95 disabled:opacity-50"
            title="Refresh subscription status"
          >
            <RefreshCw size={16} className={isLoading ? "animate-spin text-teal-400" : ""} />
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 relative">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-6"
        >
          {/* Main Card */}
          <div id="sub-status-card" className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 md:p-8 backdrop-blur-md shadow-2xl relative overflow-hidden">
            {/* Top Badge bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/60 pb-6 mb-6">
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-widest text-teal-400 font-semibold font-mono">Premium VPN Subscription</p>
                <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight leading-none">{sub.name}</h1>
              </div>
              <div className="flex items-center gap-2">
                {getStatusBadge()}
              </div>
            </div>

            {/* Quota & Dates Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Traffic quota */}
              <div className="space-y-3.5 bg-slate-950/40 border border-slate-800/40 p-5 rounded-xl">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Database size={16} className="text-teal-400" />
                    <span>Data Limit Status</span>
                  </div>
                  <span className="font-mono text-xs text-slate-500">
                    {usedGb.toFixed(1)} GB / {isInfinite ? "Unlimited" : `${limitGb} GB`}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="space-y-1.5">
                  <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden relative">
                    {isInfinite ? (
                      <motion.div
                        initial={{ left: "-100%" }}
                        animate={{ left: "100%" }}
                        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                        className="absolute top-0 bottom-0 w-1/2 bg-gradient-to-r from-teal-500/50 via-emerald-400 to-teal-500/50 rounded-full"
                      />
                    ) : (
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${usedPercent}%` }}
                        transition={{ duration: 0.8 }}
                        className={`h-full rounded-full transition-all duration-300 ${
                          usedPercent > 90 ? "bg-red-500" : usedPercent > 70 ? "bg-amber-500" : "bg-gradient-to-r from-teal-500 to-emerald-400"
                        }`}
                      />
                    )}
                  </div>
                  
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-400">{usedPercent.toFixed(0)}% Used</span>
                    <span className={usedPercent > 90 ? "text-red-400 font-semibold" : usedPercent > 70 ? "text-amber-400" : "text-emerald-400"}>
                      {isInfinite ? "♾️ Remaining" : `${remainingGb} GB Remaining`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Expire and Server count */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-950/40 border border-slate-800/40 p-4 rounded-xl flex flex-col justify-between">
                  <div className="flex items-center gap-2 text-slate-400 text-xs">
                    <Clock size={14} className="text-teal-400" />
                    <span>Expiry Timeline</span>
                  </div>
                  <div className="mt-2">
                    <p className="text-xs text-slate-500 font-mono">End Date</p>
                    <p className="text-sm font-semibold text-slate-200 mt-0.5 line-clamp-1">
                      {sub.expiryDate === "never" ? "Never" : new Date(sub.expiryDate).toLocaleDateString()}
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2 font-mono truncate">{getExpiryText()}</p>
                </div>

                <div className="bg-slate-950/40 border border-slate-800/40 p-4 rounded-xl flex flex-col justify-between">
                  <div className="flex items-center gap-2 text-slate-400 text-xs">
                    <Network size={14} className="text-teal-400" />
                    <span>VPN Configurations</span>
                  </div>
                  <div className="mt-2">
                    <p className="text-xs text-slate-500 font-mono">Server Count</p>
                    <p className="text-3xl font-extrabold text-blue-400 tracking-tight mt-0.5">{sub.configs.length}</p>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2 font-mono">Configured protocols</p>
                </div>
              </div>
            </div>

            {/* Config shareable link input */}
            <div className="mt-8 pt-6 border-t border-slate-800/60 space-y-3">
              <label className="text-xs font-bold font-mono tracking-wider text-slate-400 uppercase flex items-center gap-1.5">
                <span>⚡ YOUR SECURE SUBSCRIPTION LINK</span>
                <span title="Copy this link into your favorite VPN client import menu">
                  <HelpCircle size={13} className="text-slate-500" />
                </span>
              </label>
              
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={subLink || "Generating..."}
                  className="w-full bg-slate-950/80 border border-slate-800 hover:border-slate-700/80 focus:outline-none focus:border-teal-500 rounded-xl px-4 py-3.5 text-xs text-slate-300 font-mono transition-colors"
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                />
                
                <button
                  onClick={() => copyToClipboard(subLink, "link")}
                  className={`px-5 py-3.5 rounded-xl font-medium text-xs transition-all active:scale-95 flex items-center justify-center gap-2 shadow-md ${
                    copiedLink 
                      ? "bg-emerald-600 text-white shadow-emerald-900/10" 
                      : "bg-teal-500 hover:bg-teal-400 text-slate-950 hover:shadow-teal-500/10"
                  }`}
                >
                  {copiedLink ? <Check size={16} /> : <Copy size={16} />}
                  <span className="hidden sm:inline">{copiedLink ? "Copied" : "Copy Sub URL"}</span>
                </button>
              </div>
              <p className="text-[11px] text-slate-400 font-mono leading-relaxed">
                ℹ️ Paste this address in client apps like <b>Karing</b>, <b>v2rayNG</b>, or <b>Hiddify</b> to sync current servers automatically.
              </p>
            </div>
          </div>

          {/* QR Code & Raw configs container */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
            
            {/* QR Code side */}
            <div className="md:col-span-2 bg-slate-900/60 border border-slate-800/80 p-6 rounded-2xl flex flex-col items-center justify-center text-center relative overflow-hidden">
              <div className="flex items-center justify-between w-full mb-4">
                <span className="text-xs font-bold font-mono text-slate-400 uppercase flex items-center gap-1.5">
                  <QrCode size={14} className="text-teal-400" />
                  QR Scan Import
                </span>

                <button
                  onClick={() => setShowQr(!showQr)}
                  className="text-xs text-teal-400 hover:text-teal-300 font-mono"
                >
                  {showQr ? "Hide" : "Show"}
                </button>
              </div>

              {showQr && subLink ? (
                <div className="space-y-4">
                  <div className="p-3.5 bg-white rounded-xl shadow-lg relative aspect-square w-48 h-48 mx-auto flex items-center justify-center border border-slate-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(subLink)}`}
                      alt="Subscription QR"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <p className="text-xs text-slate-400 font-mono max-w-[220px] mx-auto leading-relaxed">
                    Scan with camera or VPN client to import subscription directly on your smartphone.
                  </p>
                </div>
              ) : (
                <div className="h-48 flex items-center justify-center text-slate-500">
                  <p className="text-xs font-mono">QR Code is hidden</p>
                </div>
              )}
            </div>

            {/* Raw configs preview / Individual copy */}
            <div className="md:col-span-3 bg-slate-900/60 border border-slate-800/80 p-6 rounded-2xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-bold font-mono text-slate-400 uppercase flex items-center gap-1.5">
                    <Cpu size={14} className="text-teal-400" />
                    Configs Inside Sub
                  </span>

                  <button
                    onClick={() => setRevealConfigs(!revealConfigs)}
                    className="flex items-center gap-1 text-xs text-teal-400 hover:text-teal-300 font-mono transition-colors"
                  >
                    {revealConfigs ? <EyeOff size={13} /> : <Eye size={13} />}
                    <span>{revealConfigs ? "Hide Details" : `Show (${sub.configs.length})`}</span>
                  </button>
                </div>

                <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                  {sub.configs.map((conf, index) => (
                    <div key={conf.id || index} className="bg-slate-950/60 hover:bg-slate-950 border border-slate-800/40 p-3 rounded-xl flex items-center justify-between gap-3 text-xs transition-all">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-[10px] uppercase px-1.5 py-0.5 rounded bg-teal-500/10 text-teal-300 border border-teal-500/20 font-mono">
                            {conf.type}
                          </span>
                          <span className="font-medium text-slate-200 font-sans truncate block">{conf.name}</span>
                        </div>
                        {revealConfigs && (
                          <span className="text-[10px] text-slate-400 font-mono line-clamp-1 block select-all break-all mt-1">
                            {conf.raw}
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => copyToClipboard(conf.raw, conf.id)}
                        className={`p-2 rounded-lg transition-all active:scale-90 flex-shrink-0 ${
                          copiedConfigId === conf.id 
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" 
                            : "bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white"
                        }`}
                        title="Copy configuration link"
                      >
                        {copiedConfigId === conf.id ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                    </div>
                  ))}

                  {sub.configs.length === 0 && (
                    <p className="text-xs text-slate-500 text-center py-6 font-mono">No servers configured for this subscription.</p>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800/50 mt-4 flex justify-between items-center gap-4">
                <span className="text-[10px] uppercase font-mono text-slate-500">Bulk operations</span>
                
                <button
                  onClick={() => {
                    const allRaws = sub.configs.map((c) => c.raw).join("\n");
                    copyToClipboard(allRaws, "raw");
                  }}
                  disabled={sub.configs.length === 0}
                  className={`inline-flex items-center gap-1.5 justify-center px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                    copiedRaw 
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" 
                      : "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                  }`}
                >
                  {copiedRaw ? (
                    <>
                      <Check size={14} />
                      Raw Copied
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      Copy All Raw Configs
                    </>
                  )}
                </button>
              </div>
            </div>

          </div>

          {/* Import Setup Guides (highly curated per request) */}
          <div id="guides-container" className="bg-slate-900/60 border border-slate-800/80 p-6 md:p-8 rounded-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/40 pb-5 mb-5">
              <div className="space-y-0.5">
                <h3 className="text-md font-bold text-white flex items-center gap-2">
                  <ShieldCheck size={18} className="text-teal-400" />
                  How to Import Subscription into VPN Software
                </h3>
                <p className="text-xs text-slate-400">Step-by-step guidance for premium clients</p>
              </div>

              {/* Guide tabs standard UI */}
              <div className="flex bg-slate-950 border border-slate-800 p-1 rounded-xl">
                <button
                  onClick={() => setActiveTab("android")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium font-mono transition-all flex items-center gap-1.5 ${
                    activeTab === "android" ? "bg-teal-500 text-slate-950 font-bold" : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Smartphone size={13} />
                  Android
                </button>

                <button
                  onClick={() => setActiveTab("ios")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium font-mono transition-all flex items-center gap-1.5 ${
                    activeTab === "ios" ? "bg-teal-500 text-slate-950 font-bold" : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Smartphone size={13} />
                  iOS
                </button>

                <button
                  onClick={() => setActiveTab("desktop")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium font-mono transition-all flex items-center gap-1.5 ${
                    activeTab === "desktop" ? "bg-teal-500 text-slate-950 font-bold" : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Laptop size={13} />
                  PC/Mac
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, x: 5 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -5 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                {activeTab === "android" && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    
                    {/* Karing GUIDE */}
                    <div className="bg-slate-950/40 border border-slate-800/40 p-4 rounded-xl flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <span className="font-bold text-xs text-emerald-400 font-mono">1. KARING App</span>
                          <span className="text-[10px] text-zinc-500 bg-zinc-800/10 border border-zinc-800 rounded px-1 text-right">Highly Rec</span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                          Modern elegant VPN client supporting VMess, VLESS Reality, Trojan and easy auto-updater.
                        </p>
                        <ol className="text-[11px] text-slate-400 list-decimal pl-4 mt-3 space-y-1 font-mono">
                          <li>Click &ldquo;Copy Sub URL&rdquo; above.</li>
                          <li>Open Karing client on phone.</li>
                          <li>Go to <b>Profiles</b> → Click <b>+ (Add)</b>.</li>
                          <li>Paste URL in URL field, name &ldquo;SubVessel&rdquo;.</li>
                          <li>Tap <b>Save</b>, then tap update &amp; activate profile!</li>
                        </ol>
                      </div>
                      <a href="https://play.google.com/store/apps/details?id=com.karing" target="_blank" rel="noreferrer" className="mt-4 text-xs text-teal-400 hover:text-teal-300 font-medium inline-flex items-center gap-1 font-mono">
                        Get Karing (PlayStore) <ArrowUpRight size={12} />
                      </a>
                    </div>

                    {/* V2rayNG GUIDE */}
                    <div className="bg-slate-950/40 border border-slate-800/40 p-4 rounded-xl flex flex-col justify-between">
                      <div>
                        <span className="font-bold text-xs text-teal-300 font-mono">2. V2RAYNG App</span>
                        <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                          The most popular original lightweight android client. Multi-protocol speed testing.
                        </p>
                        <ol className="text-[11px] text-slate-400 list-decimal pl-4 mt-3 space-y-1 font-mono">
                          <li>Copy Sub URL from Top.</li>
                          <li>Open v2rayNG → Open side menu.</li>
                          <li>Tap <b>Subscription settings</b>.</li>
                          <li>Tap <b>+ Plus icon</b> → Paste link, set remarks.</li>
                          <li>Back to homepage → Tap top-right 3-dots → Tap <b>Update subscription</b>.</li>
                        </ol>
                      </div>
                      <a href="https://github.com/2dust/v2rayNG/releases" target="_blank" rel="noreferrer" className="mt-4 text-xs text-teal-400 hover:text-teal-300 font-medium inline-flex items-center gap-1 font-mono">
                        Get v2rayNG (GitHub) <ArrowUpRight size={12} />
                      </a>
                    </div>

                    {/* Hiddify GUIDE */}
                    <div className="bg-slate-950/40 border border-slate-800/40 p-4 rounded-xl flex flex-col justify-between">
                      <div>
                        <span className="font-bold text-xs text-blue-300 font-mono">3. HIDDIFY App</span>
                        <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                          Zero-configuration client. Clean full-English layout, multi-regional latency sort.
                        </p>
                        <ol className="text-[11px] text-slate-400 list-decimal pl-4 mt-3 space-y-1 font-mono">
                          <li>Copy Sub URL.</li>
                          <li>Open Hiddify.</li>
                          <li>Tap <b>Add Profile</b> button on screen.</li>
                          <li>Select <b>Add from Clipboard</b> or paste manually.</li>
                          <li>Press <b>Connect</b> button and enjoy!</li>
                        </ol>
                      </div>
                      <a href="https://github.com/hiddify/hiddify-next/releases" target="_blank" rel="noreferrer" className="mt-4 text-xs text-teal-400 hover:text-teal-300 font-medium inline-flex items-center gap-1 font-mono">
                        Get Hiddify App <ArrowUpRight size={12} />
                      </a>
                    </div>

                  </div>
                )}

                {activeTab === "ios" && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    
                    {/* Shadowrocket GUIDE */}
                    <div className="bg-slate-950/40 border border-slate-800/40 p-4 rounded-xl flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <span className="font-bold text-xs text-emerald-400 font-mono">1. Shadowrocket</span>
                          <span className="text-[10px] text-teal-400 bg-teal-500/10 rounded px-1 font-bold">Standard</span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                          Most popular premium client for iOS. Offers excellent rule settings and traffic metrics.
                        </p>
                        <ol className="text-[11px] text-slate-400 list-decimal pl-4 mt-3 space-y-1 font-mono">
                          <li>Copy the Subscription URL.</li>
                          <li>Open Shadowrocket on iOS.</li>
                          <li>Tap <b>+ Plus</b> in upper right corner.</li>
                          <li>Change Type to <b>&ldquo;Subscribe&rdquo;</b>.</li>
                          <li>Paste URL in &ldquo;URL&rdquo; text box, save.</li>
                        </ol>
                      </div>
                      <span className="mt-4 text-[10px] text-slate-500 font-mono italic">Needs paid AppStore account</span>
                    </div>

                    {/* Streisand GUIDE */}
                    <div className="bg-slate-950/40 border border-slate-800/40 p-4 rounded-xl flex flex-col justify-between">
                      <div>
                        <span className="font-bold text-xs text-sky-300 font-mono">2. Streisand</span>
                        <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                          Elegant, beautiful iOS subscription manager, supports multi-country testing.
                        </p>
                        <ol className="text-[11px] text-slate-400 list-decimal pl-4 mt-3 space-y-1 font-mono">
                          <li>Copy Sub URL.</li>
                          <li>Open Streisand → Tap &ldquo;+&rdquo;.</li>
                          <li>Choose <b>&ldquo;Subscribe&rdquo;</b> or <b>&ldquo;Link&rdquo;</b>.</li>
                          <li>Paste link, set remark title.</li>
                          <li>Slide down to refresh configs list.</li>
                        </ol>
                      </div>
                      <span className="mt-4 text-[10px] text-slate-500 font-mono italic">Available on AppStore</span>
                    </div>

                    {/* Karing iOS */}
                    <div className="bg-slate-950/40 border border-slate-800/40 p-4 rounded-xl flex flex-col justify-between">
                      <div>
                        <span className="font-bold text-xs text-amber-300 font-mono">3. KARING iOS</span>
                        <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                          Free modern multiplatform client. Supports easy dark mode &amp; low battery drain.
                        </p>
                        <ol className="text-[11px] text-slate-400 list-decimal pl-4 mt-3 space-y-1 font-mono">
                          <li>Copy Sub URL.</li>
                          <li>Open Karing → Profiles.</li>
                          <li>Tap <b>Add By URL</b>.</li>
                          <li>Paste Link, sync configs.</li>
                          <li>Toggle status indicator on.</li>
                        </ol>
                      </div>
                      <span className="mt-4 text-[10px] text-slate-500 font-mono italic">Free AppStore install</span>
                    </div>

                  </div>
                )}

                {activeTab === "desktop" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    
                    {/* v2rayN GUIDE */}
                    <div className="bg-slate-950/40 border border-slate-800/40 p-4 rounded-xl">
                      <span className="font-bold text-xs text-emerald-400 font-mono">v2rayN (Windows Client)</span>
                      <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                        Extremely robust, standard client for desktop users. Full system proxy rules.
                      </p>
                      <ol className="text-[11px] text-slate-400 list-decimal pl-4 mt-3 space-y-1 font-mono">
                        <li>Copy the Subscription URL from page.</li>
                        <li>Open v2rayN → Click <b>Subscription Group</b> (订阅分组) → <b>Subscription list settings</b>.</li>
                        <li>Click <b>Add</b> → Enter name and paste URL in Url space → Click Save.</li>
                        <li>Back to homepage → Under Subscription Group click <b>Update subscription</b>.</li>
                      </ol>
                    </div>

                    {/* Nekoray / Hiddify Desktop */}
                    <div className="bg-slate-950/40 border border-slate-800/40 p-4 rounded-xl">
                      <span className="font-bold text-xs text-teal-300 font-mono">Nekoray / Hiddify (Windows &amp; macOS)</span>
                      <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                        Modern cross-platform cores (Clash-meta / Sing-box) client with global system helper.
                      </p>
                      <ol className="text-[11px] text-slate-400 list-decimal pl-4 mt-3 space-y-1 font-mono">
                        <li>Copy the Subscription URL.</li>
                        <li>Open Hiddify/Nekoray program.</li>
                        <li>In Hiddify, click <b>Add Profile</b> → paste URL.</li>
                        <li>In Nekoray, go to <b>Preferences</b> → Group → Add Type: Link, paste URL inside list.</li>
                        <li>Update Group to fetch live proxies instantly.</li>
                      </ol>
                    </div>

                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Quick link back */}
          <div className="text-center pt-8">
            <Link href="/" className="text-xs text-slate-500 hover:text-teal-400 hover:underline transition-all">
              🛡️ Powered by SubVessel Manager Panel • Back to Admin Deck
            </Link>
          </div>

        </motion.div>
      </main>
    </div>
  );
}
