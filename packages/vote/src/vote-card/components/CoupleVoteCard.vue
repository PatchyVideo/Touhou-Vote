<template>
  <article class="vote-card-template cp-export-card font-sans">
    <header class="vote-card-heading">
      <h1>{{ title }}</h1>
      <span>第{{ year }}回中文东方人气投票</span>
    </header>
    <div class="cp-export-list">
      <template v-for="cp in entries" :key="cp.slotIndex">
        <section
          class="cp-export-pair"
          :class="{ 'cp-export-honmei': cp.isHonmei }"
          :style="voteCardColors(cp.members[0]?.color)"
        >
          <template v-if="cp.isHonmei">
            <span class="vote-card-inner-line" />
            <div class="vote-card-ribbon"><HonmeiBadgeText small /></div>
          </template>
          <div class="cp-export-members" :class="{ 'cp-export-three': cp.members.length === 3 }">
            <template v-for="(char, index) in cp.members" :key="char.memberIndex">
              <span v-if="index > 0" class="cp-export-cross">×</span>
              <div class="cp-export-member" :style="voteCardColors(char.color)">
                <div class="vote-card-portrait">
                  <span class="vote-card-diamond" />
                  <img :src="char.image" :alt="char.name" class="vote-card-image object-contain" />
                  <span v-if="cp.activeIndex === char.memberIndex" class="cp-export-active">
                    <svg width="32" height="18" viewBox="0 0 32 18" role="img" aria-label="主动">
                      <text
                        x="16"
                        y="9"
                        text-anchor="middle"
                        dominant-baseline="central"
                        :fill="voteCardColors(char.color)['--vc-on-represent']"
                        font-size="11"
                        font-weight="700"
                        font-family="ui-sans-serif, system-ui, sans-serif"
                      >
                        主动
                      </text>
                    </svg>
                  </span>
                </div>
                <b>{{ char.name }}</b>
              </div>
            </template>
          </div>
        </section>
        <p
          v-if="cp.isHonmei && showReason && cp.reason.trim()"
          class="vote-card-reason"
          :style="voteCardColors(cp.members[0]?.color)"
        >
          {{ cp.reason }}
        </p>
      </template>
    </div>
    <VoteCardFooter :show-qr="showQr" />
  </article>
</template>

<script setup lang="ts">
import VoteCardFooter from './VoteCardFooter.vue'
import HonmeiBadgeText from './HonmeiBadgeText.vue'
import { voteCardColors } from '../lib/cardColors'
import type { CardEntry } from '../lib/types'
import './voteCard.css'

defineProps<{
  entries: CardEntry[]
  title: string
  year: number
  showReason?: boolean
  showQr?: boolean
}>()
</script>

<style scoped>
.cp-export-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.cp-export-pair {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 144px;
  padding: 13px 14px 20px;
  border: 2px solid var(--vc-pale);
  border-radius: 15px;
  background: white;
  box-shadow: 0 2px 5px rgba(47, 33, 31, 0.075);
  overflow: hidden;
}
.cp-export-honmei {
  background: var(--vc-represent);
  border-color: var(--vc-represent);
  color: var(--vc-on-represent);
  box-shadow: 0 4px 12px rgba(30, 20, 20, 0.09);
}
.cp-export-honmei .vote-card-inner-line {
  inset: 7px;
  border-radius: 9px;
}
.cp-export-pair .vote-card-ribbon {
  top: 24px;
  height: 28px;
}
.cp-export-members {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 19px;
  width: 100%;
}
.cp-export-honmei .cp-export-members {
  padding-right: 8px;
}
.cp-export-honmei .cp-export-three {
  padding-right: 38px;
  gap: 12px;
}
.cp-export-member {
  min-width: 0;
  flex: 0 1 132px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  text-align: center;
}
.cp-export-member .vote-card-portrait {
  width: 88px;
  height: 88px;
}
.cp-export-member .vote-card-diamond {
  width: 59px;
  height: 59px;
}
.cp-export-member .vote-card-image {
  width: 85px;
  height: 85px;
}
.cp-export-member b {
  font-size: 17px;
  line-height: 1.3;
  color: inherit;
}
.cp-export-active {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 32px;
  height: 18px;
  background: var(--vc-represent);
  border-radius: 5px 0 0 0;
}
.cp-export-cross {
  font: 700 25px/1 Georgia, serif;
  flex-shrink: 0;
  color: var(--vc-represent);
  margin-top: -17px;
}
.cp-export-honmei .cp-export-cross {
  color: var(--vc-secondary);
}
.cp-export-card .vote-card-reason {
  margin: 0;
}
</style>
