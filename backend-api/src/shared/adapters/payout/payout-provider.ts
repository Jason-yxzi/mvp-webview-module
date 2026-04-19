/**
 * 银行卡打款适配层接口（当前文件已被你清空，仅保留说明注释）。
 *
 * 原始设计职责：
 * 1. 抽象不同打款供应商的统一接口。
 * 2. 标准化 execute 入参与结果结构。
 * 3. 便于未来替换供应商时最小化改动业务层。
 *
 * 与现存代码的关联：
 * - mock-payout-provider.ts 依赖该接口做默认实现。
 */
// 打款请求统一入参，屏蔽不同供应商字段差异。
export type PayoutInput = {
  withdrawOrderNo: string;
  amountCent: number;
  bankCardNoMasked: string;
  accountName?: string;
};

// 打款执行结果统一模型。
export type PayoutResult = {
  success: boolean;
  providerTxnNo: string;
  raw?: unknown;
};

// 打款 provider 抽象接口，后续可替换真实供应商实现。
export interface PayoutProvider {
  execute(input: PayoutInput): Promise<PayoutResult>;
}
