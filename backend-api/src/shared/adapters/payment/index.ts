/**
 * 支付 provider 选择入口（当前文件已被你清空，仅保留说明注释）。
 *
 * 原始设计职责：
 * 1. 统一对外暴露 getPaymentProvider()。
 * 2. 按环境或配置选择具体实现（一期默认微信 H5）。
 */
import { PaymentProvider } from "./payment-provider.js";
import { WechatH5PaymentProvider } from "./wechat-h5-provider.js";

// Provider 单例缓存，避免重复创建实例。
let cached: PaymentProvider | null = null;

// 获取支付 provider：
// 一期默认微信 H5，未来可按配置切换 JSAPI 或其他实现。
export function getPaymentProvider(): PaymentProvider {
  if (!cached) {
    cached = new WechatH5PaymentProvider();
  }
  return cached;
}
