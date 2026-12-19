import { format } from "date-fns";
import type { ReportData } from "./reports";

export const COOP_NAME = "Barbaza Multi-Purpose Cooperative";

export interface ReportMeta {
  title: string;
  filters: string;
  generatedBy: string;
  generatedAt: Date;
}

const fileBase = (m: ReportMeta) => `BMPC-${m.title.replace(/[^A-Za-z0-9]+/g, "-")}-${format(m.generatedAt, "yyyyMMdd-HHmm")}`;
const stamp = (m: ReportMeta) => format(m.generatedAt, "MMMM d, yyyy h:mm a");

export async function exportPDF(r: ReportData, m: ReportMeta) {
  const { jsPDF } = await import("jspdf");
  const { autoTable } = await import("jspdf-autotable");
  const doc = new jsPDF({ orientation: r.columns.length > 6 ? "landscape" : "portrait", unit: "pt", format: "a4" });
  const w = doc.internal.pageSize.getWidth();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(20, 74, 51);
  doc.text(COOP_NAME, 40, 44);
  doc.setFontSize(16);
  doc.setTextColor(27, 36, 32);
  doc.text(m.title, 40, 66);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(91, 104, 98);
  const lines = doc.splitTextToSize(`Filters: ${m.filters}`, w - 80);
  doc.text(lines, 40, 84);
  const y = 84 + lines.length * 11;
  doc.text(`Generated ${stamp(m)} by ${m.generatedBy}${r.summary ? `  |  ${r.summary}` : ""}`, 40, y);
  autoTable(doc, {
    head: [r.columns],
    body: r.rows,
    startY: y + 12,
    margin: { left: 40, right: 40 },
    styles: { fontSize: 8, cellPadding: 4, textColor: [27, 36, 32], lineColor: [221, 227, 223], lineWidth: 0.5 },
    headStyles: { fillColor: [20, 74, 51], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [246, 248, 246] },
    didDrawPage: () => {
      const h = doc.internal.pageSize.getHeight();
      doc.setFontSize(8);
      doc.setTextColor(140);
      doc.text(`${COOP_NAME} — ${m.title}`, 40, h - 20);
      doc.text(`Page ${doc.getNumberOfPages()}`, w - 40, h - 20, { align: "right" });
    },
  });
  doc.save(`${fileBase(m)}.pdf`);
}

export async function exportXLSX(r: ReportData, m: ReportMeta) {
  const XLSX = await import("xlsx");
  const aoa = [[COOP_NAME], [m.title], [`Filters: ${m.filters}`], [`Generated ${stamp(m)} by ${m.generatedBy}`], r.summary ? [r.summary] : [], [], r.columns, ...r.rows];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = r.columns.map((c, i) => ({ wch: Math.min(48, Math.max(c.length, ...r.rows.map((row) => (row[i] ?? "").length)) + 2) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Report");
  XLSX.writeFile(wb, `${fileBase(m)}.xlsx`);
}

export function exportCSV(r: ReportData, m: ReportMeta) {
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = [[COOP_NAME], [m.title], [`Filters: ${m.filters}`], [`Generated ${stamp(m)} by ${m.generatedBy}`], [], r.columns, ...r.rows].map((row) => row.map((c) => esc(String(c))).join(","));
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${fileBase(m)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
