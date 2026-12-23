import { type Ref, computed, onScopeDispose, watch } from 'vue'
import type { Router } from 'vue-router'

export function useQuestionnaireNavigation(router: Router, questionnaireId: Ref<number>, questionCount: Ref<number>) {
  const history = router.options.history
  const route = router.currentRoute
  const questionNum = computed(() => {
    const number = route.value.query.number
    const index = Number(Array.isArray(number) ? number[0] : number)
    return Number.isInteger(index) ? Math.max(0, Math.min(index, questionCount.value - 1)) : 0
  })

  function location(id: number, index: number) {
    const query = { ...route.value.query }
    delete query.bigQuestionnaire
    delete query.smallQuestionnaire
    return { path: '/questionnaire', query: { ...query, questionnaireId: id, number: index } }
  }

  let cancelRewind: (() => void) | undefined
  onScopeDispose(() => cancelRewind?.())

  // questionDepth 记录当前历史条目之前已有几道题，刷新后仍可读取。
  // 例如从第 3 题跳到第 8 题时，先把新条目替换为第 4 题，再依次追加第 5～8 题。
  // 直接写入 RouterHistory 可以跳过中间题目的渲染，之后按浏览器返回就会到第 7 题。
  watch(
    [route, questionCount],
    ([current, count]) => {
      if (current.path !== '/questionnaire' || !count) return
      const index = questionNum.value
      const depth = history.state.questionDepth
      if (typeof depth === 'number' && depth > index) {
        // 条件题消失后，旧的前进记录可能超出当前可见范围。
        goToQuestion(questionnaireId.value, index)
        return
      }
      if (depth === index) return

      const start = typeof depth === 'number' ? depth : 0
      const back = history.state.back
      const directEntry = depth == null && (typeof back !== 'string' || router.resolve(back).path !== '/')
      // 直接打开问卷链接时，先为第一题补上首页。正常进入则复用原首页及其查询参数。
      if (directEntry) history.replace('/')
      for (let i = start; i <= index; i++) {
        const path = i === index ? current.fullPath : router.resolve(location(questionnaireId.value, i)).fullPath
        if (i === start && !directEntry) history.replace(path, { questionDepth: i })
        else history.push(path, { questionDepth: i })
      }
    },
    { immediate: true }
  )

  function previousQuestion() {
    if (questionNum.value > 0 && !cancelRewind) router.back()
  }

  function goToQuestion(id: number, index: number) {
    if (cancelRewind || index < 0) return
    const depth = history.state.questionDepth
    if (typeof depth !== 'number') return
    const samePaper = id === questionnaireId.value
    if (samePaper && index === depth) return

    // keep 是可以保留的题目记录数，不含首页。切换问卷时只保留首页。
    // 例如从第 8 题跳到第 4 题，保留前 3 题，浏览器需要回退 5 步到第 3 题。
    const keep = samePaper ? Math.min(index, depth + 1) : 0
    const target = { ...location(id, index), state: { questionDepth: keep } }
    const rewind = depth + 1 - keep
    if (!rewind) {
      void router.push(target)
      return
    }
    // router.go 异步回退，先注册一次性路由守卫，在 Vue Router 显示中间页之前拦截这次导航。
    // 上例中，浏览器退到第 3 题后，守卫返回第 4 题的地址。路由会新增第 4 题记录，
    // 清除原来的第 4～8 题前进记录，页面则从第 8 题直接切到第 4 题。
    cancelRewind = router.beforeEach((to) => {
      // 先注销守卫，避免再次拦截重定向。若落点与预期不符，放行原导航。
      cancelRewind?.()
      cancelRewind = undefined
      if (keep === 0 ? to.path === '/' : to.path === '/questionnaire' && history.state.questionDepth === keep - 1) {
        return target
      }
    })
    router.go(-rewind)
  }

  return { questionNum, previousQuestion, goToQuestion }
}
