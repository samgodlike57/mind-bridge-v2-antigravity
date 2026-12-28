import type { GuestCheckIn, MemoryFact } from "./guest-data";
import type { MedicalHistoryReport } from "./medical-history";
import { summarizeCheckInPatterns } from "./triage";

export interface PdfReportOptions {
  checkIns: readonly GuestCheckIn[];
  memoryFacts?: readonly MemoryFact[];
  includeMemoryFacts?: boolean;
  displayAlias?: string;
  rangeLabel: string;
  isDemoData?: boolean;
  generatedAt?: Date;
}

const MOOD_LABELS: Record<number, string> = {
  1: "Very low (1/5)",
  2: "Low (2/5)",
  3: "Okay (3/5)",
  4: "Good (4/5)",
  5: "Very good (5/5)",
};

function sanitizePdfText(input: string): string {
  return input
    .replaceAll("\u2014", " - ")
    .replaceAll("\u2013", "-")
    .replaceAll("\u2018", "'")
    .replaceAll("\u2019", "'")
    .replaceAll("\u201c", '"')
    .replaceAll("\u201d", '"')
    .replaceAll("\u2026", "...")
    .replaceAll("\u00d7", "x")
    .replaceAll("\u2022", "-")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapePdfLiteral(text: string): string {
  return sanitizePdfText(text)
    .replaceAll("\\", "\\\\")
    .replaceAll("(", "\\(")
    .replaceAll(")", "\\)");
}

function wrapText(text: string, maxChars: number): string[] {
  const cleaned = sanitizePdfText(text);
  if (!cleaned) return [];
  const words = cleaned.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      if (word.length <= maxChars) {
        current = word;
      } else {
        for (let i = 0; i < word.length; i += maxChars) {
          lines.push(word.slice(i, i + maxChars));
        }
      }
      continue;
    }
    if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      if (word.length <= maxChars) {
        current = word;
      } else {
        current = "";
        for (let i = 0; i < word.length; i += maxChars) {
          const chunk = word.slice(i, i + maxChars);
          if (chunk.length === maxChars) lines.push(chunk);
          else current = chunk;
        }
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

class PdfCanvas {
  private pages: string[][] = [[]];
  private y = 742;
  private readonly pageWidth = 595;
  private readonly pageHeight = 842;
  private readonly marginLeft = 48;
  private readonly marginBottom = 56;

  private get ops(): string[] {
    const last = this.pages.at(-1);
    if (last) return last;
    const fresh: string[] = [];
    this.pages.push(fresh);
    return fresh;
  }

  ensureSpace(heightNeeded: number): void {
    if (this.y - heightNeeded < this.marginBottom) {
      this.pages.push([]);
      this.y = 758;
    }
  }

  drawHeaderBanner(title: string, subtitle: string, badge?: string): void {
    this.ops.push(
      "q",
      "0.93 0.96 0.94 rg",
      `40 728 ${this.pageWidth - 80} 78 re f`,
      "0.76 0.85 0.81 RG 1 w",
      `40 728 ${this.pageWidth - 80} 78 re S`,
      "Q",
    );
    this.ops.push(
      "BT",
      "/F2 17 Tf",
      "0.16 0.34 0.31 rg",
      `54 780 Td (${escapePdfLiteral(title)}) Tj`,
      "ET",
    );
    this.ops.push(
      "BT",
      "/F1 9.5 Tf",
      "0.33 0.43 0.40 rg",
      `54 760 Td (${escapePdfLiteral(subtitle)}) Tj`,
      "ET",
    );
    if (badge) {
      this.ops.push(
        "BT",
        "/F2 8.5 Tf",
        "0.22 0.46 0.41 rg",
        `54 742 Td (${escapePdfLiteral(badge)}) Tj`,
        "ET",
      );
    }
    this.y = 708;
  }

  drawCalloutBox(heading: string, body: string, tone: "neutral" | "warn" = "neutral"): void {
    const lines = wrapText(body, 82);
    const boxHeight = 26 + lines.length * 13;
    this.ensureSpace(boxHeight + 10);
    const bottomY = this.y - boxHeight;
    const fill = tone === "warn" ? "0.98 0.94 0.88" : "0.94 0.97 0.95";
    const stroke = tone === "warn" ? "0.84 0.72 0.56" : "0.75 0.84 0.80";

    this.ops.push(
      "q",
      `${fill} rg`,
      `${this.marginLeft} ${bottomY.toFixed(1)} 499 ${boxHeight.toFixed(1)} re f`,
      `${stroke} RG 0.8 w`,
      `${this.marginLeft} ${bottomY.toFixed(1)} 499 ${boxHeight.toFixed(1)} re S`,
      "Q",
    );
    let textY = this.y - 16;
    this.ops.push(
      "BT",
      "/F2 9.5 Tf",
      "0.20 0.34 0.31 rg",
      `${this.marginLeft + 10} ${textY.toFixed(1)} Td (${escapePdfLiteral(heading)}) Tj`,
      "ET",
    );
    textY -= 14;
    for (const line of lines) {
      this.ops.push(
        "BT",
        "/F1 9 Tf",
        "0.26 0.33 0.31 rg",
        `${this.marginLeft + 10} ${textY.toFixed(1)} Td (${escapePdfLiteral(line)}) Tj`,
        "ET",
      );
      textY -= 13;
    }
    this.y = bottomY - 14;
  }

  drawSectionTitle(title: string): void {
    this.ensureSpace(28);
    this.ops.push(
      "BT",
      "/F2 11.5 Tf",
      "0.17 0.37 0.33 rg",
      `${this.marginLeft} ${this.y.toFixed(1)} Td (${escapePdfLiteral(title)}) Tj`,
      "ET",
    );
    this.ops.push(
      "q",
      "0.80 0.87 0.84 RG 0.7 w",
      `${this.marginLeft} ${(this.y - 5).toFixed(1)} m 547 ${(this.y - 5).toFixed(1)} l S`,
      "Q",
    );
    this.y -= 20;
  }

  drawKeyValueRow(items: readonly { label: string; value: string }[]): void {
    if (items.length === 0) return;
    this.ensureSpace(52);
    const gap = 10;
    const width = (499 - gap * (items.length - 1)) / items.length;
    const boxHeight = 42;
    const bottomY = this.y - boxHeight;

    items.forEach((item, index) => {
      const x = this.marginLeft + index * (width + gap);
      this.ops.push(
        "q",
        "0.96 0.98 0.97 rg",
        `${x.toFixed(1)} ${bottomY.toFixed(1)} ${width.toFixed(1)} ${boxHeight} re f`,
        "0.82 0.88 0.85 RG 0.7 w",
        `${x.toFixed(1)} ${bottomY.toFixed(1)} ${width.toFixed(1)} ${boxHeight} re S`,
        "Q",
      );
      this.ops.push(
        "BT",
        "/F1 8 Tf",
        "0.40 0.48 0.46 rg",
        `${(x + 9).toFixed(1)} ${(this.y - 14).toFixed(1)} Td (${escapePdfLiteral(item.label)}) Tj`,
        "ET",
      );
      this.ops.push(
        "BT",
        "/F2 11 Tf",
        "0.16 0.31 0.28 rg",
        `${(x + 9).toFixed(1)} ${(this.y - 31).toFixed(1)} Td (${escapePdfLiteral(item.value)}) Tj`,
        "ET",
      );
    });

    this.y = bottomY - 14;
  }

  drawMoodChart(entries: readonly GuestCheckIn[]): void {
    const plotEntries = entries.slice(0, 14).reverse();
    if (plotEntries.length < 2) return;

    const chartHeight = 96;
    const chartWidth = 499;
    this.ensureSpace(chartHeight + 28);
    const bottomY = this.y - chartHeight;

    this.ops.push(
      "q",
      "0.97 0.99 0.98 rg",
      `${this.marginLeft} ${bottomY.toFixed(1)} ${chartWidth} ${chartHeight} re f`,
      "0.83 0.89 0.86 RG 0.7 w",
      `${this.marginLeft} ${bottomY.toFixed(1)} ${chartWidth} ${chartHeight} re S`,
      "Q",
    );

    const plotLeft = this.marginLeft + 34;
    const plotRight = this.marginLeft + chartWidth - 18;
    const plotBottom = bottomY + 20;
    const plotTop = this.y - 14;
    const plotH = plotTop - plotBottom;
    const plotW = plotRight - plotLeft;

    for (let level = 1; level <= 5; level += 1) {
      const ly = plotBottom + ((level - 1) / 4) * plotH;
      this.ops.push(
        "q",
        "0.88 0.92 0.90 RG 0.5 w",
        `${plotLeft.toFixed(1)} ${ly.toFixed(1)} m ${plotRight.toFixed(1)} ${ly.toFixed(1)} l S`,
        "Q",
      );
      this.ops.push(
        "BT",
        "/F1 7.5 Tf",
        "0.42 0.50 0.48 rg",
        `${this.marginLeft + 10} ${(ly - 2.5).toFixed(1)} Td (${level}) Tj`,
        "ET",
      );
    }

    const points = plotEntries.map((entry, idx) => {
      const x =
        plotEntries.length === 1
          ? plotLeft + plotW / 2
          : plotLeft + (idx / (plotEntries.length - 1)) * plotW;
      const y = plotBottom + ((entry.mood - 1) / 4) * plotH;
      return { x, y, entry };
    });

    this.ops.push("q", "0.21 0.52 0.46 RG 1.8 w");
    points.forEach((pt, idx) => {
      this.ops.push(`${pt.x.toFixed(1)} ${pt.y.toFixed(1)} ${idx === 0 ? "m" : "l"}`);
    });
    this.ops.push("S", "Q");

    points.forEach((pt, idx) => {
      this.ops.push(
        "q",
        "0.21 0.52 0.46 rg",
        `${(pt.x - 2.5).toFixed(1)} ${(pt.y - 2.5).toFixed(1)} 5 5 re f`,
        "Q",
      );
      if (idx === 0 || idx === points.length - 1 || points.length <= 7 || idx % 2 === 0) {
        const label = new Date(pt.entry.createdAt).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
        this.ops.push(
          "BT",
          "/F1 7 Tf",
          "0.42 0.50 0.48 rg",
          `${(pt.x - 10).toFixed(1)} ${(bottomY + 7).toFixed(1)} Td (${escapePdfLiteral(label)}) Tj`,
          "ET",
        );
      }
    });

    this.y = bottomY - 14;
  }

  drawBulletList(items: readonly string[]): void {
    for (const item of items) {
      const lines = wrapText(item, 84);
      this.ensureSpace(lines.length * 13 + 6);
      lines.forEach((line, index) => {
        const prefix = index === 0 ? "- " : "  ";
        this.ops.push(
          "BT",
          "/F1 9.5 Tf",
          "0.22 0.29 0.27 rg",
          `${this.marginLeft + 4} ${this.y.toFixed(1)} Td (${escapePdfLiteral(prefix + line)}) Tj`,
          "ET",
        );
        this.y -= 13;
      });
      this.y -= 3;
    }
    this.y -= 6;
  }

  drawEntries(entries: readonly GuestCheckIn[]): void {
    for (const entry of entries) {
      const dateStr = new Date(entry.createdAt).toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      const tags = entry.triggerTags?.length ? ` | Context: ${entry.triggerTags.join(", ")}` : "";
      const sleep = entry.sleepHours !== null ? ` | Sleep: ${entry.sleepHours}h` : "";
      const duration = entry.durationNote ? ` | Duration: ${entry.durationNote}` : "";
      const header = `${dateStr} - ${MOOD_LABELS[entry.mood] ?? `${entry.mood}/5`}${sleep}${duration}${tags}`;
      const noteLines = entry.note ? wrapText(entry.note, 84) : ["(No written note)"];

      this.ensureSpace(18 + noteLines.length * 12 + 8);
      this.ops.push(
        "BT",
        "/F2 9 Tf",
        "0.18 0.34 0.31 rg",
        `${this.marginLeft} ${this.y.toFixed(1)} Td (${escapePdfLiteral(header)}) Tj`,
        "ET",
      );
      this.y -= 13;
      for (const line of noteLines) {
        this.ops.push(
          "BT",
          "/F1 8.8 Tf",
          "0.30 0.38 0.36 rg",
          `${this.marginLeft + 10} ${this.y.toFixed(1)} Td (${escapePdfLiteral(line)}) Tj`,
          "ET",
        );
        this.y -= 12;
      }
      this.y -= 6;
    }
  }

  buildBytes(): Uint8Array {
    const totalPages = this.pages.length;
    const objects: string[] = [];

    // 1: Catalog, 2: Pages, 3: Helvetica Regular, 4: Helvetica Bold
    const pageObjIds: number[] = [];
    const contentObjIds: number[] = [];
    let nextId = 5;
    for (let i = 0; i < totalPages; i += 1) {
      pageObjIds.push(nextId++);
      contentObjIds.push(nextId++);
    }

    objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
    objects.push(
      `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${totalPages} >>\nendobj\n`,
    );
    objects.push("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
    objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");

    const encoder = new TextEncoder();

    this.pages.forEach((pageOps, idx) => {
      const footerOps = [
        "q",
        "0.84 0.89 0.86 RG 0.6 w",
        "48 40 m 547 40 l S",
        "Q",
        "BT",
        "/F1 8 Tf",
        "0.42 0.50 0.48 rg",
        "48 27 Td (MindBridge non-diagnostic personal reflection summary | India helpline: Tele-MANAS 14416) Tj",
        "ET",
        "BT",
        "/F1 8 Tf",
        "0.42 0.50 0.48 rg",
        `504 27 Td (Page ${idx + 1} of ${totalPages}) Tj`,
        "ET",
      ];
      const streamBody = [...pageOps, ...footerOps].join("\n");
      const streamByteLength = encoder.encode(streamBody).length;
      const pageId = pageObjIds[idx]!;
      const contentId = contentObjIds[idx]!;

      objects.push(
        `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this.pageWidth} ${this.pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`,
      );
      objects.push(
        `${contentId} 0 obj\n<< /Length ${streamByteLength} >>\nstream\n${streamBody}\nendstream\nendobj\n`,
      );
    });

    const header = "%PDF-1.4\n";
    const chunks: Uint8Array[] = [encoder.encode(header)];
    const offsets: number[] = [0];
    let currentOffset = chunks[0]!.length;

    for (const obj of objects) {
      offsets.push(currentOffset);
      const bytes = encoder.encode(obj);
      chunks.push(bytes);
      currentOffset += bytes.length;
    }

    const xrefOffset = currentOffset;
    const xrefLines = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`];
    for (let i = 1; i < offsets.length; i += 1) {
      const off = String(offsets[i]!).padStart(10, "0");
      xrefLines.push(`${off} 00000 n \n`);
    }
    const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    chunks.push(encoder.encode(xrefLines.join("") + trailer));

    const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
    const out = new Uint8Array(totalLen);
    let cursor = 0;
    for (const chunk of chunks) {
      out.set(chunk, cursor);
      cursor += chunk.length;
    }
    return out;
  }
}

export function generateDoctorSummaryPdfBytes(options: PdfReportOptions): Uint8Array {
  const generatedAt = options.generatedAt ?? new Date();
  const canvas = new PdfCanvas();
  const summary = summarizeCheckInPatterns(options.checkIns);
  const alias = options.displayAlias?.trim()
    ? options.displayAlias.trim()
    : "Personal Reflection Export";

  canvas.drawHeaderBanner(
    "MindBridge - Reflection & Observation Summary",
    `${alias} | Range: ${options.rangeLabel} | Generated: ${generatedAt.toLocaleDateString(
      "en-US",
      {
        month: "short",
        day: "numeric",
        year: "numeric",
      },
    )}`,
    options.isDemoData
      ? "SYNTHETIC DEMO DATA PREVIEW - NOT REAL USER RECORDS"
      : "Prepared by user for discussion with a qualified clinician",
  );

  canvas.drawCalloutBox(
    "Non-Diagnostic Notice",
    "This summary organizes user-entered mood ratings (1-5), optional sleep logs, triggers, and reflection notes. It is NOT a clinical diagnosis, screening score, or medication recommendation. Only a qualified psychiatrist or mental health professional can evaluate and diagnose.",
    options.isDemoData ? "warn" : "neutral",
  );

  canvas.drawSectionTitle("Overview Snapshot");
  canvas.drawKeyValueRow([
    { label: "Check-ins included", value: String(options.checkIns.length) },
    {
      label: "Mood average (self-rated)",
      value: summary.averageMood !== null ? `${summary.averageMood.toFixed(1)} / 5` : "N/A",
    },
    {
      label: "Sleep average",
      value:
        summary.averageSleep !== null ? `${summary.averageSleep.toFixed(1)} hrs` : "Not logged",
    },
    { label: "Support pattern", value: summary.supportLevel.toUpperCase() },
  ]);

  if (options.checkIns.length >= 2) {
    canvas.drawSectionTitle("Recent Mood Timeline (1 = Very Low, 5 = Very Good)");
    canvas.drawMoodChart(options.checkIns);
  }

  canvas.drawSectionTitle("Observations & Reported Patterns");
  canvas.drawBulletList(summary.observations);

  if (summary.topTriggers.length > 0) {
    canvas.drawSectionTitle("Reported Contexts & Triggers");
    canvas.drawBulletList(
      summary.topTriggers.map(
        (item) => `${item.tag} (noted ${item.count} time${item.count === 1 ? "" : "s"})`,
      ),
    );
  }

  if (options.includeMemoryFacts && options.memoryFacts && options.memoryFacts.length > 0) {
    canvas.drawSectionTitle("User-Saved Context Notes");
    canvas.drawBulletList(options.memoryFacts.map((fact) => fact.fact));
  }

  canvas.drawSectionTitle("Questions to Bring to a Licensed Psychiatrist / Counselor");
  canvas.drawBulletList(summary.psychiatristQuestions);

  if (options.checkIns.length > 0) {
    canvas.drawSectionTitle("Check-in Timeline");
    canvas.drawEntries(options.checkIns.slice(0, 30));
  }

  return canvas.buildBytes();
}

export function generateDoctorSummaryPdfBlob(options: PdfReportOptions): Blob {
  const bytes = generateDoctorSummaryPdfBytes(options);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: "application/pdf" });
}

export interface MedicalHistoryPdfOptions {
  report: MedicalHistoryReport;
  displayAlias?: string;
  isDemoData?: boolean;
  generatedAt?: Date;
}

export function generateMedicalHistoryPdfBytes(options: MedicalHistoryPdfOptions): Uint8Array {
  const { report } = options;
  const generatedAt = options.generatedAt ?? new Date();
  const canvas = new PdfCanvas();
  const alias = options.displayAlias?.trim()
    ? options.displayAlias.trim()
    : "Confidential Intake Report";

  canvas.drawHeaderBanner(
    "MindBridge - Longitudinal Medical & Symptom History",
    `${alias} | Sessions: ${report.analyzedThreadCount} | Updated: ${generatedAt.toLocaleDateString(
      "en-US",
      { month: "short", day: "numeric", year: "numeric" },
    )}`,
    options.isDemoData
      ? "SYNTHETIC DEMO DATA PREVIEW - NOT REAL USER RECORDS"
      : "Prepared automatically from chat history for psychiatrist or therapist review",
  );

  canvas.drawCalloutBox(
    "Clinician Intake Notice (Non-Diagnostic)",
    "This structured summary aggregates symptoms, severity cues, behavioral changes, and life events self-reported across chats to save evaluation time with a licensed psychiatrist or therapist. Screening considerations below are indicators to explore clinically, NOT a formal medical diagnosis.",
    options.isDemoData ? "warn" : "neutral",
  );

  canvas.drawSectionTitle("Observation Status & Overview");
  canvas.drawKeyValueRow([
    { label: "Chats Analyzed", value: String(report.analyzedThreadCount) },
    { label: "User Messages", value: String(report.analyzedMessageCount) },
    { label: "Active Days", value: String(report.distinctDayCount) },
    { label: "Signals Watching", value: String(report.symptoms.length) },
  ]);
  canvas.drawBulletList([report.monitoringSummary, report.chiefPresentation]);

  if (report.alternativeExplanations.length > 0) {
    canvas.drawSectionTitle("Other Everyday / Non-Illness Explanations to Consider");
    canvas.drawBulletList(report.alternativeExplanations);
  }

  if (report.symptoms.length > 0) {
    canvas.drawSectionTitle("Observed Signals & Severity");
    canvas.drawBulletList(
      report.symptoms.map(
        (sym) =>
          `[${sym.severity.toUpperCase()}] ${sym.label} (${sym.category}, mentioned ${sym.mentions}x) - Evidence: "${sym.latestEvidence}"`,
      ),
    );
  }

  if (report.eventsAndTriggers.length > 0) {
    canvas.drawSectionTitle("Contributing Events, Context & Behavioral Shifts");
    canvas.drawBulletList(
      report.eventsAndTriggers.map(
        (ev) =>
          `${ev.title} (${ev.category}) - Impact: ${ev.behavioralImpact} | Note: "${ev.evidence}"`,
      ),
    );
  }

  if (report.behavioralChanges.length > 0) {
    canvas.drawSectionTitle("Behavioral & Functioning Observations");
    canvas.drawBulletList(report.behavioralChanges);
  }

  if (report.clinicalConsiderations.length > 0) {
    canvas.drawSectionTitle("Differential Screening Considerations for Clinician Evaluation");
    canvas.drawBulletList(
      report.clinicalConsiderations.map(
        (con) =>
          `[${con.evidenceBasis} | ${con.priority} Priority] ${con.title}: ${con.rationale}${
            con.otherPossibleReasons.length > 0
              ? ` | Non-illness factors: ${con.otherPossibleReasons.join("; ")}`
              : ""
          }`,
      ),
    );
  }

  if (report.clinicianTakeaways.length > 0) {
    canvas.drawSectionTitle("Clinician Intake Discussion Takeaways");
    canvas.drawBulletList(report.clinicianTakeaways);
  }

  if (report.timelineProgression.length > 0) {
    canvas.drawSectionTitle("Chronological Conversation Progression");
    canvas.drawBulletList(
      report.timelineProgression.slice(0, 12).map((item) => {
        const d = new Date(item.updatedAt).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
        const tags = item.topSymptoms.length > 0 ? ` [${item.topSymptoms.join(", ")}]` : "";
        return `${d} - ${item.threadTitle}${tags}: ${item.summary}`;
      }),
    );
  }

  return canvas.buildBytes();
}

export function generateMedicalHistoryPdfBlob(options: MedicalHistoryPdfOptions): Blob {
  const bytes = generateMedicalHistoryPdfBytes(options);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: "application/pdf" });
}
