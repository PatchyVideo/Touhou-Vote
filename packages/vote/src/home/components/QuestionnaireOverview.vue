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
        <div v-if="known" class="eligibility-criteria">
          <span class="criteria-label">已提交</span>
          <span class="criterion" :class="{ 'is-complete': requiredSatisfied }">
            必填 <b>{{ requiredSubmitted }}/{{ required.length }}</b>
            <icon-uil-check v-if="requiredSatisfied" aria-hidden="true" />
          </span>
          <span class="criterion" :class="{ 'is-complete': optionalSatisfied }">
            选填 <b>{{ optionalSubmitted }}/{{ eligibleOptional.length }}</b>
            <icon-uil-check v-if="optionalSatisfied" aria-hidden="true" />
          </span>
        </div>
        <p v-if="eligibilityHint" class="eligibility-hint">{{ eligibilityHint }}</p>
        <div class="ml-auto flex-shrink-0"><QuestionnairePrivacyNotice /></div>
      </section>

      <div class="questionnaire-sections">
        <section
          v-for="section in sections"
          v-show="section.cards.length"
          :key="section.key"
          class="questionnaire-section"
        >
          <div class="section-heading">
            <h2>{{ section.title }}</h2>
            <span v-if="section.key === 'optional'">至少提交一份</span>
          </div>
          <div class="questionnaire-grid">
            <RouterLink
              v-for="card in section.cards"
              :key="card.id"
              :to="{ path: '/questionnaire', query: card.query }"
              class="questionnaire-card rounded-xl border border-accent-color-300"
            >
              <div class="card-content">
                <h3>{{ card.title }}</h3>
                <p v-if="card.introduction" class="card-introduction">{{ card.introduction }}</p>
              </div>
              <div class="card-footer">
                <div class="card-progress">
                  <span
                    class="progress-count"
                    :aria-label="'已回答 ' + (card.answered ?? '未知') + ' 题，共 ' + (card.total ?? '未知') + ' 题'"
                  >
                    {{ card.answered ?? '—' }}/{{ card.total ?? '—' }} 题
                  </span>
                  <span
                    v-if="card.statusText !== '未开始' && card.statusText !== '填写中'"
                    class="questionnaire-status"
                    :data-status="card.statusStyle"
                  >
                    {{ card.statusText }}
                  </span>
                </div>
                <span
                  class="card-action inline-flex items-center justify-center px-2 py-0.5 text-sm lg:px-4 lg:py-2 lg:text-base rounded-md bg-accent-color-600 text-white"
                >
                  {{ card.action }}
                </span>
              </div>
            </RouterLink>
          </div>
        </section>
      </div>
    </template>
    <div v-else class="overview-message">暂无可填写的问卷。</div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import QuestionnairePrivacyNotice from '@/questionnaire/components/QuestionnairePrivacyNotice.vue'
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
  if (!known.value) return '暂未取得提交状态。'
  if (isQuestionnaireSavedAllDoneV2.value) return ''
  if (isQuestionnaireAllDoneV2.value) return '草稿已答完，请提交问卷。'
  if (requiredSatisfied.value) return '还需提交任意一份选填问卷。'
  if (optionalSatisfied.value) return '还需提交必填问卷。'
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
      const query: { questionnaireId: number; number?: number } = { questionnaireId: questionnaire.id }
      let statusText = '未开始'
      let statusStyle = 'idle'
      let action = '开始填写'

      if (state === 'unknown') {
        statusText = '待核对'
        action = runtime?.answeredCount ? '继续填写' : '开始填写'
      } else if (state === 'submitted' && saved) {
        statusText = '已提交'
        statusStyle = 'submitted'
        action = '修改问卷'
      } else if (state === 'changed') {
        statusText = done ? '有新变动' : '修改中'
        statusStyle = 'draft'
        action = done ? '前往提交' : '继续填写'
      } else if (done) {
        statusText = '待提交'
        statusStyle = 'draft'
        action = '前往提交'
      } else if (state === 'draft' || state === 'submitted' || runtime?.answeredCount) {
        statusText = state === 'submitted' ? '需补填' : '填写中'
        statusStyle = 'draft'
        action = '继续填写'
      }

      if (runtime && action !== '修改问卷' && runtime.visibleGroups.length) {
        const firstUnanswered = runtime.visibleGroups.findIndex((group) => !group.done)
        query.number = firstUnanswered >= 0 ? firstUnanswered : runtime.visibleGroups.length - 1
      }

      return {
        ...questionnaire,
        state,
        saved,
        answered: runtime?.answeredCount,
        total: runtime?.questionCount,
        statusText,
        statusStyle,
        action,
        query,
      }
    })
)

