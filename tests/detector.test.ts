import { describe, expect, it } from "vitest";

import { analyze, parseScanText } from "../lib/detector";

describe("WiFi Guard detector", () => {
  it("parses CSV observations", () => {
    const observations = parseScanText("ssid,bssid,signal,security\nOfficeNet,AA:BB:CC:DD:EE:FF,-40,WPA2");
    expect(observations).toHaveLength(1);
    expect(observations[0]).toMatchObject({ ssid: "OfficeNet", bssid: "AA:BB:CC:DD:EE:FF", signal: -40, security: "WPA2" });
  });

  it("detects an open clone of a secured SSID", () => {
    const result = analyze(parseScanText(`[{"ssid":"OfficeNet","bssid":"02:11:22:33:44:55","security":"WPA2"},{"ssid":"OfficeNet","bssid":"02:11:22:33:44:66","security":"OPEN"}]`));
    expect(result.findings.some((finding) => finding.code === "OPEN_CLONE_OF_SECURED_SSID" && finding.severity === "HIGH")).toBe(true);
  });

  it("accepts a single JSON observation and keeps channel evidence", () => {
    const result = analyze(parseScanText('{"ssid":"GuestNet","bssid":"AA:BB:CC:DD:EE:FF","channel":"11","signal":"-62","security":"WPA2"}'));
    const duplicate = analyze(parseScanText("ssid,bssid,channel,signal,security\nGuestNet,AA:BB:CC:DD:EE:01,11,-62,WPA2\nGuestNet,AA:BB:CC:DD:EE:02,44,-70,WPA2"));
    expect(result.observations).toBe(1);
    expect(duplicate.findings.find((finding) => finding.code === "DUPLICATE_SSID_NEARBY")?.evidence.channels).toEqual(["11", "44"]);
  });

  it("keeps locally administered BSSID as context", () => {
    const result = analyze(parseScanText("ssid,bssid,signal,security\nOfficeNet,02:11:22:33:44:55,-42,WPA2"));
    expect(result.findings.some((finding) => finding.code === "LOCALLY_ADMINISTERED_BSSID" && finding.severity === "LOW")).toBe(true);
  });
});
