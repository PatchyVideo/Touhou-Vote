<template>
  <Teleport to="body">
    <transition name="candidate-dialog">
      <div
        v-if="open"
        ref="dialog"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        tabindex="-1"
        class="baseBoxRoundedShadow fixed top-1/10 left-0 right-0 h-4/5 flex flex-col p-3 z-51 space-y-2 w-[calc(100%-1rem)] mx-auto max-w-[1440px] md:w-[92vw] md:top-[6vh] md:h-[88vh] text-sm md:text-base xl:text-lg"
      >
        <div class="flex justify-between items-center border-b">
          <div>{{ title }}</div>
          <button type="button" class="candidate-close-button" aria-label="关闭选择框" @click="emit('close')">
            <icon-uil-times />
          </button>
        </div>
        <slot />
      </div>
    </transition>
    <Mask :open="open" />
  </Teleport>
</template>

<script lang="ts" setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useEventListener } from '@vueuse/core'
import Mask from './Mask.vue'

const props = defineProps<{ open: boolean; title: string }>()
const emit = defineEmits<{ (event: 'close'): void }>()
const dialog = ref<HTMLElement | null>(null)
let previousFocus: HTMLElement | null = null
let previousOverflow: string | undefined

function release(): void {
  if (previousOverflow === undefined) return
  document.body.style.overflow = previousOverflow
  previousOverflow = undefined
  if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true })
  previousFocus = null
}

watch(
  () => props.open,
  async (visible) => {
    if (!visible) {
      release()
      return
    }
    previousOverflow = document.body.style.overflow
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    document.body.style.overflow = 'hidden'
    await nextTick()
    if (props.open) dialog.value?.focus({ preventScroll: true })
  },
  { immediate: true }
)

useEventListener(document, 'keydown', (event) => {
  if (!props.open || !dialog.value || document.querySelector('.message-dialog[aria-modal="true"]')) return
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopImmediatePropagation()
    emit('close')
    return
  }
  if (event.key !== 'Tab') return
  const focusable = Array.from(
    dialog.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex="0"]'
    )
  ).filter((element) => element.getClientRects().length && element.closest('[aria-hidden="true"]') === null)
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (!first || !last) {
    event.preventDefault()
    return
  }
  if (!dialog.value.contains(document.activeElement) || document.activeElement === dialog.value) {
    event.preventDefault()
    ;(event.shiftKey ? last : first).focus()
  } else if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
})

onBeforeUnmount(release)
</script>

<style scoped lang="postcss">
.candidate-close-button {
  @apply w-8 h-8 flex items-center justify-center bg-transparent text-textaccent shadow-none opacity-100 hover:bg-accent-color-100;
}
.candidate-dialog-enter-active,
.candidate-dialog-leave-active {
  transition: opacity 0.15s ease;
}
.candidate-dialog-enter-from,
.candidate-dialog-leave-to {
  opacity: 0;
}
</style>
