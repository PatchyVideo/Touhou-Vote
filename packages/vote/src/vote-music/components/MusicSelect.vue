<template>
  <transition name="selectBox">
    <div
      v-if="open"
      class="baseBoxRoundedShadow fixed top-1/10 left-0 right-0 h-4/5 flex flex-col p-3 z-51 space-y-2 w-[calc(100%-1rem)] mx-auto max-w-[1440px] md:w-[92vw] md:top-[6vh] md:h-[88vh] text-sm md:text-base xl:text-lg"
    >
      <div class="flex justify-between border-b">
        <div>请选择曲目</div>
        <button
          type="button"
          class="bg-transparent text-textaccent shadow-none opacity-100 hover:bg-accent-color-100"
          aria-label="关闭选择框"
          @click="loading || close()"
        >
          <icon-uil-times />
        </button>
      </div>

      <div v-if="!musicHonmeiIsSelected" class="flex justify-between items-center lg:justify-end lg:gap-3">
        <div class="w-1/2 lg:mr-auto">
          <CandidateSearchInput type="music" />
        </div>
        <VoteSelect v-model:selected="order" :item-list="orderOptions" compact />
        <button
          type="button"
          class="selector-toolbar-control flex gap-1 px-2 md:px-3 transition-none"
          :aria-expanded="advancedFilterOpen"
          @click="advancedFilterOpen = !advancedFilterOpen"
        >
          <icon-uil-filter />
          {{ filtersActive ? '已筛选' : '筛选条件' }}
        </button>
      </div>

      <div v-if="!musicHonmeiIsSelected"><small>可通过名称、所属作品来搜索，支持部分匹配和拼音匹配。</small></div>

      <AdvancedFilter v-if="!musicHonmeiIsSelected" v-model:open="advancedFilterOpen" />

      <div
        class="innerBox flex-grow min-h-0 overflow-y-auto p-2 grid grid-cols-1 gap-3 content-start lg:grid-cols-2 2xl:grid-cols-3"
      >
        <div v-if="!musicHonmeiIsSelected && musicSearchLoading" class="col-span-full" role="status">正在搜索…</div>
        <div v-else-if="!musicHonmeiIsSelected && musicSearchError" class="col-span-full" role="alert">
          {{ musicSearchError }}
        </div>
        <!-- eslint-disable vue/no-v-html -->
        <div
          v-if="!musicList.length && (musicHonmeiIsSelected || (!musicSearchLoading && !musicSearchError))"
          class="col-span-full text-center py-10"
          v-html="
            musicHonmeiIsSelected
              ? '只能从喜欢的曲目中选择自己的本命哦<br />请回到上一个界面，点击<strong> + </strong>按钮<br />选择一位自己喜欢的曲目吧！'
              : '没有符合条件的曲目QAQ'
          "
        ></div>
        <!-- eslint-enable vue/no-v-html -->
        <div v-for="item in musicList" v-else :key="item.id" class="baseBoxRoundedShadow p-1 flex">
          <div class="flex-shrink-0 w-1/3 max-w-32">
            <div class="baseBoxRoundedShadow aspect-ratio-1/1 overflow-hidden border border-accent-color-600">
              <img class="object-contain" loading="lazy" :src="item.image ? item.image : MusicImages" />
            </div>
          </div>
          <div class="flex-1 min-w-0 p-1 flex flex-wrap content-between md:p-2">
            <div class="w-full">
              <div class="truncate opacity-60 text-xs md:text-base">{{ item.album }}</div>
              <div class="font-semibold truncate md:line-clamp-2 md:whitespace-pre-wrap md:text-lg xl:text-xl">
                {{ item.name }}
              </div>
              <div v-if="item.include.length && !musicHonmeiIsSelected" class="text-xs md:text-sm opacity-60">
                {{
                  screenSizes['md']
                    ? '*包含收录于' +
                      (item.include.length <= 2
                        ? '专辑「' + item.include.join('」、「') + '」'
                        : '「' + item.include[0] + '」、「' + item.include[1] + '」等专辑') +
                      '的改编曲'
                    : '*包含收录于其他专辑的改编曲'
                }}
              </div>
            </div>
            <div class="w-full flex justify-between">
              <div
                class="flex items-center justify-center bg-accent-color-600 shadow opacity-90 transition transition-all hover:opacity-100 hover:bg-accent-color-700 w-7 h-7 md:w-8 md:h-8 rounded-full cursor-pointer"
                :class="{ 'ring ring-accent-color-300': musicPlaying === item.music && !musicEnded }"
                @click="playAudio(item.music)"
              >
                <icon-uil-spinner-alt
                  v-if="musicPlaying === item.music && musicLoading"
                  class="text-white animate-spin"
                />
                <icon-uil-pause v-else-if="musicPlaying === item.music && !musicEnded" class="text-white" />
                <icon-uil-play v-else class="text-white" />
              </div>
              <button class="px-3 md:px-5 py-1 text-sm md:text-base" @click="musicSelect(item.id)">选择</button>
            </div>
          </div>
        </div>
      </div>
      <div
        v-if="!musicHonmeiIsSelected"
        class="flex-shrink-0 flex items-center justify-between gap-3 pt-2 border-t border-accent-color-300"
      >
        <div class="flex flex-1 min-w-0 items-center gap-3">
          <span class="text-sm whitespace-nowrap" aria-live="polite">
            已选 <strong class="text-accent-color-600">{{ selectedCount }}/{{ MUSICVOTENUM }}</strong>
          </span>
          <div aria-hidden="true" class="h-1.5 flex-1 max-w-24 rounded-full bg-accent-color-200 overflow-hidden">
            <div
              class="h-full rounded-full bg-accent-color-600"
              :style="{ width: (selectedCount / MUSICVOTENUM) * 100 + '%' }"
            />
          </div>
        </div>
        <button type="button" class="px-4 py-2 text-sm" @click="close()">完成选择</button>
      </div>
    </div>
  </transition>
  <Mask v-model:open="open" />
