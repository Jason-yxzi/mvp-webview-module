<template>
  <main class="page">
    <h1>认证模块联调页</h1>
    <p>ready: {{ auth.ready }}</p>
    <p>appUserId: {{ auth.userId || "-" }}</p>
    <p>token: {{ maskedToken }}</p>
    <button @click="loadContext">加载 /auth/context</button>
    <pre>{{ contextText }}</pre>
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useAuthStore } from "../modules/auth/auth-store";
import { fetchAuthContext } from "../services/auth-api";

// 使用认证 store 展示当前 bridge 注入状态。
const auth = useAuthStore();
// 保存接口返回文本，方便联调查看。
const contextText = ref("尚未请求");

// token 只做脱敏展示，避免直接暴露完整凭证。
const maskedToken = computed(() => {
  if (!auth.token) return "-";
  if (auth.token.length <= 10) return auth.token;
  return `${auth.token.slice(0, 6)}...${auth.token.slice(-4)}`;
});

// 点击按钮主动请求 /auth/context，验证后端鉴权链路。
async function loadContext() {
  try {
    const context = await fetchAuthContext();
    contextText.value = JSON.stringify(context, null, 2);
  } catch (error) {
    contextText.value = `请求失败: ${String(error)}`;
  }
}
</script>

<style scoped>
.page {
  padding: 16px;
  font-family: "PingFang SC", "Noto Sans SC", sans-serif;
}

button {
  margin-top: 12px;
  margin-bottom: 12px;
  background: #ff4d4f;
  color: #fff;
  border: 0;
  border-radius: 8px;
  padding: 10px 14px;
}

pre {
  background: #f7f7f7;
  border-radius: 8px;
  padding: 12px;
  white-space: pre-wrap;
}
</style>

