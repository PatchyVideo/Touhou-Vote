<template>
  <div class="questionnaire-overview">
    <div v-if="structureLoading && !questionnaires.length" class="overview-message">正在加载问卷…</div>
    <div v-else-if="structureError && !questionnaires.length" class="overview-message">
      问卷加载失败。<button type="button" class="px-3 py-1 ml-2" @click="loadQuestionnaireStructure(true)">重试</button>
    </div>
    <template v-else-if="questionnaires.length">
      <section class="eligibility-panel" aria-labelledby="eligibility-title">
        <div class="eligibility-heading">
          <h2 id="eligibility-title">投票资格</h2>
          <span class="eligibility-status" :class="{ 'is-eligible': isQuestionnaireSavedAllDoneV2 }">
            {{ !known ? '待核对' : isQuestionnaireSavedAllDoneV2 ? '已满足' : '尚未满足' }}
          </span>
        </div>
        <div class="eligibility-criteria">
          <div class="eligibility-criterion">
            <span class="criterion-marker" :class="{ 'is-complete': requiredSatisfied }" aria-hidden="true">
              {{ requiredSatisfied ? '✓' : '○' }}
            </span>
            <div>
              <b>必填问卷</b>
              <span>{{ known ? requiredSubmitted + ' / ' + required.length + ' 份已提交' : '提交状态待核对' }}</span>
            </div>
          </div>
          <div class="eligibility-criterion">
            <span class="criterion-marker" :class="{ 'is-complete': optionalSatisfied }" aria-hidden="true">
              {{ optionalSatisfied ? '✓' : '○' }}
            </span>
            <div>
              <b>选填问卷（至少一份）</b>
              <span>{{
                known ? optionalSubmitted + ' / ' + eligibleOptional.length + ' 份已提交' : '提交状态待核对'
              }}</span>
            </div>
          </div>
        </div>
        <p class="eligibility-hint">{{ eligibilityHint }}</p>
      </section>

      <section v-for="section in sections" :key="section.key" class="questionnaire-section">
        <template v-if="section.cards.length">
          <div class="section-heading">
            <h2>{{ section.title }}</h2>
            <span>{{ section.description }}</span>
          </div>
          <div
            class="questionnaire-grid"
            :class="{ 'required-single': section.key === 'required' && section.cards.length === 1 }"
          >
            <RouterLink
              v-for="card in section.cards"
              :key="card.id"
              :to="{ path: '/questionnaire', query: card.query }"
              class="questionnaire-card"
              :class="{ 'required-card': card.required, 'submitted-card': card.saved && card.state === 'submitted' }"
            >
              <div class="card-content">
                <div class="card-heading">
                  <span v-if="card.letter" class="questionnaire-letter">{{ card.letter }}</span>
                  <span class="card-category">{{ card.required ? '必填' : '选填' }}</span>
                  <span class="questionnaire-status" :data-status="card.statusStyle">{{ card.statusText }}</span>
                </div>
                <h3>{{ card.title }}</h3>
                <p v-if="card.introduction" class="card-introduction">{{ card.introduction }}</p>
              </div>
              <div class="card-progress">
                <div class="progress-heading">
                  <span>填写进度</span>
                  <b
                    >{{ card.answered ?? '—' }} <span>/ {{ card.total ?? '—' }} 题</span></b
                  >
                </div>
                <div
                  class="progress-track"
                  role="progressbar"
                  :aria-label="card.title + '填写进度'"
                  :aria-valuenow="card.percent ?? undefined"
                  :aria-valuemin="0"
                  :aria-valuemax="100"
                >
                  <div :style="{ width: (card.percent ?? 0) + '%' }" />
                </div>
                <span class="card-action" :class="{ 'action-primary': card.actionPrimary }">{{ card.action }}</span>
              </div>
            </RouterLink>
          </div>
        </template>
      </section>
    </template>
    <div v-else class="overview-message">暂无可填写的问卷。</div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import {
  getRuntime,
  isQuestionnaireAllDoneV2,
  isQuestionnaireSavedAllDoneV2,
  loadQuestionnaireStructure,
  questionnaireSavedCompletionV2,
  questionnaireSubmissionState,
  questionnaires,
  structureError,
  structureLoading,
} from '@/questionnaire/lib/questionnaireStateV2'

