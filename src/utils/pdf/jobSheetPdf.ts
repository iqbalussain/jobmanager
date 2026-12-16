import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import type { DashboardJob } from "@/types/jobOrder";
import { buildJobSummaryHtml } from "@/utils/printJobSummary";
import { supabase } from "@/integrations/supabase/client";

/** Builds a one-page A4 job sheet matching Print Summary and saves it as PDF. */
export async function downloadJobSheetPdf(job: DashboardJob): Promise<void> {
  let enrichedJob: Record<string, any> = { ...job };

  // Ensure description is populated even if Dexie didn't cache `description` or `description_plain`
  const hasLocalDesc = Boolean(
    (enrichedJob.jobOrderDetails && String(enrichedJob.jobOrderDetails).trim()) ||
    (enrichedJob.job_order_details && String(enrichedJob.job_order_details).trim()) ||
    (enrichedJob.descriptionPlain && String(enrichedJob.descriptionPlain).trim()) ||
    (enrichedJob.description_plain && String(enrichedJob.description_plain).trim()) ||
    (enrichedJob.description && String(enrichedJob.description).trim())
  );

  if (!hasLocalDesc && job.id) {
    try {
      const { data } = await supabase
        .from("job_orders")
        .select("job_order_details, description_plain, description")
        .eq("id", job.id)
        .maybeSingle();
      if (data) {
        enrichedJob = {
          ...enrichedJob,
          jobOrderDetails: data.job_order_details || data.description_plain || data.description || "",
          job_order_details: data.job_order_details,
          description_plain: data.description_plain,
          description: data.description,
        };
      }
    } catch {
      // Fall back to local job fields if offline
    }
  }

  const html = buildJobSummaryHtml(enrichedJob as DashboardJob);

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

    // Expand iframe height to fit full sheet so html2canvas never clips the signoff or footer
    const contentHeight = Math.max(1062, target.scrollHeight + 16);
    iframe.style.height = `${contentHeight}px`;

    const canvas = await html2canvas(target, {
      scale: 2,
      useCORS: true,
      width: 733,
      height: target.scrollHeight,
      windowWidth: 733,
      windowHeight: contentHeight,
      scrollX: 0,
      scrollY: 0,
      backgroundColor: "#ffffff",
      logging: false,
      onclone: (clonedDoc) => {
        const sheet = clonedDoc.querySelector(".a4-sheet") as HTMLElement | null;
        if (sheet) {
          sheet.style.width = "733px";
          sheet.style.fontKerning = "none";
        }
      },
    });

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const margin = 8;
    const maxW = 194;
    const maxH = 281;
    // Fit inside the printable area while keeping exact aspect ratio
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