const sections = computed(() => [
  {
    key: 'required',
    title: '必填问卷',
    cards: cards.value.filter((card) => card.required),
  },
  {
    key: 'optional',
    title: '选填问卷',
    cards: cards.value.filter((card) => !card.required),
  },
])
</script>

<style scoped>
.questionnaire-overview {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
  min-width: 0;
}

.overview-message {
  padding: 1rem;
  text-align: center;
  color: var(--color-text-muted);
}

.eligibility-panel {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  padding: 0.65rem 0.85rem;
  border: 1px solid var(--color-divider);
  border-radius: 0.75rem;
  background: var(--color-surface);
  font-size: 0.8125rem;
}

.eligibility-heading,
.eligibility-criteria,
.criterion,
.section-heading {
  display: flex;
  align-items: baseline;
  gap: 0.4rem;
}

.eligibility-heading h2 {
  font-size: 0.95rem;
  font-weight: 700;
}

.eligibility-status {
  color: var(--color-text-muted);
  white-space: nowrap;
}

.eligibility-status.is-eligible,
.criterion.is-complete,
.questionnaire-status[data-status='submitted'] {
  color: #357259;
}

.eligibility-criteria {
  flex-wrap: wrap;
  gap: 0.75rem;
  color: var(--color-text-muted);
}

.criterion {
  align-items: center;
  gap: 0.25rem;
  white-space: nowrap;
}

.criterion b {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}

.eligibility-hint {
  color: var(--color-text-muted);
}

.questionnaire-sections {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.questionnaire-section {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.section-heading {
  margin-bottom: 0.5rem;
  flex-wrap: wrap;
}

.section-heading h2 {
  font-size: 1.25rem;
  font-weight: 400;
}

.section-heading span {
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

.questionnaire-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.75rem;
  flex: 1;
}

.questionnaire-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
  min-height: 8.5rem;
  gap: 0.75rem;
  padding: 0.85rem 1rem;
  background: var(--color-surface);
  color: var(--color-text);
  transition: border-color 160ms ease;
}

.questionnaire-card:hover,
.questionnaire-card:focus-visible {
  border-color: var(--color-accent-600);
  color: var(--color-text);
}

.questionnaire-card:focus-visible {
  outline: 2px solid var(--color-accent-500);
  outline-offset: 2px;
}

.card-content h3 {
  margin: 0 0 0.4rem;
  font-size: 1.25rem;
  font-weight: 400;
  line-height: 1.75rem;
}

.card-introduction {
  color: var(--color-text);
  font-size: 0.875rem;
  font-weight: 400;
  line-height: 1.25rem;
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.25rem 0.5rem;
}

.card-progress {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.75rem;
  flex-wrap: wrap;
  color: var(--color-text-muted);
}

.progress-count {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.questionnaire-status {
  color: var(--color-text-muted);
}

.questionnaire-status[data-status='draft'] {
  color: #946018;
}

.card-action {
  white-space: nowrap;
  margin-left: auto;
}

.questionnaire-card:hover .card-action,
.questionnaire-card:focus-visible .card-action {
  background: var(--color-accent-700);
}

@container (min-width: 36rem) {
  .questionnaire-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .questionnaire-card {
    min-height: 10rem;
  }
}

@container (min-width: 54rem) {
  .questionnaire-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (min-width: 1024px) {
  .questionnaire-card {
    min-height: 11rem;
  }
}

@container (min-width: 64rem) {
  .card-content h3 {
    font-size: 1.5rem;
    line-height: 2rem;
  }
}

@container (max-width: 28rem) {
  .eligibility-panel {
    gap: 0.3rem 0.65rem;
    padding: 0.55rem 0.7rem;
  }

  .eligibility-hint {
    flex-basis: 100%;
  }

  .questionnaire-card {
    gap: 0.55rem;
    padding: 0.65rem 0.75rem;
  }
}
</style>
