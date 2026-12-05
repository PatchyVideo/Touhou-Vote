<template>
  <CandidateDialog :open="open" title="请选择曲目" @close="close()">
    <div v-if="!musicHonmeiIsSelected" class="flex items-center gap-2 lg:gap-3">
      <div class="flex-1 min-w-0">
        <CandidateSearchInput v-model="keyword" type="music" />
      </div>
      <VoteSelect v-model:selected="order" :item-list="orderOptions" class="flex-shrink-0" compact />
    </div>

    <div v-if="!musicHonmeiIsSelected" class="hidden lg:block">
      <small>可通过名称、所属作品来搜索，支持部分匹配和拼音匹配。</small>
    </div>

    <AdvancedFilter
      v-if="!musicHonmeiIsSelected"
      :filter="musicWorkFilter"
      kind-label="收录专辑种类"
      work-label="收录专辑"
      all-label="全部专辑"
    />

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
      <div v-for="item in musicList" v-else :key="item.id" class="candidate-result-card p-1 flex">
        <div class="flex-shrink-0 w-1/3 max-w-32">
          <div class="rounded-xl aspect-ratio-1/1 overflow-hidden border border-accent-color-300">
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
            <div class="flex items-center gap-2 min-w-0">
              <button
                v-if="item.music"
                type="button"
                class="music-preview-button"
                :aria-label="(musicPlaying === item.music && !musicEnded ? '暂停试听 ' : '试听 ') + item.name"
                :aria-pressed="musicPlaying === item.music && !musicEnded"
                @click="playAudio(item.music)"
              >
                <icon-uil-spinner-alt v-if="musicPlaying === item.music && musicLoading" class="animate-spin" />
                <icon-uil-pause v-else-if="musicPlaying === item.music && !musicEnded" />
                <icon-uil-play v-else />
              </button>
              <span v-if="playbackError === item.music && item.music" class="text-xs text-textmuted" role="status"
                >试听失败</span
              >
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
  </CandidateDialog>
</template>

<script lang="ts" setup>
import type { PropType } from 'vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useVModels } from '@vueuse/core'
import AdvancedFilter from '@/common/components/CandidateAdvancedFilter.vue'
import { musicWorkFilter } from '@/vote-music/lib/albumList'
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
import CandidateDialog from '@/common/components/CandidateDialog.vue'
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
  open.value = false
}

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
const musicLoading = ref(false)
const musicEnded = ref(true)
const musicPlaying = ref('')
const playbackError = ref('')
audio.value.addEventListener('canplay', () => {
  musicLoading.value = false
})
audio.value.addEventListener('waiting', () => {
  if (musicPlaying.value) musicLoading.value = true
})
audio.value.addEventListener('ended', () => {
  musicEnded.value = true
  musicLoading.value = false
})
audio.value.addEventListener('error', () => {
  if (musicPlaying.value) playbackError.value = musicPlaying.value
  musicPlaying.value = ''
  musicLoading.value = false
  musicEnded.value = true
})
async function playAudio(musicSrc: string): Promise<void> {
  if (!musicSrc) return
  playbackError.value = ''
  if (musicSrc === musicPlaying.value && !musicEnded.value) {
    audio.value.pause()
    musicPlaying.value = ''
    musicLoading.value = false
    musicEnded.value = true
    return
  }
  audio.value.src = musicSrc
  musicPlaying.value = musicSrc
  musicLoading.value = true
  musicEnded.value = false
  try {
    await audio.value.play()
    if (musicPlaying.value === musicSrc) musicLoading.value = false
  } catch {
    if (musicPlaying.value !== musicSrc) return
    playbackError.value = musicSrc
    musicPlaying.value = ''
    musicLoading.value = false
    musicEnded.value = true
  }
}
function stopAudio(): void {
  audio.value.pause()
  musicPlaying.value = ''
  musicLoading.value = false
  musicEnded.value = true
  playbackError.value = ''
}
watch(open, (newv) => {
  if (!newv) {
    keyword.value = ''
    stopAudio()
  }
})
onBeforeUnmount(stopAudio)
</script>
<style lang="postcss" scoped>
.music-preview-button {
  @apply w-8 h-8 flex-shrink-0 flex items-center justify-center rounded-full bg-white border border-accent-color-300 text-textaccent shadow-none opacity-100 hover:bg-accent-color-100;
}
.music-preview-button[aria-pressed='true'] {
  @apply bg-accent-color-100 text-accent-color-800 border-accent-color-600;
}
</style>
