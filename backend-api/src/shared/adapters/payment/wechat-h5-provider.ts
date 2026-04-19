/**
 * 微信 H5 支付 provider 实现（当前文件已被你清空，仅保留说明注释）。
 *
 * 原始设计职责：
 * 1. 根据业务订单参数创建微信 H5 支付单。
 * 2. 返回可跳转 payUrl 或预支付参数。
 * 3. 保证与 PaymentProvider 接口契约一致。
 *
 * 与现存代码的关联：
 * - payment/index.ts 原本通过该类返回默认支付通道实现。
 */
import { PaymentCreateInput, PaymentCreateResult, PaymentProvider } from "./payment-provider.js";

// 微信 H5 支付实现（当前为联调占位实现）。
// 后续接入真实微信支付时，保留接口不变，仅替换方法内部实现。
export class WechatH5PaymentProvider implements PaymentProvider {
  async createPayment(input: PaymentCreateInput): Promise<PaymentCreateResult> {
    // TODO: Replace with real WeChat H5 payment API call.
    // 当前先返回模拟 payUrl 和 15 分钟有效期，方便前后端联调。
    const expireAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    return {
      channel: "WECHAT_H5",
      payUrl: `https://pay.example.com/h5pay?orderNo=${encodeURIComponent(input.bizOrderNo)}`,
      expireAt
    };
  }
}
