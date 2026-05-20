import React from "react";
import Link from "next/link";
import { getSubscriptionById } from "@/lib/db";
import SubscriberViewClient from "./SubscriberViewClient";
import { ArrowLeft, ShieldAlert } from "lucide-react";

interface SubPageProps {
  params: Promise<{ id: string }>;
}

export default async function SubscriberPage({ params }: SubPageProps) {
  const { id } = await params;
  const sub = getSubscriptionById(id);

  if (!sub) {
    return (
      <div id="sub-not-found-container" className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 font-sans">
        <div id="sub-not-found-card" className="max-w-md w-full text-center space-y-6 bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-2xl relative overflow-hidden">
          {/* Neon background light effect */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-40 bg-red-500/10 rounded-full blur-[60px]" />
          
          <div className="mx-auto w-16 h-16 bg-red-500/10 border border-red-500/20 text-red-400 rounded-full flex items-center justify-center">
            <ShieldAlert size={32} />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-white font-sans">Subscription Not Found</h1>
            <p className="text-sm text-slate-400">
              The subscription link for slug <span className="font-mono bg-slate-800 text-teal-400 px-1.5 py-0.5 rounded text-xs">&ldquo;{id}&rdquo;</span> is invalid or has been deleted by the admin.
            </p>
          </div>

          <div className="pt-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 justify-center px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium text-sm transition-all shadow-md active:scale-[0.98]"
            >
              <ArrowLeft size={16} />
              Return to SubVessel Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // If found, render the beautiful Subscriber view client
  return <SubscriberViewClient initialSub={sub} />;
}
