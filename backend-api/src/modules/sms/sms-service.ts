import crypto from "node:crypto";
import { query } from "../../shared/db/mysql.js";
import { env } from "../../shared/config/env.js";
import { getSmsProvider } from "../../shared/adapters/sms/index.js";

// Supported SMS business scenes.
export type SmsScene = "WITHDRAW";

// Send SMS code and persist code hash for verification.
export async function sendSmsCode(mobile: string, scene: SmsScene, ip?: string) {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const codeHash = crypto.createHash("sha256").update(code).digest("hex");
  const expireAt = new Date(Date.now() + env.SMS_CODE_EXPIRE_SECONDS * 1000);

  const provider = getSmsProvider();
  const sendResult = await provider.send({
    mobile,
    templateCode: "SMS_WITHDRAW_CODE",
    params: { code }
  });

  await query(
    `
      INSERT INTO sms_code(mobile, scene, code_hash, expire_at, send_ip)
      VALUES(?, ?, ?, ?, ?)
    `,
    [mobile, scene, codeHash, expireAt, ip || null]
  );

  return {
    success: sendResult.success,
    requestId: sendResult.requestId,
    expireAt: expireAt.toISOString(),
    // Keep debug code for non-production environments.
    debugCode: env.NODE_ENV === "production" ? undefined : code
  };
}

