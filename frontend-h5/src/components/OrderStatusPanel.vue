<template>
  <section class="card">
    <div class="head">
      <h3>自营商城订单</h3>
      <span class="sub">点击状态可跳转列表</span>
    </div>
    <div class="grid">
      <button class="status" @click="$emit('openStatus', 'PENDING_PAY')">
        <strong>{{ count.pendingPay }}</strong>
        <span>待付款</span>
      </button>
      <button class="status" @click="$emit('openStatus', 'PENDING_SHIP')">
        <strong>{{ count.pendingShip }}</strong>
        <span>待发货</span>
      </button>
      <button class="status" @click="$emit('openStatus', 'PENDING_RECEIVE')">
        <strong>{{ count.pendingReceive }}</strong>
        <span>待收货</span>
      </button>
      <button class="status" @click="$emit('openStatus', 'COMPLETED')">
        <strong>{{ count.completed }}</strong>
        <span>已完成</span>
      </button>
      <button class="status" @click="$emit('openStatus', 'REFUND_AFTERSALE')">
        <strong>{{ count.refundAftersale }}</strong>
        <span>退款/售后</span>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
// Order status aggregation panel for my page.
defineProps<{
  count: {
    pendingPay: number;
    pendingShip: number;
    pendingReceive: number;
    completed: number;
    refundAftersale: number;
  };
}>();

defineEmits<{
  openStatus: [status: string];
}>();
</script>

<style scoped>
.card {
  background: #fff;
  border-radius: 14px;
  padding: 16px;
  box-shadow: 0 4px 14px rgba(24, 24, 24, 0.06);
}

.head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

h3 {
  margin: 0;
  font-size: 18px;
}

.sub {
  color: #8d94a6;
  font-size: 12px;
}

.grid {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.status {
  border: 0;
  border-radius: 10px;
  padding: 10px 6px;
  background: #f7f8fb;
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: #2b3143;
}

.status strong {
  font-size: 18px;
  color: #e94b4e;
}

.status span {
  font-size: 12px;
}
</style>

