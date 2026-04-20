<template>
  <section class="me-page">
    <header class="title-row">
      <h1>我的</h1>
      <button class="refresh-btn" @click="loadSummary">刷新</button>
    </header>

    <UserProfileHeader
      :nickname="summary.userProfile.nickname"
      :app-user-id="summary.userProfile.appUserId"
      :avatar-url="summary.userProfile.avatarUrl"
    />

    <BalanceCard
      :balance-yuan="summary.wallet.balanceYuan"
      @recharge="onRecharge"
      @withdraw="onWithdraw"
    />

    <OrderStatusPanel :count="summary.orderStatusCount" @open-status="onOpenOrderStatus" />

    <p v-if="loading" class="loading-text">加载中...</p>
    <p v-if="errorText" class="error-text">{{ errorText }}</p>
  </section>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { useRouter } from "vue-router";
import BalanceCard from "../components/BalanceCard.vue";
import OrderStatusPanel from "../components/OrderStatusPanel.vue";
import UserProfileHeader from "../components/UserProfileHeader.vue";
import { fetchMeSummary, type MeSummaryResponse } from "../services/me-api";

const router = useRouter();
const loading = ref(false);
const errorText = ref("");

// Page state with safe defaults, so layout can render before API returns.
const summary = reactive<MeSummaryResponse>({
  userProfile: {
    appUserId: "-",
    nickname: "-",
    avatarUrl: null,
    mobile: null,
    status: 1
  },
  wallet: {
    balanceCent: 0,
    balanceYuan: "0.00"
  },
  orderStatusCount: {
    pendingPay: 0,
    pendingShip: 0,
    pendingReceive: 0,
    completed: 0,
    refundAftersale: 0
  }
});

// Pull summary data from backend API.
async function loadSummary() {
  loading.value = true;
  errorText.value = "";
  try {
    const data = await fetchMeSummary();
    summary.userProfile = data.userProfile;
    summary.wallet = data.wallet;
    summary.orderStatusCount = data.orderStatusCount;
  } catch (error) {
    errorText.value = `加载失败: ${String(error)}`;
  } finally {
    loading.value = false;
  }
}

// Navigate to recharge page module.
function onRecharge() {
  void router.push({ name: "wallet-recharge" });
}

// Navigate to withdraw page module.
function onWithdraw() {
  void router.push({ name: "wallet-withdraw" });
}

// Order status click handler:
// Keep placeholder until order list page is implemented.
function onOpenOrderStatus(status: string) {
  void router.push({ name: "tab-me", query: { orderStatus: status } });
}

onMounted(() => {
  void loadSummary();
});
</script>

<style scoped>
.me-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
}

.title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

h1 {
  margin: 0;
  font-size: 24px;
}

.refresh-btn {
  border: 0;
  border-radius: 999px;
  padding: 7px 12px;
  color: #fff;
  background: #1f2a44;
}

.loading-text {
  color: #7d8597;
}

.error-text {
  color: #d03050;
}
</style>

