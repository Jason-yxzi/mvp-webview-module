import { AliyunSmsProvider } from "./aliyun-sms-provider.js";
import { SmsProvider } from "./sms-provider.js";

// Singleton SMS provider instance.
let cached: SmsProvider | null = null;

// Get SMS provider.
export function getSmsProvider(): SmsProvider {
  if (!cached) {
    cached = new AliyunSmsProvider();
  }
  return cached;
}

