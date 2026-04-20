<template>
  <section class="header-card">
    <div class="avatar-wrap">
      <img v-if="avatarUrl" :src="avatarUrl" alt="avatar" class="avatar" />
      <div v-else class="avatar avatar-placeholder">U</div>
    </div>
    <div class="meta">
      <h2 class="nickname">{{ nickname }}</h2>
      <p class="sub-text">用户ID: {{ appUserId }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
// Reusable header component for user profile summary.
defineProps<{
  nickname: string;
  appUserId: string;
  avatarUrl: string | null;
}>();
</script>

<style scoped>
.header-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-radius: 14px;
  background: linear-gradient(135deg, #ff5b5d, #ff7b66);
  color: #fff;
}

.avatar-wrap {
  flex: 0 0 56px;
}

.avatar {
  width: 56px;
  height: 56px;
  border-radius: 999px;
  object-fit: cover;
  border: 2px solid rgba(255, 255, 255, 0.75);
}

.avatar-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.2);
}

.nickname {
  margin: 0;
  font-size: 22px;
}

.sub-text {
  margin: 4px 0 0;
  opacity: 0.95;
}
</style>

