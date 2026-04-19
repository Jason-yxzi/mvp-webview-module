import { http } from "./http";

// /auth/context 返回的数据模型，用于前端识别当前用户上下文。
export type AuthContextResponse = {
  appUserId: string;
  internalUserId: number;
  mobile: string | null;
  status: number;
  token: string;
};

// 拉取后端认证上下文，用于验证“App 注入 -> Header 鉴权 -> 后端识别”链路。
export async function fetchAuthContext(): Promise<AuthContextResponse> {
  const { data } = await http.get<{ data: AuthContextResponse }>("/auth/context");
  return data.data;
}
