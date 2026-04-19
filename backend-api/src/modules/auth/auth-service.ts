import { RowDataPacket } from "mysql2";
import { query } from "../../shared/db/mysql.js";

// user_account 表查询结果类型。
type UserRow = RowDataPacket & {
  id: number;
  app_user_id: string;
  mobile: string | null;
  status: number;
};

// 返回给上层路由的认证上下文模型。
export type AuthContext = {
  userId: string;
  internalUserId: number;
  mobile: string | null;
  status: number;
};

// 根据 App 注入的 userId 获取内部用户上下文。
// 若当前用户在 user_account 不存在，则自动创建一条记录。
export async function getOrCreateAuthContext(appUserId: string): Promise<AuthContext> {
  const users = await query<UserRow[]>(
    "SELECT id, app_user_id, mobile, status FROM user_account WHERE app_user_id = ? LIMIT 1",
    [appUserId]
  );

  // 命中已有用户，直接返回。
  if (users.length > 0) {
    return {
      userId: users[0].app_user_id,
      internalUserId: users[0].id,
      mobile: users[0].mobile,
      status: users[0].status
    };
  }

  // 首次访问用户，创建账户映射记录。
  await query("INSERT INTO user_account(app_user_id, status) VALUES(?, 1)", [appUserId]);

  // 返回刚创建的记录，用于上层业务继续执行。
  const created = await query<UserRow[]>(
    "SELECT id, app_user_id, mobile, status FROM user_account WHERE app_user_id = ? LIMIT 1",
    [appUserId]
  );

  return {
    userId: created[0].app_user_id,
    internalUserId: created[0].id,
    mobile: created[0].mobile,
    status: created[0].status
  };
}