const known = computed(() => questionnaireSavedCompletionV2.value.known)
const required = computed(() => questionnaires.value.filter((questionnaire) => questionnaire.required))
const eligibleOptional = computed(() =>
  questionnaires.value.filter((questionnaire) => !questionnaire.required && questionnaire.category === 'extra')
)
const savedIds = computed(() => questionnaireSavedCompletionV2.value.completed)
const requiredSubmitted = computed(
  () => required.value.filter((questionnaire) => savedIds.value.has(questionnaire.id)).length
)
const optionalSubmitted = computed(
  () => eligibleOptional.value.filter((questionnaire) => savedIds.value.has(questionnaire.id)).length
)
const requiredSatisfied = computed(
  () => known.value && required.value.length > 0 && requiredSubmitted.value === required.value.length
)
const optionalSatisfied = computed(() => known.value && optionalSubmitted.value > 0)

const eligibilityHint = computed(() => {
  if (!known.value) return '已提交状态暂未核对，请以实际提交结果为准。'
  if (isQuestionnaireSavedAllDoneV2.value) return '已满足投票要求，可以参与投票，也可以继续填写其他问卷。'
  if (isQuestionnaireAllDoneV2.value) return '草稿已达到填写要求，请提交问卷后参与投票。'
  if (requiredSatisfied.value) return '还需提交任意一份选填问卷，即可参与投票。'
  if (optionalSatisfied.value) return '还需提交必填问卷，即可参与投票。'
  return '请提交必填问卷，并至少提交一份选填问卷。'
})

const cards = computed(() =>
  questionnaires.value
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((questionnaire) => {
      const runtime = getRuntime(questionnaire.id)
      const state = questionnaireSubmissionState(questionnaire.id)
      const saved = savedIds.value.has(questionnaire.id)
      const done = runtime?.done ?? false
      const titleMatch = questionnaire.title.match(/^([A-Z])\.\s*(.+)$/)
      const query: { questionnaireId: number; number?: number } = { questionnaireId: questionnaire.id }
      let statusText = '未开始'
      let statusStyle = 'idle'
      let action = '开始填写'
      let actionPrimary = false

      if (state === 'unknown') {
        statusText = '待核对'
        action = runtime?.answeredCount ? '继续填写' : '开始填写'
        actionPrimary = !!runtime?.answeredCount
      } else if (state === 'submitted' && saved) {
        statusText = '已提交'
        statusStyle = 'submitted'
        action = '修改问卷'
      } else if (state === 'changed') {
        statusText = done ? '有新变动' : '修改中'
        statusStyle = 'draft'
        action = done ? '前往提交' : '继续填写'
        actionPrimary = true
      } else if (done) {
        statusText = '待提交'
        statusStyle = 'draft'
        action = '前往提交'
        actionPrimary = true
      } else if (state === 'draft' || state === 'submitted' || runtime?.answeredCount) {
        statusText = state === 'submitted' ? '需补填' : '填写中'
        statusStyle = 'draft'
        action = '继续填写'
        actionPrimary = true
      }

      if (runtime && action !== '修改问卷' && runtime.visibleGroups.length) {
        const firstUnanswered = runtime.visibleGroups.findIndex((group) => !group.done)
        query.number = firstUnanswered >= 0 ? firstUnanswered : runtime.visibleGroups.length - 1
      }

      return {
        ...questionnaire,
        title: titleMatch?.[2] ?? questionnaire.title,
        letter: titleMatch?.[1] ?? '',
        state,
        saved,
        answered: runtime?.answeredCount,
        total: runtime?.questionCount,
        percent: runtime?.questionCount ? Math.round((100 * runtime.answeredCount) / runtime.questionCount) : undefined,
        statusText,
        statusStyle,
        action,
        actionPrimary,
        query,
      }
    })
)

const sections = computed(() => [
  {
    key: 'required',
    title: '必填问卷',
    description: '需全部提交',
    cards: cards.value.filter((card) => card.required),
  },
  {
    key: 'optional',
    title: '选填问卷',
    description: '至少提交一份，可继续填写其他问卷',
    cards: cards.value.filter((card) => !card.required),
  },
])
</script>

<style scoped>
.questionnaire-overview {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: 1.125rem;
  width: 100%;
  min-width: 0;
}

.overview-message {
  padding: 1rem;
  text-align: center;
  color: var(--color-text-muted);
}

.eligibility-panel {
  border: 1px solid var(--color-accent-300);
  border-left: 4px solid var(--color-accent-600);
  border-radius: 0.75rem;
  background: var(--color-surface);
  padding: 0.875rem 1rem;
}

