import { File, Paths } from "expo-file-system";
import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

import { analyze, type AnalysisResult, type Finding, parseScanText } from "@/lib/detector";

const DEMO_SCAN = `ssid,bssid,channel,signal,security
OfficeNet,02:11:22:33:44:55,36,-42,WPA2
OfficeNet,02:11:22:33:44:66,36,-38,OPEN
Coffee Shop Free WiFi,AA:BB:CC:DD:EE:FF,6,-55,OPEN
`;

const PAPER = "#F2EBDD";
const SURFACE = "#FFFDF8";
const INK = "#24231F";
const MUTED = "#756F64";
const RULE = "#D9CDBB";
const BURGUNDY = "#8B1E3F";
const TEAL = "#0F766E";
const AMBER = "#B46A16";

function severityColor(severity: Finding["severity"]): string {
  if (severity === "HIGH") return BURGUNDY;
  if (severity === "MEDIUM") return AMBER;
  return TEAL;
}

function severityLabel(severity: Finding["severity"]): string {
  if (severity === "HIGH") return "ACTION";
  if (severity === "MEDIUM") return "REVIEW";
  return "CONTEXT";
}

function prettyEvidence(evidence: Record<string, unknown>): string {
  return Object.entries(evidence)
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`)
    .join("  ·  ");
}

export default function HomeScreen() {
  const [result, setResult] = useState<AnalysisResult>(() => analyze(parseScanText(DEMO_SCAN)));
  const [sourceLabel, setSourceLabel] = useState("Offline demonstration");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Ready to read a scan export.");

  const highCount = useMemo(() => result.findings.filter((item) => item.severity === "HIGH").length, [result]);
  const mediumCount = useMemo(() => result.findings.filter((item) => item.severity === "MEDIUM").length, [result]);

  const loadDemo = () => {
    setResult(analyze(parseScanText(DEMO_SCAN)));
    setSourceLabel("Offline demonstration");
    setStatus("Demo loaded locally. No network access was used.");
  };

  const importScan = async () => {
    setBusy(true);
    setStatus("Choose a CSV or JSON scan export.");
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ["text/csv", "application/json", "text/plain"],
        copyToCacheDirectory: true,
      });
      if (picked.canceled) {
        setStatus("Import canceled. The previous analysis is still shown.");
        return;
      }
      const asset = picked.assets[0];
      const text = await new File(asset.uri).text();
      const next = analyze(parseScanText(text));
      setResult(next);
      setSourceLabel(asset.name || "Imported scan");
      setStatus(`Analyzed ${next.observations} observations locally.`);
    } catch (error) {
      setStatus(`Could not read that file: ${error instanceof Error ? error.message : "unsupported format"}`);
    } finally {
      setBusy(false);
    }
  };

  const exportResults = async () => {
    setBusy(true);
    try {
      const file = new File(Paths.cache, `wifi-guard-results-${Date.now()}.json`);
      await file.write(JSON.stringify({ source: sourceLabel, ...result }, null, 2));
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: "application/json",
          dialogTitle: "Export WiFi Guard results",
          UTI: "public.json",
        });
        setStatus("Export ready to share.");
      } else {
        setStatus("The JSON result was prepared locally. Sharing is available on Android and iOS.");
      }
    } catch (error) {
      setStatus(`Could not export results: ${error instanceof Error ? error.message : "unknown error"}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.masthead}>
          <View style={styles.brandMark}>
            <View style={styles.signalArcLarge} />
            <View style={styles.signalArcSmall} />
            <View style={styles.signalDot} />
          </View>
          <View style={styles.brandCopy}>
            <Text style={styles.eyebrow}>FIELD NOTE 001 / PASSIVE ONLY</Text>
            <Text style={styles.title}>WiFi Guard</Text>
          </View>
          <View style={styles.modeStamp}>
            <Text style={styles.modeStampText}>LOCAL</Text>
          </View>
        </View>

        <View style={styles.rule} />
        <Text style={styles.kicker}>READ THE SIGNAL BEFORE YOU JOIN</Text>
        <Text style={styles.intro}>
          A quiet check for evil-twin and social-engineering indicators in an authorized scan export.
        </Text>

        <View style={styles.summaryCard}>
          <View style={styles.summaryTopline}>
            <Text style={styles.cardLabel}>CURRENT CASE</Text>
            <Text style={styles.sourceText} numberOfLines={1}>{sourceLabel}</Text>
          </View>
          <View style={styles.summaryRow}>
            <View style={styles.metricBlock}>
              <Text style={styles.metricValue}>{result.observations}</Text>
              <Text style={styles.metricLabel}>OBSERVATIONS</Text>
            </View>
            <View style={styles.metricBlock}>
              <Text style={[styles.metricValue, highCount > 0 && { color: BURGUNDY }]}>{highCount}</Text>
              <Text style={styles.metricLabel}>ACTION FLAGS</Text>
            </View>
            <View style={styles.metricBlock}>
              <Text style={[styles.metricValue, mediumCount > 0 && { color: AMBER }]}>{mediumCount}</Text>
              <Text style={styles.metricLabel}>REVIEWS</Text>
            </View>
          </View>
          <View style={styles.summaryFoot}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>{status}</Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          <Pressable style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]} onPress={importScan} disabled={busy}>
            {busy ? <ActivityIndicator color={SURFACE} /> : <Text style={styles.primaryButtonText}>IMPORT SCAN</Text>}
          </Pressable>
          <Pressable style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]} onPress={loadDemo} disabled={busy}>
            <Text style={styles.secondaryButtonText}>RUN DEMO</Text>
          </Pressable>
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Evidence log</Text>
          <Text style={styles.sectionMeta}>{result.findings.length} FLAGS</Text>
        </View>

        {result.findings.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No indicators in this scan.</Text>
            <Text style={styles.emptyCopy}>That is a clean read against the rules in this local detector. Verify the source inventory before trusting a network.</Text>
          </View>
        ) : (
          result.findings.map((finding, index) => {
            const tone = severityColor(finding.severity);
            return (
              <View key={`${finding.code}-${finding.ssid}-${index}`} style={styles.findingCard}>
                <View style={styles.findingHeader}>
                  <View style={[styles.indexMarker, { backgroundColor: tone }]}>
                    <Text style={styles.indexMarkerText}>{String(index + 1).padStart(2, "0")}</Text>
                  </View>
                  <View style={styles.findingHeadingCopy}>
                    <Text style={styles.findingCode}>{finding.code.replaceAll("_", " ")}</Text>
                    <Text style={styles.findingSsid} numberOfLines={1}>{finding.ssid}</Text>
                  </View>
                  <Text style={[styles.severityStamp, { color: tone, borderColor: tone }]}>{severityLabel(finding.severity)}</Text>
                </View>
                <Text style={styles.findingMessage}>{finding.message}</Text>
                <Text style={styles.evidenceText}>{prettyEvidence(finding.evidence)}</Text>
              </View>
            );
          })
        )}

        <View style={styles.noteCard}>
          <Text style={styles.noteLabel}>BOUNDARY NOTE</Text>
          <Text style={styles.noteTitle}>This app observes. It does not interfere.</Text>
          <Text style={styles.noteCopy}>WiFi Guard never joins networks, transmits frames, deauthenticates clients, probes captive portals, or collects passwords. Findings are indicators for an authorized review, not proof of abuse.</Text>
        </View>

        <Pressable style={({ pressed }) => [styles.exportButton, pressed && styles.pressed]} onPress={exportResults} disabled={busy}>
          <Text style={styles.exportButtonText}>EXPORT RESULTS AS JSON</Text>
          <Text style={styles.exportArrow}>→</Text>
        </Pressable>

        <Text style={styles.footer}>WIFI GUARD / LOCAL ANALYSIS / {new Date().getFullYear()}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: PAPER },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 36 },
  masthead: { flexDirection: "row", alignItems: "center", minHeight: 58 },
  brandMark: { width: 44, height: 44, borderRadius: 10, backgroundColor: BURGUNDY, marginRight: 12, overflow: "hidden", justifyContent: "flex-end", alignItems: "center", paddingBottom: 9 },
  signalArcLarge: { position: "absolute", width: 32, height: 22, borderTopLeftRadius: 32, borderTopRightRadius: 32, borderWidth: 2, borderBottomWidth: 0, borderColor: SURFACE, top: 10 },
  signalArcSmall: { position: "absolute", width: 19, height: 13, borderTopLeftRadius: 19, borderTopRightRadius: 19, borderWidth: 2, borderBottomWidth: 0, borderColor: "#D7B2BE", top: 17 },
  signalDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#E7C05A" },
  brandCopy: { flex: 1 },
  eyebrow: { fontSize: 10, letterSpacing: 1.3, color: MUTED, fontWeight: "700" },
  title: { fontSize: 26, lineHeight: 30, color: INK, fontWeight: "800", letterSpacing: -0.5 },
  modeStamp: { borderWidth: 1, borderColor: TEAL, paddingHorizontal: 8, paddingVertical: 5, transform: [{ rotate: "-3deg" }] },
  modeStampText: { color: TEAL, fontSize: 10, letterSpacing: 1.2, fontWeight: "800" },
  rule: { height: 1, backgroundColor: RULE, marginTop: 16, marginBottom: 20 },
  kicker: { color: BURGUNDY, fontSize: 11, letterSpacing: 1.7, fontWeight: "800", marginBottom: 8 },
  intro: { color: INK, fontSize: 18, lineHeight: 25, fontWeight: "600", maxWidth: 340 },
  summaryCard: { backgroundColor: SURFACE, borderWidth: 1, borderColor: RULE, marginTop: 20, padding: 16, shadowColor: "#4B3B2C", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  summaryTopline: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderBottomWidth: 1, borderBottomColor: RULE, paddingBottom: 11 },
  cardLabel: { color: MUTED, fontSize: 10, letterSpacing: 1.3, fontWeight: "800" },
  sourceText: { color: TEAL, fontSize: 11, fontWeight: "700", maxWidth: 170 },
  summaryRow: { flexDirection: "row", paddingVertical: 17 },
  metricBlock: { flex: 1, borderRightWidth: 1, borderRightColor: RULE, paddingLeft: 2 },
  metricValue: { color: INK, fontSize: 30, lineHeight: 33, fontWeight: "800" },
  metricLabel: { color: MUTED, fontSize: 9, letterSpacing: 0.7, fontWeight: "800", marginTop: 3 },
  summaryFoot: { flexDirection: "row", alignItems: "center", paddingTop: 11, borderTopWidth: 1, borderTopColor: RULE },
  statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: TEAL, marginRight: 8 },
  statusText: { color: MUTED, fontSize: 12, flex: 1 },
  actionRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  primaryButton: { flex: 1, minHeight: 48, backgroundColor: BURGUNDY, justifyContent: "center", alignItems: "center", paddingHorizontal: 14 },
  primaryButtonText: { color: SURFACE, fontSize: 12, letterSpacing: 1, fontWeight: "800" },
  secondaryButton: { minHeight: 48, borderWidth: 1, borderColor: BURGUNDY, justifyContent: "center", alignItems: "center", paddingHorizontal: 18 },
  secondaryButtonText: { color: BURGUNDY, fontSize: 12, letterSpacing: 1, fontWeight: "800" },
  pressed: { opacity: 0.72 },
  sectionHeading: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 30, marginBottom: 11 },
  sectionTitle: { color: INK, fontSize: 22, fontWeight: "800", letterSpacing: -0.3 },
  sectionMeta: { color: MUTED, fontSize: 10, letterSpacing: 1.2, fontWeight: "800" },
  findingCard: { backgroundColor: SURFACE, borderWidth: 1, borderColor: RULE, padding: 14, marginBottom: 10 },
  findingHeader: { flexDirection: "row", alignItems: "flex-start" },
  indexMarker: { width: 28, height: 28, justifyContent: "center", alignItems: "center", marginRight: 10 },
  indexMarkerText: { color: SURFACE, fontSize: 11, fontWeight: "800" },
  findingHeadingCopy: { flex: 1, paddingRight: 7 },
  findingCode: { color: INK, fontSize: 12, fontWeight: "800", letterSpacing: 0.3, textTransform: "uppercase" },
  findingSsid: { color: TEAL, fontSize: 13, fontWeight: "700", marginTop: 3 },
  severityStamp: { fontSize: 9, fontWeight: "800", letterSpacing: 0.7, borderWidth: 1, paddingHorizontal: 5, paddingVertical: 3 },
  findingMessage: { color: INK, fontSize: 14, lineHeight: 20, marginTop: 13 },
  evidenceText: { color: MUTED, fontSize: 11, lineHeight: 16, marginTop: 11, paddingTop: 9, borderTopWidth: 1, borderTopColor: RULE },
  emptyCard: { backgroundColor: SURFACE, borderWidth: 1, borderColor: RULE, padding: 18 },
  emptyTitle: { color: TEAL, fontSize: 16, fontWeight: "800" },
  emptyCopy: { color: MUTED, fontSize: 13, lineHeight: 19, marginTop: 7 },
  noteCard: { borderLeftWidth: 3, borderLeftColor: TEAL, backgroundColor: "#E4EFEA", padding: 15, marginTop: 10 },
  noteLabel: { color: TEAL, fontSize: 10, letterSpacing: 1.2, fontWeight: "800" },
  noteTitle: { color: INK, fontSize: 16, fontWeight: "800", marginTop: 5 },
  noteCopy: { color: INK, fontSize: 12, lineHeight: 18, marginTop: 6 },
  exportButton: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: BURGUNDY, paddingVertical: 16, marginTop: 20 },
  exportButtonText: { color: BURGUNDY, fontSize: 11, letterSpacing: 1.1, fontWeight: "800" },
  exportArrow: { color: BURGUNDY, fontSize: 22, fontWeight: "300" },
  footer: { color: MUTED, fontSize: 9, letterSpacing: 1.2, textAlign: "center", marginTop: 28 },
});
