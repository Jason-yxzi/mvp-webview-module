import axios from "axios";
import { notifyAuthExpired } from "../bridge/app-bridge";
import { useAuthStore } from "../modules/auth/auth-store";

// 全局 HTTP 客户端：
// - 统一 baseURL
// - 统一超时
// - 统一鉴权头注入与 401 处理
export const http = axios.create({
  baseURL: "/api/v1",
  timeout: 10000
});

// 请求拦截：自动注入 token 与 userId 到 Header。
http.interceptors.request.use((config) => {
  const authStore = useAuthStore();
  config.headers = config.headers || {};

  if (authStore.token) {
    config.headers.Authorization = `Bearer ${authStore.token}`;
    config.headers["x-app-user-id"] = authStore.userId;
  }
  return config;
});

// 响应拦截：出现 401 时通知 App 托管登录恢复流程。
http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      notifyAuthExpired();
    }
    return Promise.reject(error);
  }
);
