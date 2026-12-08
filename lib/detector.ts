export type Severity = "HIGH" | "MEDIUM" | "LOW";

export type Observation = {
  ssid: string;
  bssid?: string;
  channel?: string;
  signal?: number;
  security?: string;
};

export type Finding = {
  severity: Severity;
  code: string;
  ssid: string;
  message: string;
  evidence: Record<string, unknown>;
};

export type AnalysisResult = {
  observations: number;
  findings: Finding[];
};

const SUSPICIOUS_NAME = /(?:free|guest|public|airport|hotel|cafe|coffee|wifi|wi-?fi|login|portal|verify|update|upgrade|support|helpdesk|admin)/i;

function parseSignal(value: unknown): number | undefined {
  if (value === undefined || value === null || String(value).trim() === "") return undefined;
  const match = String(value).match(/-?\d+/);
  return match ? Number(match[0]) : undefined;
}

function normalizedSecurity(value: unknown): string {
  const security = String(value ?? "").trim().toUpperCase().replace(/\s/g, "");
  if (!security || security === "--" || security === "NONE" || security === "OPEN") return "OPEN";
  if (security.includes("WPA3")) return "WPA3";
  if (security.includes("WPA2")) return "WPA2";
  if (security.includes("WPA")) return "WPA";
  if (security.includes("WEP")) return "WEP";
  return security;
}

function normalizedRecord(record: Record<string, unknown>): Observation {
  const values = Object.fromEntries(Object.entries(record).map(([key, value]) => [key.trim().toLowerCase(), value]));
  return {
    ssid: String(values.ssid ?? "").trim(),
    bssid: String(values.bssid ?? values.mac ?? "").trim().toUpperCase(),
    channel: String(values.channel ?? values.chan ?? "").trim(),
    signal: parseSignal(values.signal ?? values.rssi),
    security: String(values.security ?? values.security_type ?? "").trim(),
  };
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"' && line[index + 1] === '"' && quoted) {
      field += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === "," && !quoted) {
      fields.push(field);
      field = "";
    } else {
      field += character;
    }
  }
  fields.push(field);
  return fields;
}

function parseCsv(text: string): Observation[] {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]).map((header) => header.trim().toLowerCase());
  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    return normalizedRecord(Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""])));
  });
}

export function parseScanText(text: string): Observation[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    const parsed = JSON.parse(trimmed) as unknown;
    const rows = Array.isArray(parsed)
      ? parsed
      : Array.isArray((parsed as { networks?: unknown[] }).networks)
        ? (parsed as { networks: unknown[] }).networks
        : [parsed];
    return rows.filter((row): row is Record<string, unknown> => typeof row === "object" && row !== null).map(normalizedRecord);
  }
  return parseCsv(trimmed);
}

function isLocallyAdministered(bssid: string): boolean {
  const compact = bssid.replace(/[^0-9A-F]/gi, "");
  return compact.length >= 2 && (Number.parseInt(compact.slice(0, 2), 16) & 2) !== 0;
}

export function analyze(observations: Observation[]): AnalysisResult {
  const usable = observations.filter((observation) => observation.ssid.trim().length > 0);
  const groups = new Map<string, Observation[]>();
  for (const observation of usable) {
    const key = observation.ssid.trim().replace(/\s+/g, " ").toLowerCase();
    groups.set(key, [...(groups.get(key) ?? []), observation]);
  }

  const findings: Finding[] = [];
  for (const group of groups.values()) {
    const display = group[0].ssid;
    const securityTypes = new Set(group.map((item) => normalizedSecurity(item.security)));
    const bssids = [...new Set(group.map((item) => item.bssid).filter(Boolean))] as string[];

    if (securityTypes.has("OPEN") && securityTypes.size > 1) {
      findings.push({
        severity: "HIGH",
        code: "OPEN_CLONE_OF_SECURED_SSID",
        ssid: display,
        message: "The same SSID appears both open and secured. Verify the expected configuration before joining.",
        evidence: { securityTypes: [...securityTypes].sort(), bssids: bssids.sort() },
      });
    } else if (securityTypes.has("OPEN")) {
      findings.push({
        severity: "MEDIUM",
        code: "OPEN_NETWORK",
        ssid: display,
        message: "The network is advertised without encryption. Avoid entering sensitive information on it.",
        evidence: { bssids: bssids.sort() },
      });
    }

    if (bssids.length > 1 && securityTypes.size > 1) {
      findings.push({
        severity: "MEDIUM",
        code: "MULTIPLE_SECURITY_PROFILES",
        ssid: display,
        message: "One SSID has multiple security profiles across access points. Compare it with the owner’s inventory.",
        evidence: { securityTypes: [...securityTypes].sort(), bssids: bssids.sort() },
      });
    }

    if (bssids.length > 1) {
      const hasVeryStrongSignal = group.some((item) => item.signal !== undefined && item.signal >= -35);
      findings.push({
        severity: "LOW",
        code: "DUPLICATE_SSID_NEARBY",
        ssid: display,
        message: hasVeryStrongSignal
          ? "Several access points advertise this SSID, including one with a very strong signal. Compare BSSID, channel, and security details."
          : "Several access points advertise this SSID. Compare BSSID, channel, and security details with a trusted inventory.",
        evidence: {
          bssids: bssids.sort(),
          channels: group.map((item) => item.channel || null),
          signals: group.map((item) => item.signal ?? null),
        },
      });
    }

    if (SUSPICIOUS_NAME.test(display)) {
      findings.push({
        severity: "LOW",
        code: "SOCIAL_ENGINEERING_NAME",
        ssid: display,
        message: "The SSID uses generic service or login language often seen in social-engineering lures.",
        evidence: { ssid: display },
      });
    }

    for (const item of group) {
      if (item.bssid && isLocallyAdministered(item.bssid)) {
        findings.push({
          severity: "LOW",
          code: "LOCALLY_ADMINISTERED_BSSID",
          ssid: display,
          message: "The BSSID has the locally administered bit set. This is context, not proof of abuse.",
          evidence: { bssid: item.bssid },
        });
      }
    }
  }

  const rank: Record<Severity, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };
  findings.sort((left, right) => rank[left.severity] - rank[right.severity]);
  return { observations: usable.length, findings };
}