.eligibility-heading,
.section-heading,
.progress-heading,
.card-heading {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.eligibility-heading,
.progress-heading {
  justify-content: space-between;
}

.eligibility-heading h2 {
  font-size: 1rem;
  font-weight: 700;
}

.eligibility-status,
.questionnaire-status {
  padding: 0.125rem 0.45rem;
  border: 1px solid #e8d3a9;
  border-radius: 0.3rem;
  font-size: 0.75rem;
  line-height: 1.2rem;
  color: #946018;
  background: #fff5e3;
  white-space: nowrap;
}

.eligibility-status.is-eligible,
.questionnaire-status[data-status='submitted'] {
  color: #357259;
  border-color: #c8e0cd;
  background: #eaf5ed;
}

.eligibility-criteria {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
  margin: 0.65rem 0;
}

.eligibility-criterion {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 0.5rem;
  border: 1px solid var(--color-divider);
  border-radius: 0.45rem;
  padding: 0.5rem 0.65rem;
  font-size: 0.875rem;
}

.eligibility-criterion b,
.eligibility-criterion span:not(.criterion-marker) {
  display: block;
}

.eligibility-criterion span:not(.criterion-marker),
.eligibility-hint {
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

.criterion-marker {
  display: grid;
  place-items: center;
  flex: 0 0 1.5rem;
  height: 1.5rem;
  border: 1px solid var(--color-accent-300);
  border-radius: 50%;
  color: var(--color-text-muted);
}

.criterion-marker.is-complete {
  color: white;
  background: #357259;
  border-color: #357259;
}

.section-heading {
  flex-wrap: wrap;
  align-items: baseline;
  margin-bottom: 0.5rem;
}

.section-heading h2 {
  font-size: 1.125rem;
  font-weight: 700;
}

.section-heading span {
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

.questionnaire-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: 0.75rem;
  align-items: stretch;
}

.questionnaire-card {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  padding: 0.875rem 1rem;
  border: 1px solid var(--color-divider);
  border-radius: 0.75rem;
  background: var(--color-surface);
  color: var(--color-text);
  transition: border-color 160ms ease, box-shadow 160ms ease;
}

.questionnaire-card.required-card {
  border-color: var(--color-accent-400);
}

.questionnaire-card:hover,
.questionnaire-card:focus-visible {
  border-color: var(--color-accent-600);
  color: var(--color-text);
  box-shadow: 0 4px 12px -8px var(--color-accent-800);
}

.questionnaire-card:focus-visible {
  outline: 2px solid var(--color-accent-500);
  outline-offset: 2px;
}

.card-content {
  min-width: 0;
}

.questionnaire-letter {
  display: grid;
  place-items: center;
  flex: 0 0 1.65rem;
  height: 1.65rem;
  border-radius: 0.35rem;
  color: var(--color-accent-700);
  background: var(--color-accent-100);
  font-weight: 700;
}

.card-category {
  color: var(--color-text-muted);
  font-size: 0.75rem;
  white-space: nowrap;
}

.required-card .card-category {
  color: var(--color-accent-700);
  font-weight: 600;
}

.questionnaire-status {
  margin-left: auto;
}

.questionnaire-status[data-status='idle'] {
  color: var(--color-text-muted);
  background: #fbf8f7;
  border-color: var(--color-divider);
}

.card-content h3 {
  margin: 0.5rem 0 0.25rem;
  font-size: 1.125rem;
  font-weight: 700;
  line-height: 1.4;
}

.card-introduction {
  color: var(--color-text-muted);
  font-size: 0.8125rem;
  line-height: 1.55;
}

.card-progress {
  margin-top: auto;
  min-width: 0;
}

.progress-heading {
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

.progress-heading b {
  color: var(--color-text);
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
}

.progress-heading b span {
  font-size: 0.75rem;
  font-weight: 400;
  color: var(--color-text-muted);
}

.progress-track {
  height: 0.375rem;
  overflow: hidden;
  background: var(--color-accent-100);
  border-radius: 1rem;
  margin: 0.375rem 0 0.75rem;
}

.progress-track > div {
  height: 100%;
  background: var(--color-accent-600);
  border-radius: inherit;
}

.submitted-card .progress-track > div {
  background: #357259;
}

.card-action {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 2.375rem;
  padding: 0.375rem 0.75rem;
  border: 1px solid var(--color-accent-300);
  border-radius: 0.4rem;
  color: var(--color-accent-700);
  font-weight: 600;
  font-size: 0.875rem;
}

.card-action.action-primary {
  color: var(--color-on-accent);
  background: var(--color-accent-600);
  border-color: var(--color-accent-600);
}

.submitted-card .card-action {
  color: var(--color-text-muted);
  border-color: var(--color-divider);
}

@container (min-width: 40rem) {
  .required-single .questionnaire-card {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(12rem, 33%);
    gap: 1.25rem;
    align-items: center;
  }

  .required-single .card-progress {
    margin-top: 0;
  }
}

@container (max-width: 28rem) {
  .eligibility-criteria {
    grid-template-columns: 1fr;
  }

  .questionnaire-card {
    padding: 0.75rem;
  }
}
</style>
