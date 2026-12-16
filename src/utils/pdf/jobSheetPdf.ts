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
  iframe.style.width = "733px";
  iframe.style.height = "1062px";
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

    await (doc as Document & { fonts?: FontFaceSet }).fonts?.ready;

    await Promise.all(
      Array.from(doc.images).map((img) =>
        img.complete ? Promise.resolve() : new Promise<void>((res) => { img.onload = () => res(); img.onerror = () => res(); })
      )
    );

    const canvas = await html2canvas(target, {
      scale: 2,
      useCORS: true,
      windowWidth: 733,
      backgroundColor: "#ffffff",
      logging: false,
    });

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const margin = 8;
    const maxW = 194;
    const maxH = 281;
    // Fit inside the printable area while keeping the aspect ratio, so long descriptions never stretch the layout.
    const scale = Math.min(maxW / canvas.width, maxH / canvas.height);
    const drawW = canvas.width * scale;
    const drawH = canvas.height * scale;
    const offsetX = margin + (maxW - drawW) / 2;

    pdf.addImage(imgData, "PNG", offsetX, margin, drawW, drawH);
    pdf.save(`Job-Order-${job.jobOrderNumber}.pdf`);
  } finally {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  }
}
