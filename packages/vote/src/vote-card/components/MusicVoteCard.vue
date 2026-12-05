<template>
  <article class="vote-card-template music-export-card font-sans">
    <header class="vote-card-heading">
      <h1>{{ title }}</h1>
      <span>第{{ year }}回中文东方人气投票</span>
    </header>
    <template v-if="honmei">
      <section class="vote-card-honmei" :style="musicColors">
        <span class="vote-card-inner-line" />
        <div class="vote-card-ribbon"><HonmeiBadgeText small /></div>
        <div class="vote-card-honmei-row">
          <div class="vote-card-hero-art">
            <img :src="honmei.image" :alt="honmei.album" class="vote-card-image object-cover" />
          </div>
          <div class="vote-card-hero-copy">
            <h2>{{ honmei.name }}</h2>
            <p>{{ honmei.album }}</p>
          </div>
        </div>
      </section>
      <p v-if="showReason && honmei.reason.trim()" class="vote-card-reason" :style="musicColors">{{ honmei.reason }}</p>
    </template>
    <div v-if="others.length" class="vote-card-grid">
      <div v-for="music in others" :key="music.slotIndex" class="vote-card-item" :style="musicColors">
        <div class="vote-card-portrait">
          <img :src="music.image" :alt="music.album" class="vote-card-image object-cover" />
        </div>
        <div class="vote-card-names">
          <b>{{ music.name }}</b>
          <small>{{ music.album }}</small>
        </div>
      </div>
    </div>
    <VoteCardFooter :show-qr="showQr" />
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import VoteCardFooter from './VoteCardFooter.vue'
import HonmeiBadgeText from './HonmeiBadgeText.vue'
import { palette } from '@/theme/colors'
import { voteCardColors } from '../lib/cardColors'
import type { CardEntry } from '../lib/types'
import './voteCard.css'

const props = defineProps<{
  entries: CardEntry[]
  title: string
  year: number
  showReason?: boolean
  showQr?: boolean
}>()
const honmei = computed(() => props.entries.find((entry) => entry.isHonmei))
const others = computed(() => props.entries.filter((entry) => !entry.isHonmei))
const musicColors = voteCardColors(palette.department.music)
</script>

<style scoped>
.music-export-card .vote-card-hero-art {
  width: 174px;
}
.music-export-card .vote-card-hero-art .vote-card-image {
  width: 152px;
  height: 152px;
  border: 2px solid white;
  border-radius: 8px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18);
}
.music-export-card .vote-card-hero-copy h2 {
  font-size: 31px;
  line-height: 1.28;
}
.music-export-card .vote-card-hero-copy p {
  font-size: 17px;
}
.music-export-card .vote-card-item {
  min-height: 94px;
  gap: 11px;
  padding: 8px 9px;
}
.music-export-card .vote-card-portrait,
.music-export-card .vote-card-portrait .vote-card-image {
  width: 74px;
  height: 74px;
  border-radius: 7px;
}
.music-export-card .vote-card-names b {
  font-size: 17px;
}
</style>
