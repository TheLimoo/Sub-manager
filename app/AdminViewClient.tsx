"use client";

import React, { useState, useEffect, useRef } from "react";
import { Subscription, VpnConfig } from "@/lib/db";
import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";
import { 
  Users, 
  Plus, 
  Trash2, 
  Save, 
  FileDown, 
  FileUp, 
  RefreshCcw, 
  Search, 
  Check, 
  AlertCircle, 
  ExternalLink, 
  Layers, 
  Key, 
  Database, 
  Settings, 
  Activity, 
  Copy, 
  Sparkles,
  Link2,
  HelpCircle,
  Clock,
  Menu,
  X,
  PlusCircle,
  ArrowRight
} from "lucide-react";

interface AdminViewClientProps {
  initialSubscriptions: Subscription[];
}

export default function AdminViewClient({ initialSubscriptions }: AdminViewClientProps) {
  // Main Lists
  const [subs, setSubs] = useState<Subscription[]>(initialSubscriptions);
  const [selectedSubId, setSelectedSubId] = useState<string | null>(initialSubscriptions[0]?.id || null);
  const [prevSelectedSubId, setPrevSelectedSubId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeSubTab, setActiveSubTab] = useState<"settings" | "configs" | "preview">("settings");

  // Edit states for currently selected sub
  const firstSub = initialSubscriptions[0];
  const [editName, setEditName] = useState(firstSub?.name || "");
  const [editId, setEditId] = useState(firstSub?.id || ""); // slug
  const [editStatus, setEditStatus] = useState<'active' | 'suspended' | 'expired'>(firstSub?.status || "active");
  const [editLimitType, setEditLimitType] = useState<"infinite" | "custom">(firstSub?.dataLimitGb === "infinite" ? "infinite" : "custom");
  const [editLimitGb, setEditLimitGb] = useState<number>(firstSub?.dataLimitGb === "infinite" ? 100 : firstSub?.dataLimitGb || 50);
  const [editUsedGb, setEditUsedGb] = useState<number>(firstSub?.dataUsedGb || 0);
  const [editExpiryType, setEditExpiryType] = useState<"never" | "custom">(firstSub?.expiryDate === "never" ? "never" : "custom");
  const [editExpiryDate, setEditExpiryDate] = useState(firstSub?.expiryDate === "never" ? "" : firstSub?.expiryDate || "");
  const [editNotes, setEditNotes] = useState(firstSub?.notes || "");
  const [editConfigs, setEditConfigs] = useState<VpnConfig[]>(firstSub?.configs || []);

  const [simulatedApiResponse, setSimulatedApiResponse] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);

  // Sync state during render (React-recommended pattern instead of useEffect)
  if (selectedSubId !== prevSelectedSubId) {
    setPrevSelectedSubId(selectedSubId);
    const currentSub = subs.find((s) => s.id === selectedSubId);
    if (currentSub) {
      setEditName(currentSub.name);
      setEditId(currentSub.id);
      setEditStatus(currentSub.status);
      setEditLimitType(currentSub.dataLimitGb === "infinite" ? "infinite" : "custom");
      setEditLimitGb(currentSub.dataLimitGb === "infinite" ? 100 : currentSub.dataLimitGb);
      setEditUsedGb(currentSub.dataUsedGb);
      setEditExpiryType(currentSub.expiryDate === "never" ? "never" : "custom");
      setEditExpiryDate(currentSub.expiryDate === "never" ? "" : currentSub.expiryDate);
      setEditNotes(currentSub.notes || "");
      setEditConfigs(currentSub.configs || []);
      setSimulatedApiResponse(null);
    }
  }

  // Config adder form states
  const [newConfigType, setNewConfigType] = useState<'vless' | 'trojan' | 'vmess' | 'ss' | 'ssr' | 'other'>("vless");
  const [newConfigName, setNewConfigName] = useState("");
  const [newConfigRaw, setNewConfigRaw] = useState("");
  const [pasteContainer, setPasteContainer] = useState("");

  // UI Feedback states
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newSubForm, setNewSubForm] = useState({ id: "", name: "" });
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentTime(Date.now());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const currentSub = subs.find((s) => s.id === selectedSubId);

  // Set timeout for alerts
  const showFeedback = (text: string, type: "success" | "error") => {
    setFeedbackMsg({ text, type });
    setTimeout(() => {
      setFeedbackMsg(null);
    }, 4005);
  };

  // Live Auto-Parser for pasting configurations! (Pro Feature)
  const handleConfigPaste = (text: string) => {
    setPasteContainer(text);
    const value = text.trim();
    if (!value) return;

    // Detect protocol
    let type: VpnConfig["type"] = "other";
    if (value.startsWith("vless://")) type = "vless";
    else if (value.startsWith("trojan://")) type = "trojan";
    else if (value.startsWith("vmess://")) type = "vmess";
    else if (value.startsWith("ss://")) type = "ss";
    else if (value.startsWith("ssr://")) type = "ssr";

    setNewConfigType(type);

    // Try to extract configuration name from trailing Hash (e.g. #DE+-+Frankfurt)
    let extractedName = "";
    const hashIndex = value.lastIndexOf("#");
    if (hashIndex !== -1) {
      const escaped = value.substring(hashIndex + 1);
      try {
        extractedName = decodeURIComponent(escaped.replace(/\+/g, " "));
      } catch (e) {
        extractedName = escaped.replace(/\+/g, " ");
      }
    } else {
      // Default to "Custom Node " + timestamp
      extractedName = `Custom ${type.toUpperCase()} Node-${Math.floor(Math.random() * 1000)}`;
    }

    setNewConfigName(extractedName);
    setNewConfigRaw(value);
  };

  // Clear specific config form
  const clearConfigForm = () => {
    setNewConfigName("");
    setNewConfigType("vless");
    setNewConfigRaw("");
    setPasteContainer("");
  };

  // Add individual config server to state array
  const handleAddConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newConfigRaw.trim()) {
      showFeedback("Configuration string raw connection link cannot be empty", "error");
      return;
    }

    const newConf: VpnConfig = {
      id: "conf-" + Date.now(),
      name: newConfigName.trim() || `Node Server #${editConfigs.length + 1}`,
      type: newConfigType,
      raw: newConfigRaw.trim()
    };

    const updated = [...editConfigs, newConf];
    setEditConfigs(updated);
    clearConfigForm();
    showFeedback("Server Node appended! Remember to save changes.", "success");
  };

  // Remove individual config server
  const handleRemoveConfig = (confId: string) => {
    const updated = editConfigs.filter((c) => c.id !== confId);
    setEditConfigs(updated);
    showFeedback("Server configuration queue removed! Remember to save changes.", "success");
  };

  // SUBMIT CURRENT SUBSCRIPTION DETAILS SAVE
  const handleSaveSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubId) return;
    setIsSaving(true);

    try {
      const payload = {
        name: editName,
        status: editStatus,
        dataLimitGb: editLimitType === "infinite" ? "infinite" : Number(editLimitGb),
        dataUsedGb: Number(editUsedGb),
        expiryDate: editExpiryType === "never" ? "never" : editExpiryDate || new Date().toISOString().split('T')[0],
        configs: editConfigs,
        notes: editNotes
      };

      const res = await fetch(`/api/admin/subscriptions/${selectedSubId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to update subscription");
      }

      const updatedSub = await res.json();
      
      // Update local array
      setSubs((prev) => prev.map((s) => (s.id === selectedSubId ? updatedSub : s)));
      showFeedback("Subscription details successfully updated and persisted key links!", "success");
    } catch (err: any) {
      showFeedback(err.message || "Failed to save subscription", "error");
    } finally {
      setIsSaving(false);
    }
  };

  // CREATE NEW SUBSCRIPTION ACTION
  const handleCreateNewSub = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, name } = newSubForm;
    if (!id.trim() || !name.trim()) {
      showFeedback("Please complete both ID Slug and Title fields", "error");
      return;
    }

    const cleanId = id.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');

    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: cleanId,
          name: name.trim()
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to create subscription");
      }

      const created = await res.json();
      setSubs((prev) => [...prev, created]);
      setSelectedSubId(created.id);
      setIsCreatingNew(false);
      setNewSubForm({ id: "", name: "" });
      showFeedback(`Profile "${created.name}" created successfully!`, "success");
    } catch (err: any) {
      showFeedback(err.message || "Failed to create profile", "error");
    }
  };

  // DELETE SUBSCRIPTION ACTION
  const handleDeleteSub = async () => {
    if (!selectedSubId) return;
    if (!window.confirm(`Are you absolutely sure you want to delete "${currentSub?.name}"?\nAll VPN links and logs in it will be lost.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/subscriptions/${selectedSubId}`, {
        method: "DELETE"
      });

      if (!res.ok) {
        throw new Error("Failed to delete sub");
      }

      // Remove from state
      const updated = subs.filter((s) => s.id !== selectedSubId);
      setSubs(updated);
      setSelectedSubId(updated.length > 0 ? updated[0].id : null);
      showFeedback("Subscription successfully wiped from storage databases", "success");
    } catch (err: any) {
      showFeedback(err.message || "Wiping action failed", "error");
    }
  };

  // Backup data - Downloads as premiumJSON
  const downloadBackup = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(subs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `subvessel-database-backup-${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showFeedback("JSON export downloaded! Keep it safe.", "success");
  };

  // Restore via file upload selection
  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (!Array.isArray(parsed)) {
          throw new Error("JSON payload must be a subscription array");
        }

        // Send to bulk update PUT API
        const res = await fetch("/api/admin/subscriptions", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "restore", data: parsed })
        });

        if (res.ok) {
          setSubs(parsed);
          setSelectedSubId(parsed.length > 0 ? parsed[0].id : null);
          showFeedback("Database restored successfully!", "success");
        } else {
          showFeedback("Failed to update database on server", "error");
        }
      } catch (err: any) {
        showFeedback("Failed to parse JSON backup file: " + err.message, "error");
      }
    };
    reader.readAsText(file);
    // Reset target value so they can upload same file again
    e.target.value = "";
  };

  // Trigger JSON database reset to default seeds
  const handleRestoreDefaultSeeds = async () => {
    if (!window.confirm("This will reset your database to default premium templates. Any customized nodes added will be deleted. Do you want to continue?")) {
      return;
    }

    const defaultSeedData = [
      {
        id: "premium-vip-fast",
        name: "VIP Premium Fast German-SG",
        status: "active" as const,
        dataLimitGb: 150,
        dataUsedGb: 42.8,
        expiryDate: "2027-01-01",
        configs: [
          {
            id: "conf-1",
            name: "DE - Frankfurt VIP HighSpeed 01",
            type: "vless" as const,
            raw: "vless://4a39dfa6-78b1-4770-9856-11f8e6c79122@de.superfastvpn.xyz:443?encryption=none&security=reality&sni=google.com&alpn=h2%2Chttp%2F1.1&fp=chrome&pbk=E67_75X3g9Gq7m6E&sid=8f3c7&type=tcp&headerType=none#DE+-+Frankfurt+VIP+HighSpeed+01"
          },
          {
            id: "conf-2",
            name: "DE - Berlin Trojan Secure 02",
            type: "trojan" as const,
            raw: "trojan://pass1234@de2.superfastvpn.xyz:443?security=tls&sni=yahoo.com&type=tcp#DE+-+Berlin+Trojan+Secure+02"
          }
        ],
        notes: "Excellent routing through Europe and low jitter.",
        createdAt: new Date().toISOString()
      }
    ];

    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore", data: defaultSeedData })
      });

      if (res.ok) {
        setSubs(defaultSeedData);
        setSelectedSubId(defaultSeedData[0].id);
        showFeedback("Database reset to templates!", "success");
      }
    } catch (err) {
      showFeedback("Failed to reset database", "error");
    }
  };

  // Fetch simulated live raw subscription response
  const triggerSimulateApi = async () => {
    if (!selectedSubId) return;
    try {
      const res = await fetch(`/api/sub/${selectedSubId}?raw=true`);
      if (res.ok) {
        const txt = await res.text();
        setSimulatedApiResponse(txt);
      } else {
        setSimulatedApiResponse("Error fetching endpoint!");
      }
    } catch (err: any) {
      setSimulatedApiResponse("Error: " + err.message);
    }
  };

  // Filter subs by query
  const filteredSubs = subs.filter((sub) => {
    const q = searchTerm.toLowerCase();
    return sub.name.toLowerCase().includes(q) || sub.id.toLowerCase().includes(q);
  });

  // Calculate quick metrics
  const totalSubscribers = subs.length;
  const activeCount = subs.filter((s) => s.status === "active").length;
  const totalServersAllocated = subs.reduce((acc, current) => acc + (current.configs?.length || 0), 0);
  const totalTrafficUsedGb = subs.reduce((acc, current) => acc + current.dataUsedGb, 0);

  return (
    <div id="subvessel-admin-deck" className="min-h-screen flex flex-col bg-slate-950 text-slate-100 font-sans antialiased selection:bg-teal-500/30">
      
      {/* Decorative top pulse */}
      <div className="h-1 bg-gradient-to-r from-teal-500 via-sky-400 to-emerald-500 shadow-[0_1px_15px_rgba(20,184,166,0.5)] z-40" />
      
      {/* Notification Toast */}
      <AnimatePresence>
        {feedbackMsg && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            id="admin-toast-alert"
            className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-5 py-4 rounded-xl border shadow-2xl transition-all max-w-sm ${
              feedbackMsg.type === "success" 
                ? "bg-emerald-950/90 border-emerald-500/30 text-emerald-300" 
                : "bg-red-950/90 border-red-500/30 text-red-300"
            }`}
          >
            {feedbackMsg.type === "success" ? <Check size={18} className="text-emerald-400" /> : <AlertCircle size={18} className="text-red-400" />}
            <span className="text-xs font-semibold leading-relaxed">{feedbackMsg.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Header */}
      <header id="admin-top-header" className="bg-slate-900 border-b border-slate-800 sticky top-0 z-10 py-4 px-6 shadow-md backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-400 flex items-center justify-center text-white shadow-[0_0_20px_rgba(20, 184, 166, 0.4)]">
              <Layers size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold tracking-tight text-white font-sans">SubVessel Control Central</span>
                <span className="text-[10px] text-teal-400 font-mono font-bold uppercase tracking-wider bg-teal-500/10 border border-teal-500/20 px-1.5 py-0.5 rounded">ADMIN DECK</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">Proxy management panel & subscribe url server</p>
            </div>
          </div>

          {/* Core Analytics Widget bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-950/80 border border-slate-800/80 p-3 rounded-xl">
            <div className="px-3 border-r border-slate-800/60 last:border-0">
              <p className="text-[10px] text-slate-500 uppercase font-mono font-bold">Total Subs</p>
              <p className="text-sm font-bold text-white mt-0.5">{totalSubscribers}</p>
            </div>
            <div className="px-3 border-r border-slate-800/60 last:border-0">
              <p className="text-[10px] text-slate-500 uppercase font-mono font-bold">Active</p>
              <p className="text-sm font-bold text-emerald-400 mt-0.5">{activeCount}</p>
            </div>
            <div className="px-3 border-r border-slate-800/60 last:border-0">
              <p className="text-[10px] text-slate-500 uppercase font-mono font-bold">Total Nodes</p>
              <p className="text-sm font-bold text-blue-400 mt-0.5">{totalServersAllocated}</p>
            </div>
            <div className="px-3 last:border-0">
              <p className="text-[10px] text-slate-500 uppercase font-mono font-bold">Total Consumed</p>
              <p className="text-sm font-bold text-teal-400 mt-0.5">{totalTrafficUsedGb.toFixed(1)} GB</p>
            </div>
          </div>

        </div>
      </header>

      {/* Main Grid workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Hand: Subscriptions Directory (4 Columns) */}
        <section className="lg:col-span-4 space-y-5 flex flex-col">
          
          {/* Subscriptions index search & add actions */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 md:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-400 font-mono">Subscriptions directory</span>
              <button
                onClick={() => setIsCreatingNew(!isCreatingNew)}
                className="inline-flex items-center gap-1 bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs px-2.5 py-1.5 rounded-lg font-bold transition-all active:scale-95 shadow-md"
              >
                <Plus size={14} />
                New sub
              </button>
            </div>

            {/* Quick add sub dropdown form drawer */}
            <AnimatePresence>
              {isCreatingNew && (
                <motion.form
                  onSubmit={handleCreateNewSub}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden bg-slate-950 p-4 border border-slate-800 rounded-xl space-y-3"
                >
                  <p className="text-[11px] font-bold text-teal-400 font-mono uppercase tracking-wider">Fast Create Subscription</p>
                  
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-mono font-semibold">Sub Name Title</label>
                    <input
                      type="text"
                      placeholder="e.g. VIP German Proxies"
                      value={newSubForm.name}
                      onChange={(e) => setNewSubForm((prev) => ({ ...prev, name: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-850 hover:border-slate-700/80 focus:border-teal-500 focus:outline-none rounded-lg px-2.5 py-2 text-xs text-slate-200 transition-colors"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] text-slate-400 font-mono font-semibold">Slug ID (For custom Sub Link)</label>
                      <span className="text-[9px] text-slate-500 font-mono">lowercase, dash only</span>
                    </div>
                    <input
                      type="text"
                      placeholder="e.g. germany-vip"
                      value={newSubForm.id}
                      onChange={(e) => {
                        // sanitize to slug form on the fly
                        const cleanVal = e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '-');
                        setNewSubForm((prev) => ({ ...prev, id: cleanVal }));
                      }}
                      className="w-full bg-slate-900 border border-slate-850 hover:border-slate-700/80 focus:border-teal-500 focus:outline-none rounded-lg px-2.5 py-2 text-xs font-mono text-teal-400 transition-colors"
                      required
                    />
                  </div>

                  <div className="flex gap-2 pt-1.5">
                    <button
                      type="submit"
                      className="flex-1 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs py-2 rounded-lg transition-all"
                    >
                      Create
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCreatingNew(false)}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs px-3 py-2 rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Search Box */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={15} />
              <input
                type="text"
                placeholder="Search subscriptions by keyword..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-950 border border-slate-850 hover:border-slate-700/60 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-300 font-sans transition-all"
              />
            </div>

            {/* Subscription Item List */}
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {filteredSubs.map((subItem) => {
                const isSelected = subItem.id === selectedSubId;
                const isItemInfinite = subItem.dataLimitGb === "infinite";
                const isItemExceeded = !isItemInfinite && subItem.dataUsedGb >= (subItem.dataLimitGb as number);
                const activeTime = currentTime || 1782240000000;
                const isItemExpired = subItem.expiryDate !== "never" && new Date(subItem.expiryDate).getTime() < activeTime;

                // Build status text badge style
                let markerBg = "bg-emerald-500";
                if (subItem.status === "suspended") {
                  markerBg = "bg-red-500";
                } else if (subItem.status === "expired" || isItemExpired) {
                  markerBg = "bg-slate-500";
                } else if (isItemExceeded) {
                  markerBg = "bg-amber-500";
                }

                return (
                  <button
                    key={subItem.id}
                    onClick={() => setSelectedSubId(subItem.id)}
                    className={`w-full text-left rounded-xl p-3.5 border font-sans移行 duration-150 relative transition-all block ${
                      isSelected
                        ? "bg-slate-850 border-teal-500/60 shadow-[0_0_15px_rgba(20,184,166,0.08)]"
                        : "bg-slate-950/40 hover:bg-slate-950/80 border-slate-850 hover:border-slate-800 text-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <span className="font-bold text-xs text-slate-200 truncate block font-sans">{subItem.name}</span>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span className={`w-2 h-2 rounded-full ${markerBg}`} />
                        <span className="text-[10px] uppercase font-bold text-slate-500 font-mono">
                          {subItem.configs?.length || 0} nodes
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2 font-mono">
                      <span>id: {subItem.id}</span>
                      <span>
                        {subItem.dataUsedGb.toFixed(0)} GB / {isItemInfinite ? "Unlimited" : `${subItem.dataLimitGb} GB`}
                      </span>
                    </div>

                    {/* Miniature progress bar indicator */}
                    <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden mt-1.5">
                      <div 
                        className={`h-full ${
                          subItem.status === "suspended" ? "bg-red-500" : isItemExceeded ? "bg-amber-500" : "bg-teal-500"
                        }`}
                        style={{ 
                          width: isItemInfinite 
                            ? "100%" 
                            : `${Math.min(100, (subItem.dataUsedGb / (subItem.dataLimitGb as number)) * 100)}%` 
                        }}
                      />
                    </div>
                  </button>
                );
              })}

              {filteredSubs.length === 0 && (
                <p className="text-xs text-slate-500 text-center py-8 font-mono">No matching subscriptions found.</p>
              )}
            </div>
          </div>

          {/* Backup & Restore Action Center (Useful, requested easily addable config) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 md:p-5 space-y-3.5">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 font-mono flex items-center gap-1.5">
              <Settings size={14} className="text-teal-400" />
              Backup & Database Utility
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={downloadBackup}
                className="inline-flex items-center justify-center gap-1.5 bg-slate-950 hover:bg-slate-900 text-slate-300 border border-slate-800 rounded-xl py-2 text-xs font-semibold font-sans transition-all active:scale-[0.98]"
                title="Download entire subscription database as JSON file"
              >
                <FileDown size={14} />
                JSON Export
              </button>

              <label 
                className="inline-flex items-center justify-center gap-1.5 bg-slate-950 hover:bg-slate-900 text-slate-300 border border-slate-800 rounded-xl py-2 text-xs font-semibold font-sans transition-all active:scale-[0.98] cursor-pointer"
                title="Upload JSON file to restore database"
              >
                <FileUp size={14} />
                JSON Import
                <input
                  type="file"
                  accept=".json"
                  onChange={handleRestoreFile}
                  className="hidden"
                />
              </label>
            </div>

            <button
              onClick={handleRestoreDefaultSeeds}
              className="w-full inline-flex items-center justify-center gap-2 bg-slate-950 hover:bg-red-950/20 text-slate-500 hover:text-red-400 border border-slate-850 hover:border-red-900/40 rounded-xl py-2 text-xs font-medium font-sans transition-all"
            >
              <RefreshCcw size={13} />
              Reset DB to Seeds Template
            </button>
          </div>

        </section>

        {/* Right Hand: Selected Subscription Details & Config Panels (8 Columns) */}
        <section className="lg:col-span-8">
          
          {currentSub ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              
              {/* Header block within Detail Panel */}
              <div className="bg-slate-900 border-b border-slate-800/80 p-5 md:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono uppercase font-bold text-teal-400">Selected profile</span>
                    <span className="text-[10px] font-mono text-slate-500 bg-slate-950 px-1.5 py-0.5 rounded">id: {currentSub.id}</span>
                  </div>
                  <h2 className="text-lg font-bold text-white tracking-tight">{currentSub.name}</h2>
                </div>

                {/* Sub-tabs selection */}
                <div className="flex bg-slate-950 border border-slate-850 p-1 rounded-xl">
                  <button
                    onClick={() => setActiveSubTab("settings")}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg font-sans transition-all flex items-center gap-1.5 ${
                      activeSubTab === "settings" ? "bg-teal-500 text-slate-950 shadow" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Settings size={14} />
                    Info
                  </button>

                  <button
                    onClick={() => setActiveSubTab("configs")}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg font-sans transition-all flex items-center gap-1.5 ${
                      activeSubTab === "configs" ? "bg-teal-500 text-slate-950 shadow" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Activity size={14} />
                    Nodes ({editConfigs.length})
                  </button>

                  <button
                    onClick={() => setActiveSubTab("preview")}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg font-sans transition-all flex items-center gap-1.5 ${
                      activeSubTab === "preview" ? "bg-teal-500 text-slate-950 shadow" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Link2 size={14} />
                    Sub Link
                  </button>
                </div>
              </div>

              {/* Detail Content box */}
              <div className="p-5 md:p-6 min-h-[440px]">
                
                {/* TAB 1: Subscription settings detail */}
                {activeSubTab === "settings" && (
                  <form onSubmit={handleSaveSub} className="space-y-6">
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                      {/* Name input */}
                      <div className="space-y-2">
                        <label className="text-slate-350 font-bold uppercase font-mono tracking-wider">Subscription Name Title</label>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 focus:border-teal-550 focus:outline-none rounded-xl px-3 py-2.5 text-slate-100 transition-colors"
                          required
                        />
                      </div>

                      {/* Status select */}
                      <div className="space-y-2">
                        <label className="text-slate-350 font-bold uppercase font-mono tracking-wider">Subscription Status</label>
                        <select
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value as any)}
                          className="w-full bg-slate-950 border border-slate-800 focus:border-teal-550 focus:outline-none rounded-xl px-3 py-2.5 text-slate-150 transition-colors cursor-pointer"
                        >
                          <option value="active">🟢 Active</option>
                          <option value="suspended">🔴 Suspended by Admin</option>
                          <option value="expired">⚫ Expired</option>
                        </select>
                      </div>

                      {/* Data quota style */}
                      <div className="space-y-2">
                        <label className="text-slate-350 font-bold uppercase font-mono tracking-wider">Traffic Allotment Quota</label>
                        <div className="flex gap-4 mb-2">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="radio"
                              name="limitType"
                              checked={editLimitType === "custom"}
                              onChange={() => setEditLimitType("custom")}
                              className="accent-teal-500"
                            />
                            <span className="text-slate-300">Set GB limit</span>
                          </label>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="radio"
                              name="limitType"
                              checked={editLimitType === "infinite"}
                              onChange={() => setEditLimitType("infinite")}
                              className="accent-teal-500"
                            />
                            <span className="text-slate-300">Infinite data / Unlimited</span>
                          </label>
                        </div>

                        {editLimitType === "custom" && (
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={1}
                              max={10000}
                              value={editLimitGb}
                              onChange={(e) => setEditLimitGb(Number(e.target.value))}
                              className="w-32 bg-slate-950 border border-slate-800 focus:border-teal-500 focus:outline-none rounded-xl px-3 py-2.5 text-slate-100 font-mono"
                            />
                            <span className="text-slate-400 font-mono">GB Quota</span>
                          </div>
                        )}
                      </div>

                      {/* Simulated usage slider (super fun to test user view update!) */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <label className="text-slate-350 font-bold uppercase font-mono tracking-wider">Simulated Traffic Consumed</label>
                          <span className="font-mono text-[11px] text-teal-400">{editUsedGb.toFixed(1)} GB</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={editLimitType === "infinite" ? 1000 : editLimitGb}
                          step={0.5}
                          value={editUsedGb}
                          onChange={(e) => setEditUsedGb(Number(e.target.value))}
                          className="w-full accent-teal-500 cursor-pointer h-1 bg-slate-850 rounded"
                        />
                        <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                          <span>0 GB</span>
                          <span>{editLimitType === "infinite" ? "1,000 GB Slider Max" : `${editLimitGb} GB Limit`}</span>
                        </div>
                      </div>

                      {/* Expiry select */}
                      <div className="space-y-2">
                        <label className="text-slate-350 font-bold uppercase font-mono tracking-wider">Expiration Date Timeline</label>
                        <div className="flex gap-4 mb-2">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="radio"
                              name="expiryType"
                              checked={editExpiryType === "never"}
                              onChange={() => setEditExpiryType("never")}
                              className="accent-teal-500"
                            />
                            <span className="text-slate-300">Lifetime Account (Never Expire)</span>
                          </label>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="radio"
                              name="expiryType"
                              checked={editExpiryType === "custom"}
                              onChange={() => setEditExpiryType("custom")}
                              className="accent-teal-500"
                            />
                            <span className="text-slate-300">Set Date</span>
                          </label>
                        </div>

                        {editExpiryType === "custom" && (
                          <input
                            type="date"
                            value={editExpiryDate}
                            onChange={(e) => setEditExpiryDate(e.target.value)}
                            className="bg-slate-950 border border-slate-800 focus:border-teal-500 focus:outline-none rounded-xl px-3 py-2 font-mono text-slate-100 cursor-pointer"
                          />
                        )}
                      </div>

                      {/* Memo notes descriptor */}
                      <div className="space-y-2">
                        <label className="text-slate-350 font-bold uppercase font-mono tracking-wider">Internal Administrative Notes</label>
                        <textarea
                          placeholder="This text is only visible inside the admin dashboard..."
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          className="w-full h-[52px] bg-slate-950 border border-slate-800 focus:border-teal-550 focus:outline-none rounded-xl px-3 py-2 text-slate-200 resize-none font-sans"
                        />
                      </div>

                    </div>

                    {/* Bottom Action buttons */}
                    <div className="pt-4 border-t border-slate-800/60 flex items-center justify-between gap-4">
                      
                      <button
                        type="button"
                        onClick={handleDeleteSub}
                        className="inline-flex items-center gap-1.5 justify-center px-4 py-2.5 rounded-xl bg-red-950/20 hover:bg-red-900/30 text-red-400 border border-red-900/40 text-xs font-semibold hover:shadow-lg active:scale-95 transition-all duration-150"
                      >
                        <Trash2 size={14} />
                        Wipe Subscription
                      </button>

                      <button
                        type="submit"
                        disabled={isSaving}
                        className="inline-flex items-center gap-1.5 justify-center px-6 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold shadow-lg transition-all active:scale-[0.98] disabled:opacity-50"
                      >
                        <Save size={14} />
                        {isSaving ? "Saving..." : "Save Sub Changes"}
                      </button>

                    </div>
                  </form>
                )}

                {/* TAB 2: Config Nodes addition & list */}
                {activeSubTab === "configs" && (
                  <div className="space-y-6">
                    
                    {/* Paste and auto extract widget */}
                    <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl space-y-3 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-teal-500/5 rounded-full blur-[30px] pointer-events-none" />
                      
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-teal-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
                          <Sparkles size={14} className="text-teal-400" />
                          Auto-Magical Node Parser Form
                        </span>
                        
                        {(newConfigName || newConfigRaw) && (
                          <button onClick={clearConfigForm} type="button" className="text-[10px] text-slate-500 font-mono hover:text-slate-300">
                            Clear
                          </button>
                        )}
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-400 font-mono font-semibold">Paste raw VPN link node connection</label>
                        <input
                          type="text"
                          placeholder="Paste vless://, trojan://, vmess:// or ss:// link..."
                          value={pasteContainer}
                          onChange={(e) => handleConfigPaste(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 hover:border-slate-700 focus:outline-none focus:border-teal-500 rounded-lg px-2.5 py-2.5 text-xs font-mono text-teal-300"
                        />
                        <p className="text-[10px] text-slate-500 font-mono">
                          💡 Paste standard strings to automatically parse protocol and node tag title name!
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-400 font-mono font-semibold">Protocol Type</label>
                          <select
                            value={newConfigType}
                            onChange={(e) => setNewConfigType(e.target.value as any)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-250 cursor-pointer"
                          >
                            <option value="vless">VLESS</option>
                            <option value="trojan">Trojan</option>
                            <option value="vmess">VMess</option>
                            <option value="ss">Shadowsocks</option>
                            <option value="ssr">SSR</option>
                            <option value="other">Other / Custom</option>
                          </select>
                        </div>

                        <div className="space-y-1 md:col-span-2">
                          <label className="text-[10px] text-slate-400 font-mono font-semibold">Decoded Node Tag Title</label>
                          <input
                            type="text"
                            placeholder="e.g. VIP Frankfurt 01"
                            value={newConfigName}
                            onChange={(e) => setNewConfigName(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-200"
                          />
                        </div>
                      </div>

                      <div className="flex gap-2 justify-end pt-1">
                        <button
                          type="button"
                          onClick={handleAddConfig}
                          disabled={!newConfigRaw}
                          className="px-5 py-2 bg-teal-500 hover:bg-teal-400 disabled:opacity-40 disabled:hover:bg-teal-500 text-slate-950 font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 shadow-md"
                        >
                          <PlusCircle size={14} />
                          Add Node Configuration
                        </button>
                      </div>
                    </div>

                    {/* Nodes table queue indicator */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-400 uppercase font-mono tracking-wider">Queue nodes current list ({editConfigs.length})</span>
                        <span className="text-amber-400 font-mono text-[10px]">* Remember to clicking &ldquo;Save Sub Changes&rdquo; below to persist!</span>
                      </div>

                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {editConfigs.map((cfg, index) => (
                          <div key={cfg.id || index} className="bg-slate-950 hover:bg-slate-950/80 border border-slate-800/60 p-3 rounded-lg flex items-center justify-between gap-4 text-xs transition-colors">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-[9px] uppercase px-1.5 py-0.5 rounded bg-teal-500/10 text-teal-300 border border-teal-500/20 font-mono">
                                  {cfg.type}
                                </span>
                                <span className="font-semibold text-slate-200 font-sans truncate block">{cfg.name}</span>
                              </div>
                              <span className="text-[10px] text-slate-400 font-mono truncate block select-all mt-1">
                                {cfg.raw}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveConfig(cfg.id)}
                              className="p-2 border border-slate-850 hover:border-red-900/30 hover:bg-red-500/10 text-slate-500 hover:text-red-400 rounded-lg transition-all"
                              title="Delete node config"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ))}

                        {editConfigs.length === 0 && (
                          <p className="text-xs text-slate-500 text-center py-8 font-mono bg-slate-950/20 border border-dashed border-slate-850 rounded-xl">
                            No VPN configuration nodes added to subscription queue.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Persist alert action bar */}
                    <div className="pt-4 border-t border-slate-800/60 flex justify-end">
                      <button
                        onClick={handleSaveSub}
                        disabled={isSaving}
                        className="inline-flex items-center gap-1.5 justify-center px-6 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold shadow-lg transition-all active:scale-[0.98] disabled:opacity-50"
                      >
                        <Save size={14} />
                        {isSaving ? "Saving..." : "Save Nodes list & Configuration"}
                      </button>
                    </div>

                  </div>
                )}

                {/* TAB 3: Subscription urls link generator */}
                {activeSubTab === "preview" && (
                  <div className="space-y-6 text-xs text-slate-300 leading-relaxed font-sans">
                    
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-5 space-y-4">
                      
                      <div className="space-y-1">
                        <label className="text-[10px] text-teal-400 font-mono font-bold uppercase tracking-wider">🔗 Active Subscription Address link</label>
                        <p className="text-slate-400 text-xs">This is the connection address that customers paste inside their client apps (Karing, v2rayNG, etc.)</p>
                      </div>

                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          readOnly
                          value={typeof window !== "undefined" ? `${window.location.origin}/api/sub/${currentSub.id}` : ""}
                          className="w-full bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl px-3 py-3 font-mono text-teal-300 text-xs"
                          onClick={(e) => (e.target as HTMLInputElement).select()}
                        />

                        <button
                          onClick={() => {
                            const url = `${window.location.origin}/api/sub/${currentSub.id}`;
                            navigator.clipboard.writeText(url);
                            setCopiedLink(true);
                            setTimeout(() => setCopiedLink(false), 2000);
                          }}
                          className={`px-4 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center justify-center gap-1.5 ${
                            copiedLink ? "bg-emerald-600 text-white" : "bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold"
                          }`}
                        >
                          {copiedLink ? <Check size={14} /> : <Copy size={14} />}
                          <span>{copiedLink ? "Copied" : "Copy"}</span>
                        </button>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3 text-center">
                        <Link
                          href={`/sub/${currentSub.id}`}
                          target="_blank"
                          className="inline-flex items-center gap-1.5 justify-center py-2.5 bg-slate-900 hover:bg-slate-850 hover:text-white text-slate-300 border border-slate-800 rounded-xl font-semibold transition-all"
                        >
                          👤 Subscriber Hub Web Page
                          <ExternalLink size={13} />
                        </Link>
                        
                        <button
                          onClick={triggerSimulateApi}
                          className="inline-flex items-center gap-1.5 justify-center py-2.5 bg-slate-900 hover:bg-slate-850 hover:text-white text-slate-300 border border-slate-800 rounded-xl font-semibold transition-all"
                        >
                          ⚡ Simulate API Retrieval
                          <Activity size={13} />
                        </button>
                      </div>

                    </div>

                    {/* Live Simulation Code Block Console viewer */}
                    {simulatedApiResponse !== null && (
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-[10px] uppercase font-mono text-slate-400 tracking-wider">
                            📟 API Return Response Payload Stream
                          </span>
                          <span className="text-[10px] text-zinc-500 font-mono">
                            Headers: &quot;subscription-userinfo&quot; is fully simulated!
                          </span>
                        </div>
                        
                        <div className="bg-slate-950 border border-slate-850 rounded-xl p-4 font-mono text-[11px] text-emerald-400 select-all overflow-x-auto max-h-40 leading-relaxed whitespace-pre">
                          {simulatedApiResponse}
                        </div>
                        <p className="text-[10px] text-slate-500 font-mono">
                          🔍 Note: Real VPN apps decode this base64 payload to retrieve the raw protocol links. Use raw=true in url to query plaintext.
                        </p>
                      </div>
                    )}

                    <div className="bg-slate-950/40 p-4 border border-slate-850 rounded-xl space-y-2.5">
                      <h4 className="font-bold text-slate-300 text-[11px] uppercase tracking-wider font-mono">VPN Client Integration standard tips</h4>
                      <ul className="list-disc pl-4 space-y-1.5 text-slate-400 font-sans">
                        <li><b>Data status synchronizations:</b> Subscription-UserInfo headers are passed directly to Shadowrocket / Hiddify so subscribers can see usage in their native app UI!</li>
                        <li><b>Automatic suspensions:</b> If you change subscription status value to &ldquo;Suspended&rdquo; or &ldquo;Expired&rdquo;, the client API dynamically replaces active servers with polite instructions warning cards inside the VPN, preventing leaked routes and securing boundaries.</li>
                      </ul>
                    </div>

                  </div>
                )}

              </div>

            </div>
          ) : (
            /* Blank state configuration */
            <div id="admin-blank-state" className="bg-slate-900/40 border border-slate-850 border-dashed rounded-3xl p-12 text-center flex flex-col items-center justify-center min-h-[500px] relative overflow-hidden">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-teal-500/5 rounded-full blur-[70px]" />
              
              <div className="w-16 h-16 bg-slate-900 border border-slate-800/80 text-teal-400 rounded-2xl flex items-center justify-center mb-6 shadow-inner">
                <Users size={28} />
              </div>
              
              <h3 className="text-lg font-bold text-slate-200 tracking-tight">No Subscription Selected</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mt-2 leading-relaxed">
                Choose an existing subscription from the directories list on the left or create a brand new profile slug to manage client proxy links.
              </p>
              
              <button
                onClick={() => setIsCreatingNew(true)}
                className="mt-6 inline-flex items-center gap-1.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-xs shadow-lg transition-all active:scale-95"
              >
                <Plus size={16} />
                Create Subscription Profile
              </button>
            </div>
          )}

        </section>

      </main>

      {/* Mini layout preview guidance section */}
      <footer id="admin-footer" className="border-t border-slate-900/60 bg-slate-905 py-6 px-6 mt-12 text-center text-xs text-slate-550 font-mono">
        <p>© 2026 SubVessel Systems. Full-stack proxy client subscriber generator. Standard compliant shadowsocks / trojan / vless profiles.</p>
      </footer>

    </div>
  );
}
