import { Job } from "@/pages/Index";

function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(value: unknown): string {
  if (!value) return "—";
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return escapeHtml(value);
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatCurrency(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (Number.isNaN(num)) return escapeHtml(value);
  return num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function fieldRow(label: string, value: unknown): string {
  const display = value === null || value === undefined || value === "" ? "—" : escapeHtml(value);
  return `
    <div class="field">
      <div class="label">${escapeHtml(label)}</div>
      <div class="value">${display}</div>
    </div>
  `;
}

export function printJobSummary(job: Job) {
  const j = job as Record<string, any>;

  const items: any[] = Array.isArray(j.items)
    ? j.items
    : Array.isArray(j.orderItems)
      ? j.orderItems
      : [];

  const totalAmount = j.totalAmount ?? j.total ?? j.price ?? j.amount;
  const paidAmount = j.paidAmount ?? j.advance ?? j.paid;
  const balance =
    totalAmount !== undefined && paidAmount !== undefined && !Number.isNaN(Number(totalAmount)) && !Number.isNaN(Number(paidAmount))
      ? Number(totalAmount) - Number(paidAmount)
      : j.balance;

  const itemsHtml = items.length
    ? `
      <section class="card">
        <h2>Line Items (${items.length})</h2>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Item / Description</th>
              <th class="num">Qty</th>
              <th class="num">Unit Price</th>
              <th class="num">Total</th>
            </tr>
          </thead>
          <tbody>
            ${items
              .map((item, idx) => {
                const name = item.name ?? item.title ?? item.description ?? "Item";
                const qty = item.quantity ?? item.qty ?? 1;
                const unit = item.unitPrice ?? item.price ?? item.rate;
                const lineTotal =
                  item.total ??
                  (unit !== undefined && !Number.isNaN(Number(unit)) && !Number.isNaN(Number(qty))
                    ? Number(unit) * Number(qty)
                    : undefined);
                return `
                  <tr>
                    <td>${idx + 1}</td>
                    <td>${escapeHtml(name)}</td>
                    <td class="num">${escapeHtml(qty)}</td>
                    <td class="num">${formatCurrency(unit)}</td>
                    <td class="num">${formatCurrency(lineTotal)}</td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>
      </section>
    `
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Job Summary #${escapeHtml(j.jobOrderNumber ?? j.id ?? "")}</title>
  <style>
    @page {
      size: A4;
      margin: 14mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #111827;
      background: #ffffff;
      margin: 0;
      padding: 0;
      font-size: 12px;
      line-height: 1.45;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #111827;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .header h1 {
      margin: 0 0 4px 0;
      font-size: 20px;
      font-weight: 700;
    }
    .subtitle {
      color: #4b5563;
      font-size: 11px;
    }
    .badges {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      justify-content: flex-end;
    }
    .badge {
      border: 1px solid #d1d5db;
      border-radius: 4px;
      padding: 3px 8px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      background: #f9fafb;
    }
    .card {
      border: 1px solid #e5e7eb;
      border-radius: 6px;
      padding: 10px 12px;
      margin-bottom: 12px;
      page-break-inside: avoid;
    }
    .card h2 {
      margin: 0 0 8px 0;
      font-size: 13px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #374151;
      border-bottom: 1px solid #f3f4f6;
      padding-bottom: 4px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px 14px;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px 14px;
    }
    .field .label {
      font-size: 10px;
      text-transform: uppercase;
      color: #6b7280;
      margin-bottom: 1px;
    }
    .field .value {
      font-size: 12px;
      font-weight: 500;
      color: #111827;
      word-break: break-word;
    }
    .prose {
      white-space: pre-wrap;
      font-size: 12px;
      color: #111827;
      background: #f9fafb;
      border: 1px solid #f3f4f6;
      border-radius: 4px;
      padding: 8px;
      margin-top: 4px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11.5px;
    }
    th, td {
      border-bottom: 1px solid #e5e7eb;
      padding: 6px 8px;
      text-align: left;
    }
    th {
      background: #f9fafb;
      font-weight: 600;
      color: #374151;
    }
    .num {
      text-align: right;
    }
    .footer {
      margin-top: 16px;
      padding-top: 8px;
      border-top: 1px solid #e5e7eb;
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #6b7280;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>Job Order #${escapeHtml(j.jobOrderNumber ?? j.id ?? "—")}</h1>
      <div class="subtitle">End-to-End Job Summary &bull; Printed ${escapeHtml(new Date().toLocaleString())}</div>
    </div>
    <div class="badges">
      <span class="badge">Status: ${escapeHtml(j.status ?? "—")}</span>
      <span class="badge">Priority: ${escapeHtml(j.priority ?? "—")}</span>
      ${j.invoiceNumber ? `<span class="badge">Invoice: ${escapeHtml(j.invoiceNumber)}</span>` : ""}
    </div>
  </div>

  <section class="card">
    <h2>Customer &amp; Contact</h2>
    <div class="grid">
      ${fieldRow("Customer Name", j.customerName ?? j.clientName)}
      ${fieldRow("Phone", j.customerPhone ?? j.phone)}
      ${fieldRow("Email", j.customerEmail ?? j.email)}
      ${fieldRow("Company / Branch", j.companyName ?? j.branch)}
      ${fieldRow("Address", j.customerAddress ?? j.address)}
      ${fieldRow("Job Title", j.title ?? j.jobTitle)}
    </div>
  </section>

  <section class="card">
    <h2>Schedule, Ownership &amp; Approval</h2>
    <div class="grid">
      ${fieldRow("Created At", formatDate(j.createdAt))}
      ${fieldRow("Due Date", formatDate(j.dueDate))}
      ${fieldRow("Last Updated", formatDate(j.updatedAt))}
      ${fieldRow("Assigned To", j.assignedToName ?? j.assignedTo)}
      ${fieldRow("Created By", j.createdByName ?? j.createdBy)}
      ${fieldRow("Approved By", j.approvedByName ?? j.approvedBy)}
      ${fieldRow("Approved At", formatDate(j.approvedAt))}
      ${fieldRow("Completed / Delivered", formatDate(j.completedAt ?? j.deliveredAt))}
      ${fieldRow("Category / Service", j.category ?? j.serviceType)}
    </div>
  </section>

  <section class="card">
    <h2>Financials &amp; Invoicing</h2>
    <div class="grid">
      ${fieldRow("Invoice Number", j.invoiceNumber)}
      ${fieldRow("Total Amount", formatCurrency(totalAmount))}
      ${fieldRow("Paid / Advance", formatCurrency(paidAmount))}
      ${fieldRow("Balance", formatCurrency(balance))}
      ${fieldRow("Payment Status", j.paymentStatus)}
      ${fieldRow("Tax / Discount", j.tax ?? j.discount)}
    </div>
  </section>

  <section class="card">
    <h2>Description &amp; Specifications</h2>
    <div class="grid-2" style="margin-bottom: 8px;">
      ${fieldRow("Quantity", j.quantity)}
      ${fieldRow("Dimensions / Size", j.dimensions ?? j.size)}
    </div>
    <div class="field">
      <div class="label">Description</div>
      <div class="prose">${escapeHtml(j.description ?? "No description provided.")}</div>
    </div>
    ${
      j.notes
        ? `<div class="field" style="margin-top: 8px;">
            <div class="label">Notes</div>
            <div class="prose">${escapeHtml(j.notes)}</div>
          </div>`
        : ""
    }
  </section>

  ${itemsHtml}

  <div class="footer">
    <span>Job Flow &bull; End-to-End Job Summary</span>
    <span>Job ID: ${escapeHtml(j.id ?? "—")}</span>
  </div>
</body>
</html>`;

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
