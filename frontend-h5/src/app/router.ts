import { createRouter, createWebHistory } from "vue-router";
import AuthBootstrapPage from "../pages/AuthBootstrapPage.vue";

// 一期认证模块仅保留联调页路由。
export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      name: "auth-bootstrap",
      component: AuthBootstrapPage
    }
  ]
});
