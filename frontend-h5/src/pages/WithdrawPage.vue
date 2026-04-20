<template>
  <section class="withdraw-page">
    <header class="head">
      <button class="back-btn" @click="goBack">返回</button>
      <h1>余额提现</h1>
      <span class="spacer" />
    </header>

    <article class="card">
      <p class="label">可提现余额</p>
      <p class="amount">¥ {{ balanceYuan }}</p>
    </article>

    <article class="card">
      <h3>银行卡</h3>
      <template v-if="cards.length">
        <select v-model.number="selectedCardId">
          <option v-for="card in cards" :key="card.id" :value="card.id">
            {{ card.bankName }} {{ card.cardNoMask }} ({{ card.reservedMobile }})
          </option>
        </select>
      </template>

      <template v-else>
        <p class="hint">暂无银行卡，请先绑定。</p>
        <input v-model="bindForm.bankName" placeholder="银行名称" />
        <input v-model="bindForm.cardNo" placeholder="银行卡号" />
        <input v-model="bindForm.reservedMobile" placeholder="预留手机号" />
        <button class="minor-btn" @click="submitBindCard">绑定银行卡</button>
      </template>
    </article>

    <article class="card">
      <h3>提现信息</h3>
      <input v-model="amountInput" inputmode="decimal" placeholder="提现金额（元）" />
      <div class="sms-row">
        <input v-model="smsCode" placeholder="短信验证码" maxlength="6" />
        <button class="minor-btn" :disabled="smsSending || !selectedCard" @click="sendSms">
          {{ smsSending ? "发送中..." : "发送验证码" }}
        </button>
      </div>
      <button class="primary-btn" :disabled="loading || !selectedCard" @click="submitWithdraw">
        {{ loading ? "提交中..." : "提交提现申请" }}
      </button>
      <p v-if="message" class="message">{{ message }}</p>
    </article>

    <article class="card">
      <h3>提现记录</h3>
      <ul v-if="records.length" class="list">
        <li v-for="item in records" :key="item.orderNo">
          <div>{{ item.orderNo }}</div>
          <div>¥{{ item.amountYuan }} · {{ item.status }}</div>
        </li>
      </ul>
      <p v-else class="hint">暂无提现记录</p>
    </article>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { fetchMeSummary } from "../services/me-api";
import {
  applyWithdraw,
  bindBankCard,
  listBankCards,
  listWithdrawRecords,
  sendWithdrawSms,
  type BankCardItem,
  type WithdrawRecord
} from "../services/withdraw-api";

const router = useRouter();
const loading = ref(false);
const smsSending = ref(false);
const message = ref("");
const balanceYuan = ref("0.00");
const amountInput = ref("");
const smsCode = ref("");
const cards = ref<BankCardItem[]>([]);
const records = ref<WithdrawRecord[]>([]);
const selectedCardId = ref<number>(0);

// Bind-card temporary form.
const bindForm = reactive({
  bankName: "",
  cardNo: "",
  reservedMobile: ""
});

// Selected card from dropdown.
const selectedCard = computed(() => cards.value.find((item) => item.id === selectedCardId.value) || null);

// Load balance summary.
async function loadBalance() {
  const summary = await fetchMeSummary();
  balanceYuan.value = summary.wallet.balanceYuan;
}

// Load card list and records in parallel.
async function loadData() {
  const [cardList, recordList] = await Promise.all([listBankCards(), listWithdrawRecords()]);
  cards.value = cardList;
  records.value = recordList;
  if (cards.value.length && !selectedCardId.value) {
    selectedCardId.value = cards.value[0].id;
  }
}

// Submit bind-card request.
async function submitBindCard() {
  try {
    message.value = "";
    await bindBankCard({
      bankName: bindForm.bankName,
      cardNo: bindForm.cardNo,
      reservedMobile: bindForm.reservedMobile
    });
    bindForm.bankName = "";
    bindForm.cardNo = "";
    bindForm.reservedMobile = "";
    await loadData();
    message.value = "银行卡绑定成功";
  } catch (error) {
    message.value = `绑卡失败: ${String(error)}`;
  }
}

// Send SMS code to selected card's reserved mobile.
async function sendSms() {
  if (!selectedCard.value) return;
  smsSending.value = true;
  try {
    const result = await sendWithdrawSms(selectedCard.value.reservedMobile);
    message.value = `验证码已发送${result.debugCode ? `（调试码: ${result.debugCode}）` : ""}`;
  } catch (error) {
    message.value = `发送失败: ${String(error)}`;
  } finally {
    smsSending.value = false;
  }
}

// Submit withdraw application.
async function submitWithdraw() {
  if (!selectedCard.value) {
    message.value = "请先绑定并选择银行卡";
    return;
  }

  const amount = Number(amountInput.value);
  if (!Number.isFinite(amount) || amount <= 0) {
    message.value = "请输入有效提现金额";
    return;
  }
  if (!/^\d+(\.\d{1,2})?$/.test(amountInput.value.trim())) {
    message.value = "提现金额最多保留两位小数";
    return;
  }
  if (!smsCode.value || smsCode.value.length !== 6) {
    message.value = "请输入6位短信验证码";
    return;
  }

  loading.value = true;
  try {
    const result = await applyWithdraw({
      bankCardId: selectedCard.value.id,
      amountYuan: amount,
      smsCode: smsCode.value
    });
    message.value = `提现申请已提交: ${result.orderNo}`;
    amountInput.value = "";
    smsCode.value = "";
    await Promise.all([loadBalance(), loadData()]);
  } catch (error) {
    message.value = `提现申请失败: ${String(error)}`;
  } finally {
    loading.value = false;
  }
}

function goBack() {
  void router.back();
}

onMounted(async () => {
  try {
    await Promise.all([loadBalance(), loadData()]);
  } catch (error) {
    message.value = `页面加载失败: ${String(error)}`;
  }
});
</script>

<style scoped>
.withdraw-page {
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

.spacer {
  width: 48px;
}

.back-btn {
  border: 0;
  border-radius: 8px;
  padding: 8px 10px;
  background: #fff;
}

.card {
  background: #fff;
  border-radius: 14px;
  padding: 16px;
  box-shadow: 0 4px 14px rgba(24, 24, 24, 0.06);
}

.label {
  margin: 0;
  color: #7d8597;
}

.amount {
  margin: 8px 0 0;
  font-size: 32px;
  font-weight: 700;
}

h3 {
  margin: 0 0 8px;
}

input,
select {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #d8dde8;
  border-radius: 10px;
  padding: 10px 12px;
  margin-top: 8px;
}

.sms-row {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px;
  align-items: center;
  margin-top: 8px;
}

.primary-btn {
  margin-top: 10px;
  width: 100%;
  border: 0;
  border-radius: 10px;
  padding: 12px;
  color: #fff;
  background: #ff4d4f;
}

.minor-btn {
  border: 0;
  border-radius: 8px;
  padding: 10px 12px;
  background: #f3f5fa;
}

.hint {
  margin: 0;
  color: #7d8597;
}

.message {
  margin-top: 8px;
  color: #d03050;
}

.list {
  margin: 0;
  padding-left: 18px;
}
</style>

