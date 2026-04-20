<template>
  <section class="placeholder">
    <h2>{{ title }}</h2>
    <p>该模块一期暂未开发，当前仅保留导航占位。</p>
  </section>
</template>

<script setup lang="ts">
// Generic placeholder page for tabs not included in MVP scope.
defineProps<{
  title: string;
}>();
</script>

<style scoped>
.placeholder {
  margin: 12px;
  background: #fff;
  border-radius: 14px;
  padding: 16px;
  box-shadow: 0 4px 14px rgba(24, 24, 24, 0.06);
}

h2 {
  margin-top: 0;
}
</style>

