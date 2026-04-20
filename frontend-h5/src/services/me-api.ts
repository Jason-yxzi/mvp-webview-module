import { http } from "./http";

// API response model for "My Page summary".
export type MeSummaryResponse = {
  userProfile: {
    appUserId: string;
    nickname: string;
    avatarUrl: string | null;
    mobile: string | null;
    status: number;
  };
  wallet: {
    balanceCent: number;
    balanceYuan: string;
  };
  orderStatusCount: {
    pendingPay: number;
    pendingShip: number;
    pendingReceive: number;
    completed: number;
    refundAftersale: number;
  };
};

// Fetch "my page summary" from backend.
export async function fetchMeSummary(): Promise<MeSummaryResponse> {
  const { data } = await http.get<{ data: MeSummaryResponse }>("/me/summary");
  return data.data;
}

