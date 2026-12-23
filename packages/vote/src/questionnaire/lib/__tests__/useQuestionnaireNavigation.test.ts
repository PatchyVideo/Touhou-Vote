import assert from 'node:assert/strict'
import test from 'node:test'
import { computed, effectScope, ref } from 'vue'
import { type HistoryState, createMemoryHistory, createRouter } from 'vue-router'
import { useQuestionnaireNavigation } from '../useQuestionnaireNavigation'

// Vue Router 4.1 的内存历史不保存 state，补上浏览器随记录保存、恢复 state 的行为。
function createHistory() {
  const history = createMemoryHistory()
  const states: HistoryState[] = [{}]
  let cursor = 0
  const { push, replace, go } = history
  Object.defineProperty(history, 'state', { get: () => states[cursor] })
  history.push = (path, state) => {
    states.splice(++cursor, Infinity, { back: history.location, ...state })
    push(path)
  }
  history.replace = (path, state) => {
    states[cursor] = { ...states[cursor], ...state }
    replace(path)
  }
  history.go = (delta) => {
    if (cursor + delta < 0 || cursor + delta >= states.length) return
    cursor += delta
    go.call(history, delta)
  }
  return history
}

const home = '/?openList=questionnaire&open=1'
const question = (n: number, id = 1) => `/questionnaire?questionnaireId=${id}&number=${n - 1}`

async function setup(start: number, direct = false) {
  const history = createHistory()
  const routes = ['/', '/questionnaire'].map((path) => ({ path, component: {} }))
  const router = createRouter({ history, routes })
  if (!direct) await router.push(home)
  await router.push(question(start))

  const id = computed(() => Number(router.currentRoute.value.query.questionnaireId))
  let scope = effectScope()
  const mount = (count: number) => scope.run(() => useQuestionnaireNavigation(router, id, ref(count)))!
  let navigation = mount(10)

  // 连续执行同一操作，每一步都核对路由和浏览器地址。
  type Step = number | string
  async function check(action: () => void, ...steps: Step[]) {
    for (const step of steps) {
      action()
      await new Promise((resolve) => setImmediate(resolve))
      const expected = typeof step === 'number' ? question(step) : step
      assert.equal(router.currentRoute.value.fullPath, expected)
      assert.equal(history.location, expected)
    }
  }
  return {
    back: (...steps: Step[]) => check(router.back, ...steps),
    forward: (...steps: Step[]) => check(router.forward, ...steps),
    previous: (...steps: number[]) => check(navigation.previousQuestion, ...steps),
    jump: (n: number, paper = 1) => check(() => navigation.goToQuestion(paper, n - 1), question(n, paper)),
    async reload(count = 10) {
      scope.stop()
      scope = effectScope()
      navigation = mount(count)
      await new Promise((resolve) => setImmediate(resolve))
    },
  }
}

test('上一题后再返回不会回到后一题，前进可以恢复题序', async () => {
  const page = await setup(1)
  await page.jump(2)
  await page.jump(3)
  await page.previous(2)
  await page.back(1)
  await page.previous(1)
  await page.forward(2, 3)
})

test('续填后跳题，刷新保留新题序，反向跳题清除旧前进记录', async () => {
  const page = await setup(5)
  await page.back(4, 3)
  await page.jump(8)
  await page.back(7)
  await page.reload()
  await page.forward(8, 8)
  await page.jump(4)
  await page.forward(4)
  await page.previous(3, 2)
  await page.back(1, home)
})

test('跨问卷后只保留新问卷，第一题返回原首页', async () => {
  const page = await setup(5)
  await page.jump(3, 2)
  await page.back(question(2, 2), question(1, 2), home)
  await page.forward(question(1, 2))
})

test('直达问卷，刷新后可见题目减少，仍可逐题返回首页', async () => {
  const page = await setup(6, true)
  await page.reload(3)
  await page.forward(3)
  await page.back(2, 1, '/')
})
