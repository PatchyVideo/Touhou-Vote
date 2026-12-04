<template>
  <div class="page"></div>
  <div class="flex flex-col gap-4">
    <div v-if="isQuestionnaireSavedAllDoneV2" class="text-lg">已提交的问卷满足投票要求，可以参与投票。</div>
    <div v-else-if="isQuestionnaireAllDoneV2" class="text-lg">
      当前草稿已满足填写要求，请提交保存后再参与投票。您也可以继续填写其他问卷。
    </div>
    <div v-else class="text-lg">开始投票前，请完成必填问卷，并至少完成一份选填问卷。</div>
    <div v-for="category in ['main', 'extra']" :key="category">
      <template v-if="questionnairesByCategory[category] && questionnairesByCategory[category].length">
        <div class="flex flex-nowrap items-end gap-2">
          <h2 class="text-xl">{{ categoryDisplay[category]?.name }}</h2>
          <span>{{ categoryDisplay[category]?.desc }}</span>
        </div>
        <div class="flex flex-wrap gap-3 mt-1">
          <RouterLink
            v-for="questionnaire in questionnairesByCategory[category]"
            :key="questionnaire.id"
            class="flex flex-row items-center gap-1 px-4 py-2 rounded-xl border-2 cursor-pointer border-accent-color-300 hover:shadow hover:border-accent-color-600 transition-all ease-in-out"
            :to="{ path: '/questionnaire', query: { questionnaireId: questionnaire.id } }"
          >
            <img
              v-if="questionnaireDisplayByKey[questionnaire.key]?.image"
              class="w-32 h-32 object-cover"
              :src="questionnaireDisplayByKey[questionnaire.key]?.image ?? ''"
            />
            <div>
              <CompleteTag :state="questionnaireSubmissionState(questionnaire.id)" />
              <h3 class="text-2xl max-w-17ch">
                {{ questionnaire.title }}
              </h3>
              <span>{{ questionnaire.introduction }}</span>
            </div>
          </RouterLink>
        </div>
      </template>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import {
  isQuestionnaireAllDoneV2,
  isQuestionnaireSavedAllDoneV2,
  questionnaireSubmissionState,
  questionnaires,
} from '@/questionnaire/lib/questionnaireStateV2'
import { categoryDisplay, questionnaireDisplayByKey } from '@/home/lib/questionnaireNameById'
import { username } from '../lib/user'
import { setSiteTitle } from '@/common/lib/setSiteTitle'
import CompleteTag from '@/home/components/CompleteTag.vue'

setSiteTitle(String(username.value))

const questionnairesByCategory = computed(() => {
  const result: Record<string, typeof questionnaires.value> = {}
  for (const q of questionnaires.value) {
    if (!result[q.category]) result[q.category] = []
    result[q.category].push(q)
  }
  // Sort by order within each category
  for (const cat of Object.keys(result)) {
    result[cat] = result[cat].slice().sort((a, b) => a.order - b.order)
  }
  return result
})
</script>
