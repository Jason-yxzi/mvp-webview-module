<template>
  <section class="recharge-page">
    <header class="head">
      <button class="back-btn" @click="goBack">返回</button>
      <h1>余额充值</h1>
      <span class="spacer" />
    </header>

    <article class="balance-card">
      <p class="label">当前余额</p>
      <p class="balance">¥ {{ balanceYuan }}</p>
    </article>

    <article class="form-card">
      <label for="amount">充值金额（元）</label>
      <input
        id="amount"
        v-model="amountInput"
        inputmode="decimal"
        placeholder="请输入充值金额，单次不超过20000"
      />
      <p class="hint">金额支持两位小数，订单支付有效期 15 分钟。</p>
      <button class="primary-btn" :disabled="loading" @click="submitRecharge">
        {{ loading ? "处理中..." : "去支付" }}
      </button>
      <p v-if="message" class="message">{{ message }}</p>
    </article>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { fetchMeSummary } from "../services/me-api";
import {
  createRechargeOrder,
  createRechargeWechatPay,
  getRechargeOrderDetail
} from "../services/recharge-api";

const router = useRouter();
const loading = ref(false);
const amountInput = ref("");
const message = ref("");
const balanceYuan = ref("0.00");

// Load current balance for recharge page top card.
async function loadBalance() {
  try {
    const summary = await fetchMeSummary();
    balanceYuan.value = summary.wallet.balanceYuan;
  } catch (error) {
    message.value = `余额加载失败: ${String(error)}`;
  }
}

// Basic amount validation for UI-side check.
function parseAndValidateAmount(raw: string): number {
  const amount = Number(raw);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("请输入有效金额");
  }
  if (amount > 20000) {
    throw new Error("单次充值不能超过20000元");
  }
  if (!/^\d+(\.\d{1,2})?$/.test(raw.trim())) {
    throw new Error("金额最多保留两位小数");
  }
  return amount;
}

// Start recharge flow:
// 1) Create recharge order
// 2) Request WeChat H5 payment URL
// 3) Jump to payment page
// 4) Poll order status as MVP simulation
async function submitRecharge() {
  loading.value = true;
  message.value = "";
  try {
    const amount = parseAndValidateAmount(amountInput.value);
    const order = await createRechargeOrder(amount);
    const payData = await createRechargeWechatPay(order.orderNo);

    // H5 pay jump: open payment URL in current tab.
    window.location.href = payData.payUrl;
  } catch (error) {
    message.value = `充值发起失败: ${String(error)}`;
  } finally {
    loading.value = false;
  }
}

// Optional polling utility for future enhancement.
// Not auto-started now because user will navigate to third-party pay page.
async function checkOrder(orderNo: string) {
  try {
    const detail = await getRechargeOrderDetail(orderNo);
    message.value = `订单状态: ${detail.status}`;
  } catch (error) {
    message.value = `订单查询失败: ${String(error)}`;
  }
}
void checkOrder;

function goBack() {
  void router.back();
}

onMounted(() => {
  void loadBalance();
});
</script>

<style scoped>
.recharge-page {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

h1 {
  margin: 0;
  font-size: 20px;
}

.back-btn {
  border: 0;
  background: #fff;
  border-radius: 8px;
  padding: 8px 10px;
}

.spacer {
  width: 48px;
}

.balance-card,
.form-card {
  background: #fff;
  border-radius: 14px;
  padding: 16px;
  box-shadow: 0 4px 14px rgba(24, 24, 24, 0.06);
}

.label {
  margin: 0;
  color: #7d8597;
}

.balance {
  margin: 8px 0 0;
  font-size: 34px;
  font-weight: 700;
  color: #1f2a44;
}

label {
  display: block;
  margin-bottom: 8px;
}

input {
  width: 100%;
  border: 1px solid #d8dde8;
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 16px;
  box-sizing: border-box;
}

.hint {
  color: #7d8597;
  font-size: 12px;
}

.primary-btn {
  margin-top: 10px;
  width: 100%;
  border: 0;
  border-radius: 10px;
  padding: 12px;
  color: #fff;
  background: #ff4d4f;
  font-size: 16px;
}

.primary-btn:disabled {
  opacity: 0.6;
}

.message {
  margin-top: 10px;
  color: #d03050;
}
</style>

