import fs from 'fs';
import path from 'path';

export interface VpnConfig {
  id: string;
  name: string;
  type: 'vless' | 'trojan' | 'vmess' | 'ss' | 'ssr' | 'other';
  raw: string;
}

export interface Subscription {
  id: string; // safe secure token
  name: string;
  status: 'active' | 'suspended' | 'expired';
  dataLimitGb: number | 'infinite';
  dataUsedGb: number;
  expiryDate: string; // ISO date string or "never"
  configs: VpnConfig[];
  notes?: string;
  createdAt: string;
}

const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'subscriptions.json');

// Helper to guarantee directory exists
const ensureDbDir = () => {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
};

const SEED_DATA: Subscription[] = [
  {
    id: "premium-vip-fast",
    name: "VIP Premium Fast German-SG",
    status: "active",
    dataLimitGb: 150,
    dataUsedGb: 42.8,
    expiryDate: "2027-01-01",
    configs: [
      {
        id: "conf-1",
        name: "DE - Frankfurt VIP HighSpeed 01",
        type: "vless",
        raw: "vless://4a39dfa6-78b1-4770-9856-11f8e6c79122@de.superfastvpn.xyz:443?encryption=none&security=reality&sni=google.com&alpn=h2%2Chttp%2F1.1&fp=chrome&pbk=E67_75X3g9Gq7m6E&sid=8f3c7&type=tcp&headerType=none#DE+-+Frankfurt+VIP+HighSpeed+01"
      },
      {
        id: "conf-2",
        name: "DE - Berlin Trojan Secure 02",
        type: "trojan",
        raw: "trojan://pass1234@de2.superfastvpn.xyz:443?security=tls&sni=yahoo.com&type=tcp#DE+-+Berlin+Trojan+Secure+02"
      },
      {
        id: "conf-3",
        name: "SG - Changi UltraLow Latency 03",
        type: "vless",
        raw: "vless://8c91bfa3-22f1-4170-a856-55f8e6c79435@sg.superfastvpn.xyz:443?encryption=none&security=reality&sni=microsoft.com&alpn=h2&fp=chrome#SG+-+Changi+UltraLow+Latency+03"
      }
    ],
    notes: "Main subscription for heavy users. Excellent routing through Europe/Aisa and low jitter.",
    createdAt: "2026-05-10T12:00:00.000Z"
  },
  {
    id: "free-general-access",
    name: "Free General-Access Multi-Server",
    status: "active",
    dataLimitGb: "infinite",
    dataUsedGb: 812.5,
    expiryDate: "never",
    configs: [
      {
        id: "conf-4",
        name: "US - Los Angeles VMess Free",
        type: "vmess",
        raw: "vmess://eyJhZGQiOiJ1cy1mcmVlLnN1cGVyZmFzdHZwbi54eXoiLCJhaWQiOiIwIiwiaGF0aCI6Ii8iLCJpZCI6IjFhMmIzYzRkLTVlNmYtN2c4aC05aTBqLWtsbW5vcHFyc3R1diIsImlwIjoiIiwidHlwZSI6Im5vbmUiLCJob3N0IjoiIiwibmV0Ijoid3MiLCJwYXRoIjoiLyIsInBvcnQiOiI4MCIsInBzIjoiVVMgLSBMb3MgQW5nZWxlcyBWTWVzcyBGcmVlIiwidGxzIjoibm9uZSIsInNuaSI6IiIsInZlciI6IjIifQ=="
      },
      {
        id: "conf-5",
        name: "UK - London Shadowsocks Edge",
        type: "ss",
        raw: "ss://Y2hhY2hhMjAtaWV0Zi1wb2x5MTMwNTpzaGFkb3dwYXNzMTIzQHVrLnN1cGVyZmFzdHZwbi54eXo6NDQz#UK+-+London+Shadowsocks+Edge"
      }
    ],
    notes: "Public distribution subscription with infinite data. Rate-limited at peak hours.",
    createdAt: "2026-05-15T08:30:00.000Z"
  },
  {
    id: "expired-test-sub",
    name: "Limited Trial Account (Expired)",
    status: "expired",
    dataLimitGb: 10,
    dataUsedGb: 10.0,
    expiryDate: "2026-05-18",
    configs: [
      {
        id: "conf-6",
        name: "NL - Amsterdam Entry 01",
        type: "vless",
        raw: "vless://1bf8a892-88f1-4770-b856-11f8e6c278b1@nl.superfastvpn.xyz:443?encryption=none&security=reality#NL+-+Amsterdam+Entry+01"
      }
    ],
    notes: "Trial account that expired. Needs manual renewal or payment verification.",
    createdAt: "2026-05-01T10:00:00.000Z"
  }
];

export function getSubscriptions(): Subscription[] {
  try {
    ensureDbDir();
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(SEED_DATA, null, 2), 'utf-8');
      return SEED_DATA;
    }
    const content = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(content) as Subscription[];
  } catch (err) {
    console.error("Error reading subscriptions DB:", err);
    return SEED_DATA;
  }
}

export function saveSubscriptions(subs: Subscription[]): boolean {
  try {
    ensureDbDir();
    fs.writeFileSync(DB_FILE, JSON.stringify(subs, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error("Error writing subscriptions DB:", err);
    return false;
  }
}

export function getSubscriptionById(id: string): Subscription | undefined {
  const subs = getSubscriptions();
  return subs.find((s) => s.id === id);
}

export function addSubscription(sub: Omit<Subscription, 'createdAt'>): Subscription {
  const subs = getSubscriptions();
  const newSub: Subscription = {
    ...sub,
    createdAt: new Date().toISOString()
  };
  subs.push(newSub);
  saveSubscriptions(subs);
  return newSub;
}

export function updateSubscription(id: string, updatedSub: Partial<Subscription>): Subscription | undefined {
  const subs = getSubscriptions();
  const index = subs.findIndex((s) => s.id === id);
  if (index === -1) return undefined;
  
  const current = subs[index];
  const merged: Subscription = {
    ...current,
    ...updatedSub,
    // prevent updating id and createdAt easily
    id: current.id,
    createdAt: current.createdAt
  };
  
  subs[index] = merged;
  saveSubscriptions(subs);
  return merged;
}

export function deleteSubscription(id: string): boolean {
  const subs = getSubscriptions();
  const initialLen = subs.length;
  const filtered = subs.filter((s) => s.id !== id);
  if (filtered.length === initialLen) return false;
  saveSubscriptions(filtered);
  return true;
}
