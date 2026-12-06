import assert from 'node:assert/strict'
import test from 'node:test'
import type { Router } from 'vue-router'
import { ensureVoteQuestionnaire, handleQuestionnaireGateError } from '../voteGateError'
import { confirmMessages } from '../popMessage'
import * as state from '@/questionnaire/lib/questionnaireStateV2'

function storage() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    },
    removeItem: (key: string) => {
      values.delete(key)
    },
  }
}

test('vote submission requires saved eligibility and offers a cancellable route to the questionnaire overview', async () => {
  Object.assign(globalThis, { localStorage: storage(), sessionStorage: storage() })
  state.clearQuestionnaireV2LocalData()
  confirmMessages.value = []
  const tree = {
    questionnaires: [1, 2].map((id) => ({
      id,
      key: String(id),
      title: String(id),
      introduction: '',
      category: id === 1 ? 'main' : 'extra',
      required: id === 1,
      order: id,
      questionGroups: [
        {
          id: id * 10,
          order: 1,
          hiddenByDefault: false,
          questions: [{ id: id * 100, type: 'Input', content: '题干', introduction: '', options: [] }],
        },
      ],
    })),
  }
  const original = globalThis.fetch
  globalThis.fetch = async () => Response.json(tree)
  const navigations: unknown[] = []
  const router = {
    push: async (location: unknown) => {
      navigations.push(location)
    },
  } as unknown as Router
  async function respond(confirm: boolean) {
    const prompt = confirmMessages.value[0]
    assert.ok(prompt)
    assert.equal(prompt.confirmText, '前往问卷')
    assert.equal(prompt.cancelText, '继续编辑')
    confirmMessages.value = []
    if (confirm) prompt.onConfirm?.()
    else prompt.onCancel?.()
    await new Promise((resolve) => setImmediate(resolve))
  }
  try {
    await state.loadQuestionnaireStructure(true)
    // Unknown saved eligibility must be decided by the server, not inferred from local drafts.
    assert.equal(ensureVoteQuestionnaire(router), true)
    assert.equal(confirmMessages.value.length, 0)

    const empty = state.preparePaperSubmission()
    assert.ok(empty)
    state.markPaperSubmitted(empty)
    state.setInput(1, 10, '必填已答')
    state.setInput(2, 20, '选填已答')
    assert.equal(state.isQuestionnaireAllDoneV2.value, true)
    assert.equal(state.isQuestionnaireSavedAllDoneV2.value, false)
    assert.equal(ensureVoteQuestionnaire(router), false)
    assert.equal(ensureVoteQuestionnaire(router), false)
    assert.equal(confirmMessages.value.length, 1)
    await respond(false)
    assert.equal(navigations.length, 0)

    assert.equal(ensureVoteQuestionnaire(router), false)
    await respond(true)
    assert.deepEqual(navigations, [{ path: '/', query: { tab: 0, openList: 'questionnaire', open: 1 } }])

    const completed = state.preparePaperSubmission()
    assert.ok(completed)
    state.markPaperSubmitted(completed)
    assert.equal(ensureVoteQuestionnaire(router), true)
    assert.equal(confirmMessages.value.length, 0)

    // A server-side denial still opens the same guide even if local saved status was eligible.
    assert.equal(
      handleQuestionnaireGateError({ graphQLErrors: [{ extensions: { error_kind: 'OTHER' } }] }, router),
      false
    )
    assert.equal(
      handleQuestionnaireGateError(
        { graphQLErrors: [{ extensions: { error_kind: 'QUESTIONNAIRE_NOT_COMPLETED' } }] },
        router
      ),
      true
    )
    await respond(true)
    assert.equal(navigations.length, 2)
  } finally {
    globalThis.fetch = original
  }
})
