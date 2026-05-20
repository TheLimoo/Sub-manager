import { NextRequest, NextResponse } from "next/server";
import { getSubscriptionById } from "@/lib/db";

// GET /api/sub/[id] - Secure endpoint for VPN client softwares
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const sub = getSubscriptionById(id);

    if (!sub) {
      return new NextResponse("Subscription Not Found", {
        status: 404,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    const { searchParams } = new URL(req.url);
    const renderRaw = searchParams.get("raw") === "true";

    // Standard User-Info header for VPN apps (like Hiddify, Shadowrocket, Clash)
    // Format: upload=0; download=X; total=Y; expire=Z
    const downloadBytes = Math.floor(sub.dataUsedGb * 1024 * 1024 * 1024);
    let totalBytes = 0;
    if (sub.dataLimitGb === "infinite") {
      totalBytes = 100 * 1024 * 1024 * 1024 * 1024; // 100 TB as infinite placeholder
    } else {
      totalBytes = Math.floor(sub.dataLimitGb * 1024 * 1024 * 1024);
    }

    let expireTimestamp = 0;
    if (sub.expiryDate !== "never" && sub.expiryDate) {
      expireTimestamp = Math.floor(new Date(sub.expiryDate).getTime() / 1000);
    }

    const userInfoHeader = `upload=0; download=${downloadBytes}; total=${totalBytes}; expire=${expireTimestamp}`;

    // Custom configuration generator based on subscription status
    let configsToServe: string[] = [];

    const isDataExceeded = sub.dataLimitGb !== "infinite" && sub.dataUsedGb >= sub.dataLimitGb;
    const isExpired = sub.expiryDate !== "never" && new Date(sub.expiryDate).getTime() < Date.now();

    if (sub.status === "suspended") {
      configsToServe = [
        `vless://suspended-account@127.0.0.1:0?security=none#⚠️+SUBSCRIPTION+SUSPENDED+-+Contact+Admin`
      ];
    } else if (sub.status === "expired" || isExpired) {
      configsToServe = [
        `vless://expired-account@127.0.0.1:0?security=none#⚠️+SUBSCRIPTION+EXPIRED`
      ];
    } else if (isDataExceeded) {
      configsToServe = [
        `vless://limit-exceeded@127.0.0.1:0?security=none#⚠️+DATA+LIMIT+EXCEEDED`
      ];
    } else {
      // Return configured configs, filtering out empty ones
      configsToServe = sub.configs
        .map((c) => c.raw.trim())
        .filter((raw) => raw.length > 0);

      // If no configs exist yet
      if (configsToServe.length === 0) {
        configsToServe = [
          `vless://no-configs@127.0.0.1:0?security=none#⚠️+No+Servers+Available+Yet`
        ];
      }
    }

    // Join with newlines
    const plainTextBody = configsToServe.join("\n") + "\n";

    // Most VPN clients expect a Base64-encoded string representing the list of configs,
    // but some apps or manual requests support raw plaintext.
    const responseBody = renderRaw 
      ? plainTextBody 
      : Buffer.from(plainTextBody, "utf-8").toString("base64");

    // Serve the subscription response with headers compatible with v2ray client importers
    return new NextResponse(responseBody, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        // Tells client apps details about remaining traffic
        "subscription-userinfo": userInfoHeader,
        "profile-title": sub.name,
        "profile-update-interval": "6", // request client to update every 6 hours
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      },
    });
  } catch (err: any) {
    return new NextResponse(`Internal Server Error: ${err.message}`, {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
