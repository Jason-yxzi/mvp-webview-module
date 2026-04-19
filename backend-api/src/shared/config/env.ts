/**
 * 环境变量配置模块（当前文件已被你清空，仅保留说明注释）。
 *
 * 原始设计职责：
 * 1. 读取 .env 与系统环境变量。
 * 2. 校验并导出 PORT、MYSQL_*、AUTH_FALLBACK_TOKEN 等配置。
 *
 * 与现存代码的关联：
 * - src/main.ts 依赖 env.PORT 启动服务端口。
 */
import dotenv from "dotenv";
import { z } from "zod";

// 加载 .env 文件，允许本地开发通过环境变量配置服务。
dotenv.config();

// 统一定义并校验运行配置，避免出现 undefined 或类型错误。
const envSchema = z.object({
  NODE_ENV: z.string().default("development"),
  PORT: z.coerce.number().default(3000),
  MYSQL_HOST: z.string().default("127.0.0.1"),
  MYSQL_PORT: z.coerce.number().default(3306),
  MYSQL_USER: z.string().default("root"),
  MYSQL_PASSWORD: z.string().default("root"),
  MYSQL_DATABASE: z.string().default("mvp_webview"),
  AUTH_FALLBACK_TOKEN: z.string().default("dev-token"),
  SMS_CODE_EXPIRE_SECONDS: z.coerce.number().default(300),
  APP_CLIENT_ID: z.string().default("app-webview-client")
});

// 全局导出强类型环境配置，供 main.ts / middleware / service 复用。
export const env = envSchema.parse(process.env);
