<template>
  <section class="card">
    <div class="row">
      <h3>我的余额</h3>
      <div class="actions">
        <button class="ghost-btn" @click="$emit('recharge')">去充值</button>
        <button class="ghost-btn outline" @click="$emit('withdraw')">去提现</button>
      </div>
    </div>
    <p class="amount">¥ {{ balanceYuan }}</p>
    <p class="hint">一期仅展示余额，积分/优惠券后续扩展</p>
  </section>
</template>

<script setup lang="ts">
// Balance display card with action outlet.
defineProps<{
  balanceYuan: string;
}>();

defineEmits<{
  recharge: [];
  withdraw: [];
}>();
</script>

<style scoped>
.card {
  background: #fff;
  border-radius: 14px;
  padding: 16px;
  box-shadow: 0 4px 14px rgba(24, 24, 24, 0.06);
}

.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

h3 {
  margin: 0;
  font-size: 18px;
}

.amount {
  margin: 12px 0 8px;
  font-size: 36px;
  font-weight: 700;
  color: #1f2a44;
}

.hint {
  margin: 0;
  color: #7a8194;
  font-size: 13px;
}

.ghost-btn {
  border: 0;
  background: #ffe4e5;
  color: #e94b4e;
  border-radius: 999px;
  padding: 6px 12px;
}

.actions {
  display: flex;
  gap: 6px;
}

.outline {
  background: #fff;
  border: 1px solid #ffd3d4;
}
</style>
