/**
 * 支付适配层接口定义（当前文件已被你清空，仅保留说明注释）。
 *
 * 原始设计职责：
 * 1. 定义 PaymentProvider 抽象接口。
 * 2. 统一 createPayment 入参/出参模型。
 * 3. 支持一期 WECHAT_H5，后续扩展 WECHAT_JSAPI。
 *
 * 与现存代码的关联：
 * - wechat-h5-provider.ts 依赖该接口做实现。
 * - payment/index.ts 依赖该接口返回具体 provider 实例。
 */
// 支付渠道枚举：一期启用 WECHAT_H5，后续可扩展 WECHAT_JSAPI。
export type PaymentChannel = "WECHAT_H5" | "WECHAT_JSAPI";

// 创建支付单时的统一输入参数。
export type PaymentCreateInput = {
  bizOrderNo: string;
  amountCent: number;
  description: string;
  clientIp?: string;
  notifyUrl: string;
};

// 创建支付单后的统一返回结构。
export type PaymentCreateResult = {
  channel: PaymentChannel;
  payUrl?: string;
  prepayId?: string;
  expireAt: string;
};

// 支付提供商抽象接口：不同支付方式实现该接口即可被业务层复用。
export interface PaymentProvider {
  createPayment(input: PaymentCreateInput): Promise<PaymentCreateResult>;
}
