import { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { query, withTransaction } from "../../shared/db/mysql.js";
import { HttpError } from "../../shared/types/http.js";
import { getPaymentProvider } from "../../shared/adapters/payment/index.js";

// Recharge order table row model.
type RechargeOrderRow = RowDataPacket & {
  id: number;
  order_no: string;
  user_id: number;
  amount_cent: number;
  status: string;
  expire_at: Date;
  paid_at: Date | null;
};

// Wallet account table row model.
type WalletRow = RowDataPacket & {
  id: number;
  user_id: number;
  balance_cent: number;
};

// Create recharge order request.
export type CreateRechargeInput = {
  internalUserId: number;
  amountYuan: number;
};

// Create recharge order response.
export type CreateRechargeOutput = {
  orderNo: string;
  amountCent: number;
  amountYuan: string;
  status: string;
  expireAt: string;
};

// Request for generating H5 payment URL.
export type CreateWechatPayInput = {
  internalUserId: number;
  orderNo: string;
  clientIp?: string;
};

// Response for H5 payment.
export type CreateWechatPayOutput = {
  orderNo: string;
  payUrl: string;
  channel: "WECHAT_H5";
  expireAt: string;
};

// Callback payload for payment result update.
export type PaymentCallbackInput = {
  orderNo: string;
  success: boolean;
  channelTradeNo?: string;
};

// Convert "yuan number" to integer cent.
function yuanToCent(amountYuan: number): number {
  return Math.round(amountYuan * 100);
}

// Format cent to fixed CNY text.
function centToYuanText(amountCent: number): string {
  return (amountCent / 100).toFixed(2);
}

// Simple order number generator for MVP.
function buildRechargeOrderNo(): string {
  const now = new Date();
  const pad = (v: number) => String(v).padStart(2, "0");
  const ymdhms = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(
    now.getHours()
  )}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const suffix = Math.floor(Math.random() * 1_000_000)
    .toString()
    .padStart(6, "0");
  return `RC${ymdhms}${suffix}`;
}

// Validate recharge amount according to product rules.
function validateAmountYuan(amountYuan: number): void {
  if (!Number.isFinite(amountYuan)) {
    throw new HttpError(400, "INVALID_AMOUNT", "Amount must be a number");
  }
  if (amountYuan <= 0 || amountYuan > 20000) {
    throw new HttpError(400, "INVALID_AMOUNT", "Amount must be in range (0, 20000]");
  }
  // Ensure amount precision is <= 2 decimals.
  const fixed = Number(amountYuan.toFixed(2));
  if (Math.abs(fixed - amountYuan) > 1e-9) {
    throw new HttpError(400, "INVALID_AMOUNT", "Amount supports at most 2 decimals");
  }
}

// Create recharge order with 15-minute expiration.
export async function createRechargeOrder(input: CreateRechargeInput): Promise<CreateRechargeOutput> {
  validateAmountYuan(input.amountYuan);

  const amountCent = yuanToCent(input.amountYuan);
  const orderNo = buildRechargeOrderNo();
  const expireAt = new Date(Date.now() + 15 * 60 * 1000);

  await query(
    `
      INSERT INTO recharge_order(order_no, user_id, amount_cent, status, expire_at)
      VALUES(?, ?, ?, 'INIT', ?)
    `,
    [orderNo, input.internalUserId, amountCent, expireAt]
  );

  return {
    orderNo,
    amountCent,
    amountYuan: centToYuanText(amountCent),
    status: "INIT",
    expireAt: expireAt.toISOString()
  };
}

// Query recharge order and verify owner.
async function getRechargeOrderByNo(orderNo: string): Promise<RechargeOrderRow | null> {
  const rows = await query<RechargeOrderRow[]>(
    `
      SELECT id, order_no, user_id, amount_cent, status, expire_at, paid_at
      FROM recharge_order
      WHERE order_no = ?
      LIMIT 1
    `,
    [orderNo]
  );
  return rows.length ? rows[0] : null;
}

// Create WeChat H5 payment data for a recharge order.
export async function createWechatPay(input: CreateWechatPayInput): Promise<CreateWechatPayOutput> {
  const order = await getRechargeOrderByNo(input.orderNo);
  if (!order) {
    throw new HttpError(404, "ORDER_NOT_FOUND", "Recharge order not found");
  }
  if (order.user_id !== input.internalUserId) {
    throw new HttpError(403, "ORDER_FORBIDDEN", "Order does not belong to current user");
  }
  if (order.status === "PAID") {
    throw new HttpError(400, "ORDER_ALREADY_PAID", "Order already paid");
  }
  if (new Date(order.expire_at).getTime() <= Date.now()) {
    await query("UPDATE recharge_order SET status = 'EXPIRED' WHERE id = ?", [order.id]);
    throw new HttpError(400, "ORDER_EXPIRED", "Order expired");
  }

  const paymentProvider = getPaymentProvider();
  const payResult = await paymentProvider.createPayment({
    bizOrderNo: order.order_no,
    amountCent: order.amount_cent,
    description: "Wallet recharge",
    clientIp: input.clientIp,
    notifyUrl: "/api/v1/payment/wechat/callback"
  });

  // Move order status to PAYING and persist external payment transaction.
  await query("UPDATE recharge_order SET status = 'PAYING' WHERE id = ? AND status IN ('INIT','PAYING')", [
    order.id
  ]);
  await query(
    `
      INSERT INTO payment_transaction(biz_order_no, channel, status)
      VALUES(?, 'WECHAT_H5', 'PAYING')
    `,
    [order.order_no]
  );

  if (!payResult.payUrl) {
    throw new HttpError(500, "PAYMENT_URL_MISSING", "Payment provider returned no pay URL");
  }

  return {
    orderNo: order.order_no,
    payUrl: payResult.payUrl,
    channel: "WECHAT_H5",
    expireAt: payResult.expireAt
  };
}

