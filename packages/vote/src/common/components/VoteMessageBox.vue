<template>
  <Teleport to="body">
    <transition name="messageBox">
      <div
        v-if="open"
        ref="dialog"
        role="dialog"
        :aria-modal="isTopmost"
        :aria-label="title || '提示'"
        :style="{ zIndex: maskZIndex + 1 }"
        class="message-dialog baseBoxRoundedShadow fixed inset-0 m-auto p-2 border border-accent-color-300 w-19/20 max-w-70ch flex flex-col"
        tabindex="-1"
      >
        <div class="flex flex-shrink-0 justify-between items-center">
          <div class="text-lg truncate">{{ props.title }}</div>
          <button
            type="button"
            aria-label="关闭弹窗"
            class="flex-shrink-0 bg-transparent text-textaccent shadow-none opacity-100 hover:bg-accent-color-100"
            @click="close()"
          >
            <icon-uil-times class="w-8 h-8" />
          </button>
        </div>
        <div class="min-h-0 overflow-y-auto">
          <slot></slot>
        </div>
        <div v-if="$slots.footer || closeButton" class="flex-shrink-0">
          <slot name="footer"></slot>
          <div v-if="closeButton" class="flex justify-center">
            <button type="button" class="px-4 py-1" @click="close">确定</button>
          </div>
        </div>
      </div>
    </transition>
    <Mask v-model:open="open" :z-index="maskZIndex" />
  </Teleport>
</template>

<script lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

// A submission error may open a message on top of the confirmation dialog.
const dialogStack = ref<symbol[]>([])
let previousOverflow = ''
</script>

<script lang="ts" setup>
import { useEventListener, useVModel } from '@vueuse/core'
import Mask from '@/common/components/Mask.vue'

const props = withDefaults(
  defineProps<{
    open?: boolean
    title?: string
    closeButton?: boolean
  }>(),
  {
    open: false,
    title: '',
    closeButton: false,
  }
)

const emit = defineEmits<{
  (event: 'update:open', value: boolean): void
}>()

const open = useVModel(props, 'open', emit)
const dialog = ref<HTMLElement | null>(null)
const id = Symbol()
const isTopmost = computed(() => dialogStack.value[dialogStack.value.length - 1] === id)
const maskZIndex = computed(() => 60 + Math.max(0, dialogStack.value.indexOf(id)) * 2)
let previousFocus: HTMLElement | null = null

function releaseDialog(): void {
  const index = dialogStack.value.indexOf(id)
  if (index < 0) return
  const wasTopmost = isTopmost.value
  dialogStack.value.splice(index, 1)
  if (!dialogStack.value.length) document.body.style.overflow = previousOverflow
  if (wasTopmost && previousFocus?.isConnected) previousFocus.focus()
}

watch(
  open,
  async (visible) => {
    if (!visible) {
      releaseDialog()
      return
    }
    if (!dialogStack.value.length) previousOverflow = document.body.style.overflow
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialogStack.value.push(id)
    document.body.style.overflow = 'hidden'
    await nextTick()
    if (isTopmost.value && !dialog.value?.contains(document.activeElement)) dialog.value?.focus()
  },
  { immediate: true }
)

function close(): void {
  open.value = false
}

useEventListener(document, 'keydown', (event) => {
  if (event.key === 'Escape' && isTopmost.value) {
    event.preventDefault()
    event.stopImmediatePropagation()
    close()
  }
})

onBeforeUnmount(releaseDialog)
</script>

<style lang="postcss" scoped>
.message-dialog {
  height: fit-content;
  max-height: calc(100vh - 1rem);
  max-height: calc(100dvh - 1rem);
}

.messageBox-enter-active,
.messageBox-leave-active {
  @apply transition-all duration-200;
}

.messageBox-enter-from,
.messageBox-leave-to {
  @apply opacity-0;
}
</style>
