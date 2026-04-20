import { RowDataPacket } from "mysql2";
import { query } from "../../shared/db/mysql.js";

// User base row from user_account.
type UserBaseRow = RowDataPacket & {
  id: number;
  app_user_id: string;
  mobile: string | null;
  status: number;
};

// Wallet row from wallet_account.
type WalletRow = RowDataPacket & {
  balance_cent: number;
};

// Aggregated order status count row.
type OrderCountRow = RowDataPacket & {
  pending_pay_count: number;
  pending_ship_count: number;
  pending_receive_count: number;
  completed_count: number;
  refund_aftersale_count: number;
};

// DTO returned to route layer for /me/summary.
export type MeSummary = {
  userProfile: {
    appUserId: string;
    nickname: string;
    avatarUrl: string | null;
    mobile: string | null;
    status: number;
  };
  wallet: {
    balanceCent: number;
    balanceYuan: string;
  };
  orderStatusCount: {
    pendingPay: number;
    pendingShip: number;
    pendingReceive: number;
    completed: number;
    refundAftersale: number;
  };
};

// Convert amount in cent to two-decimal CNY text.
function centToYuanText(cent: number): string {
  return (cent / 100).toFixed(2);
}

// Build "my page summary" for current user:
// 1) Query user base
// 2) Query wallet balance (default 0 if absent)
// 3) Query order status aggregation
export async function getMeSummaryByAppUserId(appUserId: string): Promise<MeSummary> {
  const users = await query<UserBaseRow[]>(
    "SELECT id, app_user_id, mobile, status FROM user_account WHERE app_user_id = ? LIMIT 1",
    [appUserId]
  );

  // This should not happen because auth context module creates the user lazily.
  // Keep a defensive fallback to avoid crashing the page.
  if (users.length === 0) {
    return {
      userProfile: {
        appUserId,
        nickname: appUserId,
        avatarUrl: null,
        mobile: null,
        status: 1
      },
      wallet: {
        balanceCent: 0,
        balanceYuan: "0.00"
      },
      orderStatusCount: {
        pendingPay: 0,
        pendingShip: 0,
        pendingReceive: 0,
        completed: 0,
        refundAftersale: 0
      }
    };
  }

  const user = users[0];

  const wallets = await query<WalletRow[]>(
    "SELECT balance_cent FROM wallet_account WHERE user_id = ? LIMIT 1",
    [user.id]
  );
  const balanceCent = wallets.length > 0 ? wallets[0].balance_cent : 0;

  const orderCounts = await query<OrderCountRow[]>(
    `
      SELECT
        SUM(CASE WHEN status = 'PENDING_PAY' THEN 1 ELSE 0 END) AS pending_pay_count,
        SUM(CASE WHEN status = 'PENDING_SHIP' THEN 1 ELSE 0 END) AS pending_ship_count,
        SUM(CASE WHEN status = 'PENDING_RECEIVE' THEN 1 ELSE 0 END) AS pending_receive_count,
        SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_count,
        SUM(CASE WHEN status = 'REFUND_AFTERSALE' THEN 1 ELSE 0 END) AS refund_aftersale_count
      FROM mall_order
      WHERE user_id = ?
    `,
    [user.id]
  );

  const countRow = orderCounts[0] || {
    pending_pay_count: 0,
    pending_ship_count: 0,
    pending_receive_count: 0,
    completed_count: 0,
    refund_aftersale_count: 0
  };

  return {
    userProfile: {
      appUserId: user.app_user_id,
      // MVP uses appUserId as display name; can be replaced by profile service later.
      nickname: user.app_user_id,
      avatarUrl: null,
      mobile: user.mobile,
      status: user.status
    },
    wallet: {
      balanceCent,
      balanceYuan: centToYuanText(balanceCent)
    },
    orderStatusCount: {
      pendingPay: Number(countRow.pending_pay_count || 0),
      pendingShip: Number(countRow.pending_ship_count || 0),
      pendingReceive: Number(countRow.pending_receive_count || 0),
      completed: Number(countRow.completed_count || 0),
      refundAftersale: Number(countRow.refund_aftersale_count || 0)
    }
  };
}

