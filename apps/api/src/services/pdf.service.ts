import PDFDocument from "pdfkit";
import type { Response } from "express";

interface InvoiceData {
  invoiceNo: string;
  businessName: string;
  businessAddress?: string | null;
  businessPhone?: string | null;
  currency: string;
  customerName: string;
  customerPhone?: string | null;
  createdAt: Date;
  items: { name: string; quantity: number; unitPrice: number }[];
  subtotal: number;
  taxAmount: number;
  deliveryFee: number;
  discount: number;
  total: number;
}

// Renders straight to the HTTP response stream — no temp files, no cloud
// upload needed for an MVP invoice. Swapping this for "render once, upload
// to Cloudinary/S3, store the URL" is a small later change if you want
// invoices to be shareable via a permanent link instead of regenerated
// on each download.
export function streamInvoicePdf(res: Response, data: InvoiceData) {
  const doc = new PDFDocument({ margin: 50 });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${data.invoiceNo}.pdf"`);
  doc.pipe(res);

  doc.fontSize(20).text(data.businessName, { continued: false });
  doc.fontSize(10).fillColor("#555").text(data.businessAddress ?? "");
  doc.text(data.businessPhone ?? "");
  doc.moveDown();

  doc.fillColor("#000").fontSize(16).text(`Invoice ${data.invoiceNo}`);
  doc.fontSize(10).fillColor("#555").text(data.createdAt.toLocaleDateString());
  doc.moveDown();

  doc.fillColor("#000").fontSize(11).text(`Bill to: ${data.customerName}`);
  if (data.customerPhone) doc.text(data.customerPhone);
  doc.moveDown();

  const tableTop = doc.y;
  doc.fontSize(10).fillColor("#000");
  doc.text("Item", 50, tableTop, { width: 220 });
  doc.text("Qty", 280, tableTop, { width: 60, align: "right" });
  doc.text("Unit Price", 350, tableTop, { width: 90, align: "right" });
  doc.text("Total", 450, tableTop, { width: 90, align: "right" });
  doc.moveTo(50, tableTop + 15).lineTo(540, tableTop + 15).strokeColor("#ccc").stroke();

  let y = tableTop + 22;
  for (const item of data.items) {
    doc.text(item.name, 50, y, { width: 220 });
    doc.text(String(item.quantity), 280, y, { width: 60, align: "right" });
    doc.text(`${data.currency} ${item.unitPrice.toFixed(2)}`, 350, y, { width: 90, align: "right" });
    doc.text(`${data.currency} ${(item.unitPrice * item.quantity).toFixed(2)}`, 450, y, { width: 90, align: "right" });
    y += 20;
  }

  y += 10;
  doc.moveTo(350, y).lineTo(540, y).strokeColor("#ccc").stroke();
  y += 10;

  const row = (label: string, value: string, bold = false) => {
    doc.font(bold ? "Helvetica-Bold" : "Helvetica");
    doc.text(label, 350, y, { width: 90 });
    doc.text(value, 450, y, { width: 90, align: "right" });
    y += 18;
  };

  row("Subtotal", `${data.currency} ${data.subtotal.toFixed(2)}`);
  row("Tax", `${data.currency} ${data.taxAmount.toFixed(2)}`);
  row("Delivery", `${data.currency} ${data.deliveryFee.toFixed(2)}`);
  if (data.discount > 0) row("Discount", `-${data.currency} ${data.discount.toFixed(2)}`);
  row("Total", `${data.currency} ${data.total.toFixed(2)}`, true);

  doc.end();
}
