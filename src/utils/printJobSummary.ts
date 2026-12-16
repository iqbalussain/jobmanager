import { Job } from "@/pages/Index";
import faviconUrl from "@/assets/favicon.png";

function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Strips HTML tags cleanly (if rich text) and returns the first non-empty trimmed string. */
function firstText(...values: unknown[]): string {
  for (const v of values) {
    if (v === null || v === undefined) continue;
    const s = String(v)
      .replace(/<\s*br\s*\/?>/gi, "\n")
      .replace(/<\/\s*(p|div|li|tr|h[1-6])\s*>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    if (s) return s;
  }
  return "";
}

function humanize(value: unknown): string {
  return String(value ?? "").replace(/[_-]+/g, " ").toUpperCase();
}

function formatDate(value: unknown): { date: string; time: string } {
  if (!value) return { date: "—", time: "" };
  const raw = String(value);
  // Date-only values (YYYY-MM-DD) are parsed as local dates with no time, avoiding a fake timezone-shifted time.
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (dateOnly) {
    const d = new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
    return { date: d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }), time: "" };
  }
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return { date: escapeHtml(value), time: "" };
  return {
    date: d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }),
    time: d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
  };
}

function formatCurrency(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (Number.isNaN(num)) return escapeHtml(value);
  return `OMR ${num.toFixed(3)}`;
}

function getStatusPalette(rawStatus: string): { bg: string; labelColor: string } {
  const s = rawStatus.toLowerCase();
  if (s === "invoiced" || s === "completed" || s === "finished") {
    return { bg: "#059669", labelColor: "#d1fae5" };
  }
  if (s === "pending") {
    return { bg: "#d97706", labelColor: "#fef3c7" };
  }
  if (s === "cancelled" || s === "rejected") {
    return { bg: "#dc2626", labelColor: "#fee2e2" };
  }
  return { bg: "#4f46e5", labelColor: "#e0e7ff" };
}

function getApprovalPalette(rawApproval: string): { bg: string; color: string; border: string } {
  const s = rawApproval.toLowerCase();
  if (s.includes("approved") && !s.includes("pending")) {
    return { bg: "#d1fae5", color: "#065f46", border: "#6ee7b7" };
  }
  if (s.includes("reject") || s.includes("cancel")) {
    return { bg: "#fee2e2", color: "#991b1b", border: "#fca5a5" };
  }
  return { bg: "#fef3c7", color: "#92400e", border: "#fcd34d" };
}

