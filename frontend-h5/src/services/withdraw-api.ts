import { http } from "./http";

// Bank card model for list display.
export type BankCardItem = {
  id: number;
  bankName: string;
  cardNoMask: string;
  reservedMobile: string;
  createdAt: string;
};

// Withdraw record model.
export type WithdrawRecord = {
  orderNo: string;
  amountCent: number;
  amountYuan: string;
  status: string;
  createdAt: string;
};

// Bind a bank card.
export async function bindBankCard(input: {
  bankName: string;
  cardNo: string;
  reservedMobile: string;
}) {
  const { data } = await http.post<{ data: { success: boolean } }>("/withdraw/bankcard/bind", input);
  return data.data;
}

// Query available bank cards.
export async function listBankCards() {
  const { data } = await http.get<{ data: BankCardItem[] }>("/withdraw/bankcard/list");
  return data.data;
}

// Send withdraw SMS verification code.
export async function sendWithdrawSms(mobile: string) {
  const { data } = await http.post<{
    data: { success: boolean; requestId: string; expireAt: string; debugCode?: string };
  }>("/sms/send", {
    mobile,
    scene: "WITHDRAW"
  });
  return data.data;
}

// Submit withdraw application.
export async function applyWithdraw(input: {
  bankCardId: number;
  amountYuan: number;
  smsCode: string;
}) {
  const { data } = await http.post<{
    data: { orderNo: string; amountCent: number; amountYuan: string; status: string };
  }>("/withdraw/apply", input);
  return data.data;
}

// Query withdraw records.
export async function listWithdrawRecords() {
  const { data } = await http.get<{ data: WithdrawRecord[] }>("/withdraw/list");
  return data.data;
}

