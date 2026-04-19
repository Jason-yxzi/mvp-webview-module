
/**
 * 打款 mock 实现（当前文件已被你清空，仅保留说明注释）。
 *
 * 原始设计职责：
 * 1. 在未接入真实打款供应商前，提供可运行占位实现。
 * 2. 返回模拟成功结果，供提现流程联调。
 */
import crypto from "node:crypto";
import { PayoutInput, PayoutProvider, PayoutResult } from "./payout-provider.js";

// 打款 mock 实现：
// 在未接入真实打款供应商前，返回可追踪的模拟交易号。
export class MockPayoutProvider implements PayoutProvider {
  async execute(_input: PayoutInput): Promise<PayoutResult> {
    return {
      success: true,
      providerTxnNo: `MOCK_${crypto.randomUUID()}`
    };
  }
}
