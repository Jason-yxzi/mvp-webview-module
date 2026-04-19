import { createApp } from "vue";
import { createPinia } from "pinia";
import { router } from "./app/router";
import App from "./app/App.vue";
import { useAuthStore } from "./modules/auth/auth-store";

// 前端启动入口：
// 1) 挂载 Pinia 与 Router
// 2) 在应用渲染前完成认证上下文初始化（从 AppBridge/Query 读取）
async function bootstrap() {
  const app = createApp(App);
  const pinia = createPinia();
  app.use(pinia);
  app.use(router);

  const authStore = useAuthStore(pinia);
  // 先初始化凭证，再进入页面，避免接口请求缺少鉴权头。
  await authStore.bootstrap();

  app.mount("#app");
}

void bootstrap();
