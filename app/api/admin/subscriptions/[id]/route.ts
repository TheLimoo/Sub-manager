import { NextRequest, NextResponse } from "next/server";
import { getSubscriptionById, updateSubscription, deleteSubscription } from "@/lib/db";

// GET /api/admin/subscriptions/[id]
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const sub = getSubscriptionById(id);
    if (!sub) {
      return NextResponse.json({ error: "Subscription not found" }, { status: 404 });
    }
    return NextResponse.json(sub);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// PUT /api/admin/subscriptions/[id]
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    
    const updated = updateSubscription(id, {
      name: body.name,
      status: body.status,
      dataLimitGb: body.dataLimitGb === "infinite" ? "infinite" : Number(body.dataLimitGb || 0),
      dataUsedGb: Number(body.dataUsedGb || 0),
      expiryDate: body.expiryDate || "never",
      configs: body.configs,
      notes: body.notes
    });

    if (!updated) {
      return NextResponse.json({ error: "Subscription not found or update failed" }, { status: 404 });
    }

    return NextResponse.json(updated);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE /api/admin/subscriptions/[id]
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const deleted = deleteSubscription(id);
    if (!deleted) {
      return NextResponse.json({ error: "Subscription not found or already deleted" }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: "Subscription deleted successfully" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
