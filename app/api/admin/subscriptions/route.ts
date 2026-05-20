import { NextRequest, NextResponse } from "next/server";
import { getSubscriptions, addSubscription, saveSubscriptions } from "@/lib/db";

// GET /api/admin/subscriptions
export async function GET() {
  try {
    const list = getSubscriptions();
    return NextResponse.json(list);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to fetch subscriptions" }, { status: 500 });
  }
}

// POST /api/admin/subscriptions
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, name, status, dataLimitGb, dataUsedGb, expiryDate, configs, notes } = body;

    if (!id || !name) {
      return NextResponse.json({ error: "ID (slug) and Name are required" }, { status: 400 });
    }

    // Clean space or special char from ID to make a clean URL slug
    const cleanId = id.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');

    // Check if ID already exists
    const list = getSubscriptions();
    if (list.some((s) => s.id === cleanId)) {
      return NextResponse.json({ error: "A subscription with this ID slug already exists" }, { status: 400 });
    }

    const newSub = addSubscription({
      id: cleanId,
      name,
      status: status || "active",
      dataLimitGb: dataLimitGb === "infinite" ? "infinite" : Number(dataLimitGb || 0),
      dataUsedGb: Number(dataUsedGb || 0),
      expiryDate: expiryDate || "never",
      configs: configs || [],
      notes: notes || ""
    });

    return NextResponse.json(newSub);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to create subscription" }, { status: 500 });
  }
}

// PUT /api/admin/subscriptions - backup/restore function or bulk update
export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    if (body.action === "restore" && Array.isArray(body.data)) {
      // Bulky restore database
      saveSubscriptions(body.data);
      return NextResponse.json({ success: true, message: "Subscriptions database restored successfully" });
    }
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Bulk update action failed" }, { status: 500 });
  }
}
