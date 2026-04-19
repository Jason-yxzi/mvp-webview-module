import { defineStore } from "pinia";
import { getAuthFromBridge } from "../../bridge/app-bridge";

// 鉴权状态：由 App 注入，H5 仅接收与使用，不维护独立登录态。
type AuthState = {
  token: string;
  userId: string;
  deviceId?: string;
  ready: boolean;
};

export const useAuthStore = defineStore("auth", {
  state: (): AuthState => ({
    token: "",
    userId: "",
    deviceId: undefined,
    ready: false
  }),
  actions: {
    // 启动时初始化认证上下文，并标记 ready，供页面或请求层判断。
    async bootstrap() {
      const auth = await getAuthFromBridge();
      this.token = auth.token || "";
      this.userId = auth.userId || "";
      this.deviceId = auth.deviceId;
      this.ready = true;
    }
  }
});
