<template>
  <article class="vote-card-template font-sans">
    <header class="vote-card-heading">
      <h1>{{ title }}</h1>
      <span>第{{ year }}回中文东方人气投票</span>
    </header>
    <template v-if="honmei">
      <section class="vote-card-honmei" :style="voteCardColors(honmei.color)">
        <span class="vote-card-inner-line" />
        <div class="vote-card-ribbon"><HonmeiBadgeText small /></div>
        <div class="vote-card-honmei-row">
          <div class="vote-card-hero-art">
            <span class="vote-card-diamond" />
            <img :src="honmei.image" :alt="honmei.name" class="vote-card-image object-contain" />
          </div>
          <div class="vote-card-hero-copy">
            <h2>{{ honmei.name }}</h2>
            <p v-if="honmei.origname">{{ honmei.origname }}</p>
          </div>
        </div>
      </section>
      <p v-if="showReason && honmei.reason.trim()" class="vote-card-reason" :style="voteCardColors(honmei.color)">
        {{ honmei.reason }}
      </p>
    </template>
    <div v-if="others.length" class="vote-card-grid">
      <div v-for="char in others" :key="char.slotIndex" class="vote-card-item" :style="voteCardColors(char.color)">
        <div class="vote-card-portrait">
          <span class="vote-card-diamond" />
          <img :src="char.image" :alt="char.name" class="vote-card-image object-contain" />
        </div>
        <div class="vote-card-names">
          <b>{{ char.name }}</b>
          <small v-if="char.origname">{{ char.origname }}</small>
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
</script>
