import crypto from "node:crypto";
import { SmsProvider, SmsSendInput, SmsSendResult } from "./sms-provider.js";

// Aliyun SMS provider (MVP placeholder).
// Replace this implementation with real Aliyun SDK call in production.
export class AliyunSmsProvider implements SmsProvider {
  async send(_input: SmsSendInput): Promise<SmsSendResult> {
    return {
      success: true,
      requestId: `ALIYUN_${crypto.randomUUID()}`
    };
  }
}