export function buildJobSummaryHtml(job: Job): string {
  const j = job as Record<string, any>;
  const jobNum = escapeHtml(j.jobOrderNumber ?? j.id ?? "—");
  const rawStatus = String(j.status ?? "pending");
  const status = escapeHtml(humanize(rawStatus));
  const statusPalette = getStatusPalette(rawStatus);
  const priority = escapeHtml(humanize(j.priority ?? "medium"));
  const invoiceNo = j.invoiceNumber ? escapeHtml(j.invoiceNumber) : "";

  const customerName = escapeHtml(j.customer ?? j.customerName ?? j.clientName ?? "Walk-in / Client");
  const branch = escapeHtml(j.branch || "Head Office");
  const phone = escapeHtml(j.customerPhone ?? j.phone ?? "Not Provided");
  const email = escapeHtml(j.customerEmail ?? j.email ?? "Not Provided");
  const address = escapeHtml(j.customerAddress ?? j.address ?? "Counter Pickup / Local Delivery");

  const salesman = escapeHtml(j.salesman ?? j.salesmanName ?? "—");
  const designer = escapeHtml(j.designer ?? j.designerName ?? "—");
  const assignee = escapeHtml(j.assignee ?? j.assignedToName ?? j.assignedTo ?? "Production Unit");
  const jobTitle = escapeHtml(j.title ?? j.jobTitle ?? "Job Order");
  const category = escapeHtml(j.category ?? j.serviceType ?? jobTitle);

  const created = formatDate(j.createdAt ?? j.created_at);
  const due = formatDate(j.dueDate ?? j.due_date);
  const approved = formatDate(j.approvedAt || j.approved_at);
  const delivered = formatDate(j.deliveredAt || j.delivered_at || j.completedAt);

  const totalAmount = j.totalValue ?? j.total_value ?? j.totalAmount ?? j.total ?? j.price ?? j.amount;
  const paidAmount = j.paidAmount ?? j.advance ?? j.paid;
  const balance =
    totalAmount !== undefined && paidAmount !== undefined && !Number.isNaN(Number(totalAmount)) && !Number.isNaN(Number(paidAmount))
      ? Number(totalAmount) - Number(paidAmount)
      : j.balance;

  const description = escapeHtml(
    firstText(
      j.jobOrderDetails,
      j.job_order_details,
      j.descriptionPlain,
      j.description_plain,
      j.description,
    ) || "No description provided.",
  );
  const notesText = firstText(j.notes, j.approval_notes, j.approvalNotes);
  const notes = notesText ? escapeHtml(notesText) : "";
  const rawApproval = String(j.approvalStatus || j.approval_status || "pending");
  const approvalStatus = escapeHtml(humanize(rawApproval));
  const approvalPalette = getApprovalPalette(rawApproval);

  const printedNow = new Date().toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const faviconSrc = faviconUrl;
  const salesmanSign = salesman && salesman !== "—" && salesman !== "Unassigned" ? salesman : "";
  const designerSign = designer && designer !== "—" && designer !== "Unassigned" ? designer : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Job Order #${jobNum} — Production &amp; Executive Summary</title>
  <style>
    @page { size: A4 portrait; margin: 8mm; }
    * { box-sizing: border-box; font-kerning: none; }
    body {
      font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #1e293b;
      background: #ffffff;
      margin: 0;
      padding: 0;
      font-size: 11px;
      line-height: 1.4;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .a4-sheet {
      width: 733px;
      max-width: 100%;
      min-height: 1062px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 12px;
      background: #ffffff;
    }
    @media print {
      .a4-sheet { width: 194mm; min-height: 281mm; }
    }
    .stack {
      display: flex;
      flex-direction: column;
      gap: 10px;
      flex: 1;
    }
    .header {
      background: linear-gradient(125deg, #ffffff 0%, #f8fafc 60%, #eff6ff 100%);
      border: 1px solid #e2e8f0;
      border-top: 4px solid #4f46e5;
      border-radius: 10px;
      padding: 12px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    .header-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .header-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 2px; }
    .brand-logo {
      width: 48px;
      height: 48px;
      border-radius: 10px;
      object-fit: cover;
      border: 1px solid #e2e8f0;
      flex-shrink: 0;
    }
    /* Inline-block badges with auto height and zero letter-spacing prevent html2canvas baseline clipping & kerning drift. */
    .pill, .badge-amber, .badge-dark, .status-pill {
      display: inline-block;
      height: auto;
      overflow: visible;
      line-height: 1.25;
      letter-spacing: 0;
      white-space: nowrap;
      vertical-align: middle;
    }
    .pill {
      padding: 3px 9px 4px 9px;
      border-radius: 5px;
      font-size: 9.5px;
      font-weight: 700;
      text-transform: uppercase;
      background: #eef2ff;
      color: #4338ca;
      border: 1px solid #c7d2fe;
    }
    .printed { font-size: 10px; color: #64748b; line-height: 1.25; }
    h1 { margin: 3px 0 2px 0; font-size: 20px; font-weight: 800; line-height: 1.2; color: #0f172a; }
    h1 span { color: #4f46e5; }
    .subtitle { margin: 0; font-size: 10.5px; color: #64748b; font-weight: 500; }
    .header-right { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; flex-shrink: 0; }
    .status-pill {
      padding: 4px 12px 5px 12px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 800;
      background: ${statusPalette.bg};
      color: #ffffff;
    }
    .meta-badges { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
    .badge-amber {
      padding: 3px 9px 4px 9px;
      border-radius: 5px;
      font-size: 9.5px;
      font-weight: 700;
      background: #fef3c7;
      color: #78350f;
      border: 1px solid #fcd34d;
    }
    .badge-dark {
      padding: 3px 9px 4px 9px;
      border-radius: 5px;
      font-size: 9.5px;
      font-weight: 700;
      background: #0f172a;
      color: #ffffff;
    }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; align-items: stretch; }
    .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; align-items: stretch; }
    .grid-6 { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; align-items: stretch; }
    .card {
      border-radius: 10px;
      padding: 10px 12px;
      border: 1px solid #e2e8f0;
      page-break-inside: avoid;
    }
    .card-teal { background: #f0fdfa; border-color: #99f6e4; border-top: 4px solid #0d9488; }
    .card-blue { background: #eff6ff; border-color: #bfdbfe; border-top: 4px solid #2563eb; }
    .card-violet { background: #f5f3ff; border-color: #ddd6fe; border-left: 4px solid #7c3aed; }
    .card-emerald { background: #ecfdf5; border-color: #a7f3d0; border-left: 4px solid #059669; }
    .card-indigo {
      background: #eef2ff;
      border-color: #c7d2fe;
      border-left: 4px solid #4f46e5;
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      padding-bottom: 7px;
      margin-bottom: 8px;
      border-bottom: 1px solid rgba(15, 23, 42, 0.08);
    }
    .card-title {
      font-size: 10.5px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0;
      color: #0f172a;
      margin: 0;
      line-height: 1.3;
    }
    .field-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px 10px; align-items: stretch; }
    .field-box {
      background: #ffffff;
      border: 1px solid rgba(15, 23, 42, 0.08);
      border-radius: 6px;
      padding: 7px 9px;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      min-width: 0;
    }
    .field-box-row {
      grid-column: span 2;
      flex-direction: row;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .label {
      display: block;
      font-size: 8.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0;
      color: #64748b;
      margin-bottom: 3px;
      line-height: 1.2;
    }
    .val { font-size: 11px; font-weight: 700; color: #0f172a; word-break: break-word; line-height: 1.3; }
    .subval { font-size: 9px; font-weight: 600; color: #64748b; margin-top: 2px; line-height: 1.25; }
    .desc-box {
      background: #ffffff;
      border: 1px dashed #a5b4fc;
      border-radius: 6px;
      padding: 10px 12px;
      font-size: 11px;
      color: #1e293b;
      white-space: pre-wrap;
      word-break: break-word;
      line-height: 1.55;
      min-height: 140px;
      flex: 1;
    }
    .notes-box {
      background: #ffffff;
      border: 1px solid #c7d2fe;
      border-radius: 6px;
      padding: 8px 12px;
      margin-top: 8px;
      font-size: 10.5px;
      color: #334155;
      white-space: pre-wrap;
      word-break: break-word;
      line-height: 1.45;
    }
    .bottom-block { flex-shrink: 0; }
    .signoff-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 10px; }
    .signoff-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 7px;
      padding: 34px 12px 10px 12px;
      text-align: center;
    }
    .signoff-line {
      border-top: 1px solid #94a3b8;
      padding-top: 5px;
      font-size: 9px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0;
      color: #334155;
      line-height: 1.25;
    }
    .signoff-sub {
      font-size: 9px;
      font-weight: 500;
      color: #64748b;
      margin-top: 2px;
      line-height: 1.2;
    }
    .footer {
      background: #0f172a;
      color: #e2e8f0;
      border-radius: 7px;
      padding: 8px 14px 10px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 10px;
      line-height: 1.35;
    }
    .footer strong { color: #fcd34d; }
  </style>
</head>
<body>
  <main class="a4-sheet">
    <div class="stack">
      <header class="header">
        <div class="header-left">
          <img src="${faviconSrc}" alt="Job Flow" class="brand-logo" />
          <div>
            <div class="header-meta">
              <span class="pill">Job Flow • Production Sheet</span>
              <span class="printed">Printed: ${escapeHtml(printedNow)}</span>
            </div>
            <h1>Job Order <span>#${jobNum}</span></h1>
            <p class="subtitle">End-to-End Job Summary &amp; Workshop Production Specification</p>
          </div>
        </div>
        <div class="header-right">
          <div class="status-pill">STATUS: ${status}</div>
          <div class="meta-badges">
            <span class="badge-amber">PRIORITY: ${priority}</span>
            ${invoiceNo ? `<span class="badge-dark">INVOICE: #${invoiceNo}</span>` : ""}
          </div>
        </div>
      </header>

      <div class="grid-2">
        <section class="card card-teal">
          <div class="card-head">
            <h2 class="card-title">Customer &amp; Branch</h2>
            <span class="pill" style="background:#0d9488;color:#ffffff;border-color:#0d9488;">${branch}</span>
          </div>
          <div class="field-grid">
            <div class="field-box"><span class="label">Customer Name</span><span class="val">${customerName}</span></div>
            <div class="field-box"><span class="label">Branch Office</span><span class="val">${branch}</span></div>
            <div class="field-box"><span class="label">Phone Number</span><span class="val">${phone}</span></div>
            <div class="field-box"><span class="label">Email Address</span><span class="val">${email}</span></div>
            <div class="field-box" style="grid-column:span 2;"><span class="label">Delivery / Site Address</span><span class="val">${address}</span></div>
          </div>
        </section>

        <section class="card card-blue">
          <div class="card-head">
            <h2 class="card-title">Team &amp; Workflow Ownership</h2>
            <span class="pill">${jobTitle}</span>
          </div>
          <div class="field-grid">
            <div class="field-box"><span class="label">Salesman</span><span class="val">${salesman}</span></div>
            <div class="field-box"><span class="label">Designer</span><span class="val">${designer}</span></div>
            <div class="field-box"><span class="label">Production / Assignee</span><span class="val">${assignee}</span></div>
            <div class="field-box"><span class="label">Category / Service</span><span class="val">${category}</span></div>
            <div class="field-box field-box-row">
              <div style="min-width:0;"><span class="label">Job Title</span><span class="val">${jobTitle}</span></div>
              <span class="pill" style="background:${approvalPalette.bg};color:${approvalPalette.color};border-color:${approvalPalette.border};">${approvalStatus}</span>
            </div>
          </div>
        </section>
      </div>

      <section class="card card-violet">
        <div class="card-head">
          <h2 class="card-title">Schedule &amp; Production Milestones</h2>
          <span class="badge-amber">Priority: ${priority}</span>
        </div>
        <div class="grid-4">
          <div class="field-box"><span class="label">Created At</span><div class="val">${created.date}</div>${created.time ? `<div class="subval">${created.time}</div>` : ""}</div>
          <div class="field-box" style="background:#fffbeb;border-color:#fcd34d;"><span class="label" style="color:#b45309;">Due Date</span><div class="val">${due.date}</div>${due.time ? `<div class="subval">${due.time}</div>` : ""}</div>
          <div class="field-box"><span class="label">Approved At</span><div class="val">${approved.date}</div><div class="subval">${approved.time || approvalStatus}</div></div>
          <div class="field-box"><span class="label">Delivered / Completed</span><div class="val">${delivered.date}</div>${delivered.time ? `<div class="subval">${delivered.time}</div>` : ""}</div>
        </div>
      </section>

      <section class="card card-emerald">
        <div class="card-head">
          <h2 class="card-title">Financials &amp; Invoicing Breakdown</h2>
          ${invoiceNo ? `<span class="pill" style="background:#059669;color:#ffffff;border-color:#059669;">INVOICE #${invoiceNo}</span>` : ""}
        </div>
        <div class="grid-6">
          <div class="field-box"><span class="label">Invoice #</span><div class="val">${invoiceNo ? `#${invoiceNo}` : "—"}</div></div>
          <div class="field-box"><span class="label">Total Amount</span><div class="val">${formatCurrency(totalAmount)}</div></div>
          <div class="field-box"><span class="label">Tax / Discount</span><div class="val">${escapeHtml(j.tax ?? j.discount ?? "—")}</div></div>
          <div class="field-box"><span class="label">Paid / Advance</span><div class="val">${formatCurrency(paidAmount)}</div></div>
          <div class="field-box"><span class="label">Balance</span><div class="val">${formatCurrency(balance)}</div></div>
          <div class="field-box" style="background:${statusPalette.bg};border-color:${statusPalette.bg};color:#ffffff;"><span class="label" style="color:${statusPalette.labelColor};">Job Status</span><div class="val" style="color:#ffffff;">${status}</div></div>
        </div>
      </section>

      <section class="card card-indigo">
        <div class="card-head">
          <h2 class="card-title">Specifications &amp; Description</h2>
          <span class="pill">${jobTitle}</span>
        </div>
        <div class="desc-box">${description}</div>
        ${notes ? `<div class="notes-box"><strong>Notes:</strong> ${notes}</div>` : ""}
      </section>
    </div>

    <div class="bottom-block">
      <div class="signoff-grid">
        <div class="signoff-box">
          <div class="signoff-line">Salesman</div>
          ${salesmanSign ? `<div class="signoff-sub">${salesmanSign}</div>` : ""}
        </div>
        <div class="signoff-box">
          <div class="signoff-line">Designer</div>
          ${designerSign ? `<div class="signoff-sub">${designerSign}</div>` : ""}
        </div>
        <div class="signoff-box">
          <div class="signoff-line">Approved By</div>
          <div class="signoff-sub">&nbsp;</div>
        </div>
      </div>
      <footer class="footer">
        <span>Job Flow • End-to-End Job Summary</span>
        <span>Designed and Developed by <strong>Seyed Ussain Iqbal</strong></span>
      </footer>
    </div>
  </main>
</body>
</html>`;
}

export function printJobSummary(job: Job) {
  const html = buildJobSummaryHtml(job);
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  iframe.onload = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1000);
  };
}
