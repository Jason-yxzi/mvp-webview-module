<template>
  <nav class="tab-bar">
    <button class="tab" :class="{ active: currentName === 'tab-home' }" @click="go('tab-home')">
      首页
    </button>
    <button
      class="tab"
      :class="{ active: currentName === 'tab-ticket' }"
      @click="go('tab-ticket')"
    >
      电影票
    </button>
    <button class="tab" :class="{ active: currentName === 'tab-shop' }" @click="go('tab-shop')">
      大牌点餐
    </button>
    <button class="tab" :class="{ active: currentName === 'tab-me' }" @click="go('tab-me')">
      我的
    </button>
  </nav>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";

// Reusable bottom tab bar for MVP app shell.
const route = useRoute();
const router = useRouter();

const currentName = computed(() => String(route.name || ""));

function go(name: "tab-home" | "tab-ticket" | "tab-shop" | "tab-me") {
  void router.push({ name });
}
</script>

<style scoped>
.tab-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 56px;
  background: #fff;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border-top: 1px solid #eceff4;
}

.tab {
  border: 0;
  background: #fff;
  color: #7d8597;
  font-size: 14px;
}

.tab.active {
  color: #e94b4e;
  font-weight: 600;
}
</style>

