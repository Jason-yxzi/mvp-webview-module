import { createRouter, createWebHistory } from "vue-router";
import AuthBootstrapPage from "../pages/AuthBootstrapPage.vue";
import TabLayoutPage from "../pages/TabLayoutPage.vue";
import MePage from "../pages/MePage.vue";
import PlaceholderTabPage from "../pages/PlaceholderTabPage.vue";
import RechargePage from "../pages/RechargePage.vue";
import WithdrawPage from "../pages/WithdrawPage.vue";

// Router config:
// - /auth-debug: authentication debug page.
// - /tab/*: MVP app shell with bottom tab bar.
export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      redirect: "/tab/me"
    },
    {
      path: "/auth-debug",
      name: "auth-bootstrap",
      component: AuthBootstrapPage
    },
    {
      path: "/tab",
      component: TabLayoutPage,
      children: [
        {
          path: "home",
          name: "tab-home",
          component: PlaceholderTabPage,
          props: { title: "Home (Placeholder)" }
        },
        {
          path: "ticket",
          name: "tab-ticket",
          component: PlaceholderTabPage,
          props: { title: "Ticket (Placeholder)" }
        },
        {
          path: "shop",
          name: "tab-shop",
          component: PlaceholderTabPage,
          props: { title: "Shop (Placeholder)" }
        },
        {
          path: "me",
          name: "tab-me",
          component: MePage
        }
      ]
    },
    {
      path: "/wallet/recharge",
      name: "wallet-recharge",
      component: RechargePage
    },
    {
      path: "/wallet/withdraw",
      name: "wallet-withdraw",
      component: WithdrawPage
    }
  ]
});
