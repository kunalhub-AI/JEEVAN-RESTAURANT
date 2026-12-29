import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

export function downloadOrderInvoicePdf(params: {
  restaurantName: string;
  gstin?: string;
  address?: string;
  contact?: string;
  footer?: string;
  order: Record<string, unknown>;
  items: Array<Record<string, unknown>>;
}) {
  const doc = new jsPDF();
  const { order, items } = params;

  doc.setFontSize(18);
  doc.setTextColor(124, 58, 237);
  doc.text(params.restaurantName || "Jeevan Restaurant", 14, 18);

  doc.setFontSize(9);
  doc.setTextColor(80, 80, 80);
  if (params.address) doc.text(params.address, 14, 24);
  if (params.contact) doc.text(`Phone: ${params.contact}`, 14, 29);
  if (params.gstin) doc.text(`GSTIN: ${params.gstin}`, 14, 34);

  doc.setFontSize(12);
  doc.setTextColor(20, 20, 20);
  doc.text(`TAX INVOICE — ${String(order.order_number)}`, 14, 44);

  doc.setFontSize(9);
  doc.text(`Customer: ${String(order.customer_name)} (${String(order.customer_mobile || "N/A")})`, 14, 51);
  doc.text(`Date: ${new Date(String(order.created_at)).toLocaleString()}`, 14, 56);
  doc.text(
    `Order Type: ${String(order.order_type)}  |  Status: ${String(order.status)}  |  Payment: ${String(order.payment_method)} (${String(order.payment_status)})`,
    14,
    61
  );

  autoTable(doc, {
    startY: 67,
    head: [["#", "Item", "Qty", "Unit Price (INR)", "Line Total (INR)"]],
    body: items.map((it, idx) => [
      idx + 1,
      String(it.item_name),
      String(it.quantity),
      `Rs. ${Number(it.unit_price).toFixed(2)}`,
      `Rs. ${Number(it.line_total).toFixed(2)}`,
    ]),
    headStyles: { fillColor: [124, 58, 237] },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 110;
  doc.setFontSize(10);
  doc.text(`Subtotal: Rs. ${Number(order.subtotal).toFixed(2)}`, 135, finalY + 10);
  doc.text(`Tax: Rs. ${Number(order.tax_amount).toFixed(2)}`, 135, finalY + 16);
  doc.text(`Discount: -Rs. ${Number(order.discount_amount).toFixed(2)}`, 135, finalY + 22);
  doc.setFontSize(12);
  doc.setTextColor(124, 58, 237);
  doc.text(`Grand Total: Rs. ${Number(order.total_amount).toFixed(2)}`, 135, finalY + 30);

  if (params.footer) {
    doc.setFontSize(9);
    doc.setTextColor(110, 110, 110);
    doc.text(params.footer, 14, finalY + 42);
  }

  doc.save(`Invoice-${String(order.order_number)}.pdf`);
}

export function downloadReportPdf(
  title: string,
  subtitle: string,
  headers: string[],
  rows: Array<Array<string | number>>,
  filename: string
) {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.setTextColor(124, 58, 237);
  doc.text(title, 14, 18);

  doc.setFontSize(9);
  doc.setTextColor(90, 90, 90);
  doc.text(subtitle, 14, 25);

  autoTable(doc, {
    startY: 31,
    head: [headers],
    body: rows.map((r) => r.map((c) => String(c))),
    headStyles: { fillColor: [124, 58, 237] },
  });

  doc.save(`${filename}.pdf`);
}

export function exportToExcel(
  sheetName: string,
  rows: Array<Record<string, unknown>>,
  filename: string
) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, `${filename}.xlsx`);
}
