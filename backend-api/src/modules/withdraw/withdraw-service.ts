import crypto from "node:crypto";
import { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { query, withTransaction } from "../../shared/db/mysql.js";
import { HttpError } from "../../shared/types/http.js";
import { getPayoutProvider } from "../../shared/adapters/payout/index.js";

// Bank card row model.
type BankCardRow = RowDataPacket & {
  id: number;
  user_id: number;
  bank_name: string;
  card_no_cipher: string;
  card_no_mask: string;
  reserved_mobile: string;
  status: number;
  created_at: Date;
};

// Wallet row model.
type WalletRow = RowDataPacket & {
  user_id: number;
  balance_cent: number;
};

// Withdraw order row model.
type WithdrawOrderRow = RowDataPacket & {
  id: number;
  order_no: string;
  user_id: number;
  bank_card_id: number;
  amount_cent: number;
  status: string;
  created_at: Date;
};

// SMS code row model.
type SmsCodeRow = RowDataPacket & {
  id: number;
  code_hash: string;
  expire_at: Date;
  used_at: Date | null;
};

// Mask bank card number for display.
function maskCardNo(cardNo: string): string {
  const normalized = cardNo.replace(/\s+/g, "");
  if (normalized.length <= 8) return normalized;
  return `${normalized.slice(0, 4)}****${normalized.slice(-4)}`;
}

// Convert amount from yuan to cent.
function yuanToCent(amountYuan: number): number {
  return Math.round(amountYuan * 100);
}

// Convert cent to yuan text.
function centToYuanText(amountCent: number): string {
  return (amountCent / 100).toFixed(2);
}

// Create withdraw order number.
function buildWithdrawOrderNo(): string {
  const ts = Date.now();
  const suffix = Math.floor(Math.random() * 1_000_000)
    .toString()
    .padStart(6, "0");
  return `WD${ts}${suffix}`;
}

// Hash SMS code for secure comparison.
function hashCode(code: string): string {
  return crypto.createHash("sha256").update(code).digest("hex");
}

// Bind bank card for current user.
export async function bindBankCard(userId: number, bankName: string, cardNo: string, reservedMobile: string) {
  const cleanCardNo = cardNo.replace(/\s+/g, "");
  if (!cleanCardNo || cleanCardNo.length < 8) {
    throw new HttpError(400, "INVALID_CARD_NO", "Invalid bank card number");
  }
  if (!bankName.trim()) {
    throw new HttpError(400, "INVALID_BANK_NAME", "Bank name is required");
  }
  if (!reservedMobile.trim()) {
    throw new HttpError(400, "INVALID_MOBILE", "Reserved mobile is required");
  }

  await query(
    `
      INSERT INTO user_bank_card(user_id, bank_name, card_no_cipher, card_no_mask, reserved_mobile, status)
      VALUES(?, ?, ?, ?, ?, 1)
    `,
    [userId, bankName.trim(), cleanCardNo, maskCardNo(cleanCardNo), reservedMobile.trim()]
  );

  return { success: true };
}

// Query bank cards by user.
export async function listBankCards(userId: number) {
  const rows = await query<BankCardRow[]>(
    `
      SELECT id, user_id, bank_name, card_no_cipher, card_no_mask, reserved_mobile, status, created_at
      FROM user_bank_card
      WHERE user_id = ? AND status = 1
      ORDER BY id DESC
    `,
    [userId]
  );

  return rows.map((row) => ({
    id: row.id,
    bankName: row.bank_name,
    cardNoMask: row.card_no_mask,
    reservedMobile: row.reserved_mobile,
    createdAt: new Date(row.created_at).toISOString()
  }));
}

// Verify SMS code, then mark it as used.
async function verifySmsCode(conn: PoolConnection, mobile: string, code: string) {
  const [rows] = await conn.query<SmsCodeRow[]>(
    `
      SELECT id, code_hash, expire_at, used_at
      FROM sms_code
      WHERE mobile = ? AND scene = 'WITHDRAW'
      ORDER BY id DESC
      LIMIT 1
    `,
    [mobile]
  );

  if (!rows.length) {
    throw new HttpError(400, "SMS_CODE_NOT_FOUND", "No SMS code found");
  }

  const sms = rows[0];
  if (sms.used_at) {
    throw new HttpError(400, "SMS_CODE_USED", "SMS code has been used");
  }
  if (new Date(sms.expire_at).getTime() < Date.now()) {
    throw new HttpError(400, "SMS_CODE_EXPIRED", "SMS code expired");
  }
  if (sms.code_hash !== hashCode(code)) {
    throw new HttpError(400, "SMS_CODE_INVALID", "Invalid SMS code");
  }

  await conn.query<ResultSetHeader>("UPDATE sms_code SET used_at = NOW() WHERE id = ?", [sms.id]);
}

// Apply withdraw:
// - validate card ownership
// - verify SMS code
// - deduct wallet balance
// - create withdraw order
// - write wallet ledger
export async function applyWithdraw(
  userId: number,
  bankCardId: number,
  amountYuan: number,
  smsCode: string
) {
  if (!Number.isFinite(amountYuan) || amountYuan <= 0) {
    throw new HttpError(400, "INVALID_AMOUNT", "Withdraw amount must be greater than 0");
  }
  if (!/^\d+(\.\d{1,2})?$/.test(String(amountYuan))) {
    throw new HttpError(400, "INVALID_AMOUNT", "Amount supports at most 2 decimals");
  }

  const amountCent = yuanToCent(amountYuan);
  const orderNo = buildWithdrawOrderNo();

  await withTransaction(async (conn) => {
    const [cardRows] = await conn.query<BankCardRow[]>(
      `
        SELECT id, user_id, bank_name, card_no_cipher, card_no_mask, reserved_mobile, status, created_at
        FROM user_bank_card
        WHERE id = ? AND user_id = ? AND status = 1
        LIMIT 1
      `,
      [bankCardId, userId]
    );
    if (!cardRows.length) {
      throw new HttpError(404, "BANK_CARD_NOT_FOUND", "Bank card not found");
    }
    const card = cardRows[0];

    await verifySmsCode(conn, card.reserved_mobile, smsCode);

    const [walletRows] = await conn.query<WalletRow[]>(
      "SELECT user_id, balance_cent FROM wallet_account WHERE user_id = ? FOR UPDATE",
      [userId]
    );
    if (!walletRows.length) {
      throw new HttpError(400, "WALLET_NOT_FOUND", "Wallet account not found");
    }

    const currentBalance = Number(walletRows[0].balance_cent);
    if (currentBalance < amountCent) {
      throw new HttpError(400, "INSUFFICIENT_BALANCE", "Insufficient balance");
    }
    const nextBalance = currentBalance - amountCent;

    await conn.query<ResultSetHeader>("UPDATE wallet_account SET balance_cent = ? WHERE user_id = ?", [
      nextBalance,
      userId
    ]);

    await conn.query<ResultSetHeader>(
      `
        INSERT INTO withdraw_order(order_no, user_id, bank_card_id, amount_cent, status)
        VALUES(?, ?, ?, ?, 'SUBMITTED')
      `,
      [orderNo, userId, bankCardId, amountCent]
    );

    await conn.query<ResultSetHeader>(
      `
        INSERT INTO wallet_ledger(user_id, biz_type, biz_order_no, direction, amount_cent, balance_after_cent)
        VALUES(?, 'WITHDRAW', ?, 'OUT', ?, ?)
      `,
      [userId, orderNo, amountCent, nextBalance]
    );
  });

  return {
    orderNo,
    amountCent,
    amountYuan: centToYuanText(amountCent),
    status: "SUBMITTED"
  };
}

// List withdraw records for current user.
export async function listWithdrawOrders(userId: number) {
  const rows = await query<WithdrawOrderRow[]>(
    `
      SELECT id, order_no, user_id, bank_card_id, amount_cent, status, created_at
      FROM withdraw_order
      WHERE user_id = ?
      ORDER BY id DESC
      LIMIT 50
    `,
    [userId]
  );

  return rows.map((row) => ({
    orderNo: row.order_no,
    amountCent: row.amount_cent,
    amountYuan: centToYuanText(row.amount_cent),
    status: row.status,
    createdAt: new Date(row.created_at).toISOString()
  }));
}

// Admin review & payout:
// - pass: execute payout provider and mark PAID/FAILED
// - reject: rollback funds and mark REVIEW_REJECT
export async function reviewWithdraw(orderNo: string, pass: boolean, reviewer: string, reason?: string) {
  const payoutProvider = getPayoutProvider();

  return withTransaction(async (conn) => {
    const [rows] = await conn.query<WithdrawOrderRow[]>(
      `
        SELECT id, order_no, user_id, bank_card_id, amount_cent, status, created_at
        FROM withdraw_order
        WHERE order_no = ?
        FOR UPDATE
      `,
      [orderNo]
    );
    if (!rows.length) {
      throw new HttpError(404, "WITHDRAW_NOT_FOUND", "Withdraw order not found");
    }
    const order = rows[0];

    if (order.status !== "SUBMITTED") {
      return { orderNo, status: order.status, idempotent: true };
    }

    if (!pass) {
      // Reject path: return funds to wallet and write refund ledger.
      const [walletRows] = await conn.query<WalletRow[]>(
        "SELECT user_id, balance_cent FROM wallet_account WHERE user_id = ? FOR UPDATE",
        [order.user_id]
      );
      if (!walletRows.length) {
        throw new HttpError(400, "WALLET_NOT_FOUND", "Wallet account not found");
      }
      const nextBalance = Number(walletRows[0].balance_cent) + Number(order.amount_cent);

      await conn.query<ResultSetHeader>("UPDATE wallet_account SET balance_cent = ? WHERE user_id = ?", [
        nextBalance,
        order.user_id
      ]);
      await conn.query<ResultSetHeader>(
        "UPDATE withdraw_order SET status = 'REVIEW_REJECT', reviewed_by = ?, reviewed_at = NOW() WHERE id = ?",
        [reviewer, order.id]
      );
      await conn.query<ResultSetHeader>(
        `
          INSERT INTO wallet_ledger(user_id, biz_type, biz_order_no, direction, amount_cent, balance_after_cent)
          VALUES(?, 'REFUND', ?, 'IN', ?, ?)
        `,
        [order.user_id, order.order_no, order.amount_cent, nextBalance]
      );
      return { orderNo, status: "REVIEW_REJECT", idempotent: false };
    }

    await conn.query<ResultSetHeader>(
      "UPDATE withdraw_order SET status = 'PAYING', reviewed_by = ?, reviewed_at = NOW() WHERE id = ?",
      [reviewer, order.id]
    );

    const [cardRows] = await conn.query<BankCardRow[]>(
      `
        SELECT id, user_id, bank_name, card_no_cipher, card_no_mask, reserved_mobile, status, created_at
        FROM user_bank_card
        WHERE id = ?
        LIMIT 1
      `,
      [order.bank_card_id]
    );
    if (!cardRows.length) {
      throw new HttpError(400, "BANK_CARD_NOT_FOUND", "Bank card not found");
    }

    const payoutResult = await payoutProvider.execute({
      withdrawOrderNo: order.order_no,
      amountCent: order.amount_cent,
      bankCardNoMasked: cardRows[0].card_no_mask
    });

    if (payoutResult.success) {
      await conn.query<ResultSetHeader>(
        "UPDATE withdraw_order SET status = 'PAID', paid_at = NOW() WHERE id = ?",
        [order.id]
      );
      await conn.query<ResultSetHeader>(
        `
          INSERT INTO payout_transaction(withdraw_order_no, provider, provider_txn_no, status)
          VALUES(?, 'MOCK', ?, 'PAID')
        `,
        [order.order_no, payoutResult.providerTxnNo]
      );
      return { orderNo, status: "PAID", idempotent: false };
    }

    await conn.query<ResultSetHeader>("UPDATE withdraw_order SET status = 'FAILED' WHERE id = ?", [order.id]);
    await conn.query<ResultSetHeader>(
      `
        INSERT INTO payout_transaction(withdraw_order_no, provider, provider_txn_no, status, response_payload)
        VALUES(?, 'MOCK', ?, 'FAILED', ?)
      `,
      [order.order_no, payoutResult.providerTxnNo, JSON.stringify(payoutResult.raw || null)]
    );
    return { orderNo, status: "FAILED", idempotent: false };
  });
}
