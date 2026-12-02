import { ref } from 'vue'
import NProgress from 'nprogress'
import { isResultNotComputedError } from '@/lib/resultErrors'

export function useResultError() {
  const resultNotComputed = ref(false)

  function handleResultError(error: unknown) {
    NProgress.done()
    if (isResultNotComputedError(error)) {
      resultNotComputed.value = true
    } else {
      alert(error instanceof Error ? error.message : String(error))
      console.error(error)
    }
  }

  return { resultNotComputed, handleResultError }
}
