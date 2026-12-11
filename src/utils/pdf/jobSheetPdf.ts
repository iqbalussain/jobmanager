import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import type { DashboardJob } from "@/types/jobOrder";
import { buildJobSummaryHtml } from "@/utils/printJobSummary";

/** Builds a one-page A4 job sheet matching Print Summary and saves it as PDF. */
export async function downloadJobSheetPdf(job: DashboardJob): Promise<void> {
  const html = buildJobSummaryHtml(job as any);

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.left = "-10000px";
  iframe.style.top = "0";
  iframe.style.width = "794px";
  iframe.style.height = "1123px";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  try {
    const doc = iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) return;

    doc.open();
    doc.write(html);
    doc.close();

    await new Promise<void>((resolve) => {
      iframe.onload = () => resolve();
      setTimeout(resolve, 400);
    });

    const target = doc.querySelector(".a4-sheet") as HTMLElement | null;
    if (!target) return;

    const canvas = await html2canvas(target, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
    });

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 8;
    const usableW = pageWidth - margin * 2;
    const usableH = Math.min(pageHeight - margin * 2, (canvas.height * usableW) / canvas.width);

    pdf.addImage(imgData, "PNG", margin, margin, usableW, usableH);
    pdf.save(`Job-Order-${job.jobOrderNumber}.pdf`);
  } finally {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  }
}
