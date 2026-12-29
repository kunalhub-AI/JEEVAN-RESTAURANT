import { NextResponse } from "next/server";
import { getDb } from "@/server/db";
import { getAuthenticatedSession } from "@/server/security";

export async function GET(
  _req: Request,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await context.params;
  const cleanCode = decodeURIComponent(orderNumber).trim().toUpperCase();

  const db = getDb();
  const order = db
    .prepare("SELECT * FROM orders WHERE UPPER(order_number) = ?")
    .get(cleanCode) as Record<string, unknown> | undefined;

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const ownerSession = await getAuthenticatedSession("OWNER");
  const custSession = await getAuthenticatedSession("CUSTOMER");
  const isOwnerOrOrderCustomer =
    Boolean(ownerSession) ||
    Boolean(custSession && order.user_id && custSession.userId === order.user_id);

  const items = db
    .prepare(
      "SELECT en, mr, price, price_display, quantity, line_total, variant FROM order_items WHERE order_id = ?"
    )
    .all(String(order.id));

  // Protect customer PII against IDOR when tracked publicly by order number
  return NextResponse.json({
    order: {
      orderNumber: order.order_number,
      source: order.source,
      orderType: order.order_type,
      tableNumber: order.table_number,
      status: order.status,
      kitchenStatus: order.kitchen_status,
      paymentStatus: order.payment_status,
      paymentMethod: order.payment_method,
      subtotal: order.subtotal,
      discountAmount: order.discount_amount,
      totalAmount: order.total_amount,
      hasMrpItems: Boolean(order.has_mrp_items),
      createdAt: order.created_at,
      updatedAt: order.updated_at,
      customerName: isOwnerOrOrderCustomer
        ? order.customer_name
        : `${String(order.customer_name).slice(0, 2)}***`,
      customerPhone: isOwnerOrOrderCustomer ? order.customer_phone : undefined,
      deliveryAddress: isOwnerOrOrderCustomer ? order.delivery_address : undefined,
      notes: isOwnerOrOrderCustomer ? order.notes : undefined,
      items,
    },
  });
}
