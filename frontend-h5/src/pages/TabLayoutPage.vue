<template>
  <div class="layout">
    <!-- Child page area. Keep bottom padding to avoid overlap with tab bar. -->
    <main class="main">
      <router-view />
    </main>
    <BottomTabBar />
  </div>
</template>

<script setup lang="ts">
import BottomTabBar from "../components/BottomTabBar.vue";
</script>

<style scoped>
.layout {
  min-height: 100vh;
  background: #f2f4f8;
}

.main {
  padding-bottom: 72px;
}
</style>

