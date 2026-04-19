
/**
 * MySQL 访问封装（当前文件已被你清空，仅保留说明注释）。
 *
 * 原始设计职责：
 * 1. 创建连接池并复用。
 * 2. 提供 query() 简化查询调用。
 * 3. 提供 withTransaction() 包装事务提交/回滚。
 *
 * 与现存代码的关联：
 * - src/modules/auth/auth-service.ts 依赖 query() 查询/创建 user_account。
 */
import mysql, { Pool, PoolConnection, RowDataPacket } from "mysql2/promise";
import { env } from "../config/env.js";

// 连接池单例，避免每次请求都新建数据库连接。
let pool: Pool | null = null;

// 获取（或初始化）MySQL 连接池。
export function getPool(): Pool {
  if (pool) {
    return pool;
  }
  pool = mysql.createPool({
    host: env.MYSQL_HOST,
    port: env.MYSQL_PORT,
    user: env.MYSQL_USER,
    password: env.MYSQL_PASSWORD,
    database: env.MYSQL_DATABASE,
    connectionLimit: 10
  });
  return pool;
}

// 通用查询方法：用于简单 CRUD 查询。
export async function query<T extends RowDataPacket[]>(
  sql: string,
  params: unknown[] = []
): Promise<T> {
  const [rows] = await getPool().query<T>(sql, params);
  return rows;
}

// 事务包装器：自动处理 begin/commit/rollback。
export async function withTransaction<T>(
  fn: (conn: PoolConnection) => Promise<T>
): Promise<T> {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
