import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

import type { AnalyticsPayload } from "@/lib/api/admin-analytics";

function formatMoney(amount: number, currency: string): string {
  const n = Number.isFinite(amount) ? amount : 0;
  return `${currency}${n.toFixed(2)}`;
}

type DocWithTable = jsPDF & { lastAutoTable?: { finalY: number } };

export async function exportStatisticsPdf(opts: {
  analytics: AnalyticsPayload;
  chartElement: HTMLElement | null;
  reportTitle: string;
  periodLine: string;
  kpiHead: [string, string];
  kpiRows: [string, string][];
  dailyTitle: string;
  dailyHead: [string, string, string];
  servicesTitle: string;
  servicesHead: [string, string];
  chartTitle: string;
  filename: string;
}): Promise<void> {
  const {
    analytics: a,
    chartElement,
    reportTitle,
    periodLine,
    kpiHead,
    kpiRows,
    dailyTitle,
    dailyHead,
    servicesTitle,
    servicesHead,
    chartTitle,
    filename,
  } = opts;

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 14;
  let y = 18;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(28, 28, 28);
  doc.text(reportTitle, margin, y);
  y += 7;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(80, 80, 80);
  doc.text(periodLine, margin, y);
  y += 10;

  autoTable(doc, {
    startY: y,
    head: [kpiHead],
    body: kpiRows,
    theme: "striped",
    styles: { fontSize: 9, cellPadding: 2 },
    headStyles: {
      fillColor: [198, 167, 106],
      textColor: 255,
      fontStyle: "bold",
    },
    margin: { left: margin, right: margin },
  });

  y = (doc as DocWithTable).lastAutoTable?.finalY ?? y + 40;
  y += 8;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(28, 28, 28);
  doc.text(dailyTitle, margin, y);
  y += 4;

  const dailyRows = a.series
    .filter((d) => d.bookings_count > 0 || d.revenue > 0)
    .map((d) => [
      d.date,
      String(d.bookings_count),
      formatMoney(d.revenue, a.currency),
    ]);
  const dailyBody =
    dailyRows.length > 0
      ? dailyRows
      : a.series.map((d) => [
          d.date,
          String(d.bookings_count),
          formatMoney(d.revenue, a.currency),
        ]);

  autoTable(doc, {
    startY: y,
    head: [dailyHead],
    body: dailyBody,
    theme: "striped",
    styles: { fontSize: 8, cellPadding: 1.5 },
    headStyles: { fillColor: [45, 45, 45], textColor: 255 },
    margin: { left: margin, right: margin },
  });

  y = (doc as DocWithTable).lastAutoTable?.finalY ?? y;
  y += 10;

  if (y > 240) {
    doc.addPage();
    y = 18;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(servicesTitle, margin, y);
  y += 4;

  const svcBody =
    a.services.length > 0
      ? a.services.map((s) => [s.label, String(s.bookings_count)])
      : [["N/A", "0"]];

  autoTable(doc, {
    startY: y,
    head: [servicesHead],
    body: svcBody,
    theme: "striped",
    styles: { fontSize: 8, cellPadding: 1.5 },
    headStyles: { fillColor: [45, 45, 45], textColor: 255 },
    margin: { left: margin, right: margin },
  });

  y = (doc as DocWithTable).lastAutoTable?.finalY ?? y;
  y += 12;

  if (chartElement) {
    try {
      const dataUrl = await toPng(chartElement, {
        pixelRatio: 2,
        backgroundColor: "#0a0a0a",
        cacheBust: true,
      });
      const imgW = pageW - margin * 2;
      const imgH = (imgW * 9) / 16;
      if (y + imgH > doc.internal.pageSize.getHeight() - 16) {
        doc.addPage();
        y = 18;
      }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(28, 28, 28);
      doc.text(chartTitle, margin, y);
      y += 6;
      doc.addImage(dataUrl, "PNG", margin, y, imgW, Math.min(imgH, 85));
    } catch {
      /* optional snapshot */
    }
  }

  doc.save(filename);
}
