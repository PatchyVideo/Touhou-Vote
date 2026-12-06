import type { Router } from 'vue-router'
import { popConfirmText } from '@/common/lib/popMessage'
import {
  isQuestionnaireSavedAllDoneV2,
  questionnaireSavedCompletionV2,
  structureError,
} from '@/questionnaire/lib/questionnaireStateV2'

let promptOpen = false

async function promptQuestionnaire(router: Router): Promise<void> {
  if (promptOpen) return
  promptOpen = true
  try {
    const confirmed = await popConfirmText(
      '正式提交投票前，请先完成并提交必填问卷和至少一份选填问卷。您已选择的投票内容将保存在本地。',
      '前往问卷',
      '继续编辑'
    )
    if (confirmed) await router.push({ path: '/', query: { tab: 0, openList: 'questionnaire', open: 1 } })
  } finally {
    promptOpen = false
  }
}

// 已核对且未达标时在发送投票请求前拦截；无法确认时交由后端权威校验。
export function ensureVoteQuestionnaire(router: Router): boolean {
  if (structureError.value || !questionnaireSavedCompletionV2.value.known || isQuestionnaireSavedAllDoneV2.value)
    return true
  void promptQuestionnaire(router)
  return false
}

// 后端拒绝时复用同一引导，覆盖服务端状态变化及前端读取失败等情况。
export function handleQuestionnaireGateError(
  error: { graphQLErrors?: readonly { extensions?: Record<string, unknown> }[] } | null | undefined,
  router: Router
): boolean {
  if (error?.graphQLErrors?.some((item) => item.extensions?.error_kind === 'QUESTIONNAIRE_NOT_COMPLETED')) {
    void promptQuestionnaire(router)
    return true
  }
  return false
}
