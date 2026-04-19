export type AuthPayload = {
  token: string;
  userId: string;
  deviceId?: string;
};

// 当 AppBridge 不可用时，从 URL Query 兜底读取凭证（仅兜底，不建议主用）。
function queryParamsFallback(): Partial<AuthPayload> {
  const params = new URLSearchParams(window.location.search);
  return {
    token: params.get("token") || undefined,
    userId: params.get("userId") || undefined,
    deviceId: params.get("deviceId") || undefined
  };
}

// 主流程：通过 AppBridge 拉取宿主 App 注入的认证上下文。
// 如果调用失败，则自动回退到 URL Query 方案。
export async function getAuthFromBridge(): Promise<Partial<AuthPayload>> {
  if (!window.AppBridge?.call) {
    return queryParamsFallback();
  }

  try {
    const result = (await window.AppBridge.call("app.getAuthContext")) as Partial<AuthPayload>;
    return {
      token: result.token,
      userId: result.userId,
      deviceId: result.deviceId
    };
  } catch {
    return queryParamsFallback();
  }
}

// 统一处理 401 场景：通知宿主 App 拉起原生登录，不在 H5 内自行渲染登录页。
export function notifyAuthExpired(): void {
  if (window.AppBridge?.call) {
    void window.AppBridge.call("app.onAuthExpired", { reason: "401" });
    return;
  }

  // Browser dev fallback: keep observable behavior.
  console.warn("Auth expired, AppBridge unavailable.");
}
