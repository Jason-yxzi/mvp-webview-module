import { http } from "./http";

// API model for creating recharge order.
export type CreateRechargeOrderResponse = {
  orderNo: string;
  amountCent: number;
  amountYuan: string;
  status: string;
  expireAt: string;
};

// API model for generating WeChat H5 pay URL.
export type CreateWechatPayResponse = {
  orderNo: string;
  payUrl: string;
  channel: "WECHAT_H5";
  expireAt: string;
};

// API model for recharge order query.
export type RechargeOrderDetailResponse = {
  orderNo: string;
  amountCent: number;
  amountYuan: string;
  status: "INIT" | "PAYING" | "PAID" | "CLOSED" | "EXPIRED";
  expireAt: string;
  paidAt: string | null;
};

// Create recharge order.
export async function createRechargeOrder(amountYuan: number): Promise<CreateRechargeOrderResponse> {
  const { data } = await http.post<{ data: CreateRechargeOrderResponse }>("/recharge/create", {
    amountYuan
  });
  return data.data;
}

// Request H5 payment URL from backend.
export async function createRechargeWechatPay(orderNo: string): Promise<CreateWechatPayResponse> {
  const { data } = await http.post<{ data: CreateWechatPayResponse }>("/recharge/pay/wechat", { orderNo });
  return data.data;
}

// Poll order status.
export async function getRechargeOrderDetail(orderNo: string): Promise<RechargeOrderDetailResponse> {
  const { data } = await http.get<{ data: RechargeOrderDetailResponse }>(`/recharge/${orderNo}`);
  return data.data;
}

