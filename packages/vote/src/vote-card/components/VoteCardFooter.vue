<template>
  <footer class="vote-card-footer">
    <div class="vote-card-guide">
      <p class="vote-card-guide-label">投票链接：</p>
      <p class="vote-card-guide-link">https://touhou.vote</p>
      <p v-if="showQr" class="vote-card-guide-text">浏览器扫一扫参加投票</p>
    </div>
    <img v-if="showQr" :src="qr" width="120" height="120" alt="投票二维码" />
  </footer>
</template>
<script setup lang="ts">
import qr from '../assets/vote-qr.svg'
defineProps<{ showQr?: boolean }>()
</script>
<style scoped>
.vote-card-footer {
  border-top: 2px solid #e8e3e0;
  margin-top: 26px;
  padding-top: 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  text-align: left;
  color: var(--color-text-muted);
}
.vote-card-guide {
  min-width: 0;
  flex: 1;
  padding-left: 2px;
}
.vote-card-guide p {
  margin: 0;
  line-height: 1.55;
}
.vote-card-guide-label {
  font-size: 15px;
  font-weight: 600;
}
.vote-card-guide .vote-card-guide-link {
  font-size: 25px;
  font-weight: 800;
  color: var(--color-text);
  letter-spacing: -0.4px;
  margin: 3px 0 6px;
  overflow-wrap: anywhere;
}
.vote-card-guide-text {
  font-size: 16px;
}
.vote-card-footer img {
  width: 120px;
  height: 120px;
  flex-shrink: 0;
}
</style>