// Query recharge order details for polling status.
export async function getRechargeOrderDetail(internalUserId: number, orderNo: string) {
  const order = await getRechargeOrderByNo(orderNo);
  if (!order) {
    throw new HttpError(404, "ORDER_NOT_FOUND", "Recharge order not found");
  }
  if (order.user_id !== internalUserId) {
    throw new HttpError(403, "ORDER_FORBIDDEN", "Order does not belong to current user");
  }

  return {
    orderNo: order.order_no,
    amountCent: order.amount_cent,
    amountYuan: centToYuanText(order.amount_cent),
    status: order.status,
    expireAt: new Date(order.expire_at).toISOString(),
    paidAt: order.paid_at ? new Date(order.paid_at).toISOString() : null
  };
}

// Upsert wallet account and return latest balance.
async function upsertWalletBalance(conn: PoolConnection, userId: number, deltaCent: number): Promise<number> {
  const walletRows = await conn.query<WalletRow[]>(
    "SELECT id, user_id, balance_cent FROM wallet_account WHERE user_id = ? LIMIT 1",
    [userId]
  );
  const rows = walletRows[0];

  if (!rows.length) {
    await conn.query<ResultSetHeader>(
      "INSERT INTO wallet_account(user_id, balance_cent, version) VALUES(?, ?, 0)",
      [userId, deltaCent]
    );
    return deltaCent;
  }

  const nextBalance = Number(rows[0].balance_cent) + deltaCent;
  await conn.query<ResultSetHeader>("UPDATE wallet_account SET balance_cent = ? WHERE user_id = ?", [
    nextBalance,
    userId
  ]);
  return nextBalance;
}

// Handle payment callback:
// - idempotent update order/payment status
// - real-time credit wallet on success
// - append wallet ledger for fund traceability
export async function handleWechatPaymentCallback(input: PaymentCallbackInput) {
  const order = await getRechargeOrderByNo(input.orderNo);
  if (!order) {
    throw new HttpError(404, "ORDER_NOT_FOUND", "Recharge order not found");
  }

  // If already paid, return quickly (idempotency).
  if (order.status === "PAID") {
    return { orderNo: order.order_no, status: "PAID", idempotent: true };
  }

  if (!input.success) {
    await query("UPDATE recharge_order SET status = 'CLOSED' WHERE id = ? AND status <> 'PAID'", [order.id]);
    await query(
      "UPDATE payment_transaction SET status = 'FAILED' WHERE biz_order_no = ? AND status <> 'PAID'",
      [order.order_no]
    );
    return { orderNo: order.order_no, status: "CLOSED", idempotent: false };
  }

  await withTransaction(async (conn) => {
    // Lock order row to prevent concurrent callback race conditions.
    const [lockedOrderRows] = await conn.query<RechargeOrderRow[]>(
      `
        SELECT id, order_no, user_id, amount_cent, status, expire_at, paid_at
        FROM recharge_order
        WHERE id = ?
        FOR UPDATE
      `,
      [order.id]
    );
    if (!lockedOrderRows.length) {
      throw new HttpError(404, "ORDER_NOT_FOUND", "Recharge order not found");
    }
    const locked = lockedOrderRows[0];
    if (locked.status === "PAID") {
      return;
    }

    // Mark order as paid.
    await conn.query<ResultSetHeader>(
      "UPDATE recharge_order SET status = 'PAID', paid_at = NOW() WHERE id = ?",
      [locked.id]
    );

    // Update payment transaction status with external trade number.
    await conn.query<ResultSetHeader>(
      `
        UPDATE payment_transaction
        SET status = 'PAID', channel_trade_no = ?, paid_at = NOW()
        WHERE biz_order_no = ?
      `,
      [input.channelTradeNo || null, locked.order_no]
    );

    // Credit wallet balance in real-time.
    const nextBalance = await upsertWalletBalance(conn, locked.user_id, locked.amount_cent);

    // Persist immutable ledger record.
    await conn.query<ResultSetHeader>(
      `
        INSERT INTO wallet_ledger(user_id, biz_type, biz_order_no, direction, amount_cent, balance_after_cent)
        VALUES(?, 'RECHARGE', ?, 'IN', ?, ?)
      `,
      [locked.user_id, locked.order_no, locked.amount_cent, nextBalance]
    );
  });

  return { orderNo: order.order_no, status: "PAID", idempotent: false };
}