</template>

<script lang="ts" setup>
import type { PropType } from 'vue'
import { computed, ref, watch, watchEffect } from 'vue'
import { useVModels } from '@vueuse/core'
import AdvancedFilter from './AdvancedFilter.vue'
import { albumSelected, filterForKind, kinds } from '@/vote-music/lib/albumList'
import { screenSizes } from '@/tailwindcss'
import { Music } from '@/vote-music/lib/music'
import {
  keyword,
  musicListLeftWithFilter,
  musicSearchError,
  musicSearchLoading,
  musicsVoted,
  musicsVotedWithoutHonmei,
  order,
  orderOptions,
} from '@/vote-music/lib/musicList'
import { MUSICVOTENUM, musics } from '@/vote-music/lib/voteData'
import VoteSelect from '@/common/components/VoteSelect.vue'
import Mask from '@/common/components/Mask.vue'
import CandidateSearchInput from '@/common/components/CandidateSearchInput.vue'
import MusicImages from '@/vote-music/assets/defaultMusicImage.jpg?url'

const props = defineProps({
  open: {
    type: Boolean,
    required: true,
  },
  musicHonmeiIsSelected: {
    type: Boolean,
    required: true,
    default: true,
  },
  musicSelected: {
    type: Object as PropType<Music>,
    required: true,
    default: function () {
      return new Music()
    },
  },
})
const emit = defineEmits<{
  (event: 'update:open', value: boolean): void
  (event: 'update:musicSelected', value: Music): void
}>()
const { open, musicSelected } = useVModels(props, emit)
function close(): void {
  advancedFilterOpen.value = false
  audio.value.pause()
  open.value = false
}
watchEffect(() => {
  if (!open.value) document.getElementsByTagName('body')[0].setAttribute('style', 'overflow:auto')
  else document.getElementsByTagName('body')[0].setAttribute('style', 'overflow:hidden')
})

const loading = ref(false)
const advancedFilterOpen = ref(false)
const filtersActive = computed(() => filterForKind.value.length !== kinds.value.length || !!albumSelected.value.name)

const selectedCount = computed(() => musicsVoted.value.length)

const musicList = computed(() =>
  props.musicHonmeiIsSelected ? musicsVotedWithoutHonmei.value : musicListLeftWithFilter.value
)

function musicSelect(id: string): void {
  const targetMusic = props.musicHonmeiIsSelected
    ? musicsVotedWithoutHonmei.value.find((item) => item.id === id)
    : musicListLeftWithFilter.value.find((item) => item.id === id)
  if (!targetMusic) return
  if (props.musicHonmeiIsSelected) {
    musics.value.map((item) => (item.id === id ? (item.honmei = true) : (item.honmei = false)))
    close()
    return
  }
  if (selectedCount.value >= MUSICVOTENUM) return
  musicSelected.value = targetMusic
  // Keep the current search/filter open until the user finishes or fills every slot.
  if (selectedCount.value >= MUSICVOTENUM) close()
}

const audio = ref(new Audio())
audio.value.addEventListener('canplay', () => {
  musicLoading.value = false
})
audio.value.addEventListener('waiting', () => {
  musicLoading.value = true
  musicEnded.value = false
})
audio.value.addEventListener('ended', () => {
  musicEnded.value = true
})
const musicLoading = ref(false)
const musicEnded = ref(false)
const musicPlaying = ref<string>('')
function playAudio(musicSrc: string): void {
  if (musicLoading.value) return
  if (musicSrc === audio.value.src && !audio.value.paused) {
    audio.value.pause()
    musicPlaying.value = ''
  } else {
    audio.value.src = musicSrc
    musicPlaying.value = musicSrc
    audio.value.play()
  }
}
watch(open, (newv) => {
  if (newv === false) {
    keyword.value = ''
    musicLoading.value = false
    musicEnded.value = true
  }
})
</script>
<style lang="postcss" scoped>
.selectBox-enter-active,
.selectBox-leave-active {
  @apply transition-all duration-200;
}

.selectBox-enter-from,
.selectBox-leave-to {
  @apply opacity-0;
}
</style>
