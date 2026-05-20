import React from "react";
import { getSubscriptions } from "@/lib/db";
import AdminViewClient from "./AdminViewClient";

export default async function AdminPage() {
  const initialSubs = getSubscriptions();
  
  return (
    <div id="admin-root-container" className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      <AdminViewClient initialSubscriptions={initialSubs} />
    </div>
  );
}
