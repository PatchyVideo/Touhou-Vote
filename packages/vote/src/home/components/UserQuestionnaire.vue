<template>
  <div class="overflow-auto max-h-[calc(100vh-44px)]">
    <!-- Main Content -->
    <div class="w-full p-3 space-y-2">
      <p v-if="isQuestionnaireSavedAllDoneV2">已提交的问卷满足投票要求，可以参与投票。</p>
      <p v-else-if="isQuestionnaireAllDoneV2">草稿已满足填写要求，请提交后参与投票。</p>
      <p v-else>请完成必填问卷，并至少提交一份选填问卷。</p>
      <div v-for="category in ['main', 'extra']" :key="category">
        <div v-if="questionnairesByCategory[category] && questionnairesByCategory[category].length">
          <div class="flex flex-nowrap items-end border-b-1 border-gray-700 space-x-2">
            <h2 class="text-base font-bold whitespace-nowrap">{{ categoryDisplay[category]?.name }}</h2>
            <span class="text-sm truncate">{{ categoryDisplay[category]?.desc }}</span>
          </div>
          <div
            v-for="questionnaire in questionnairesByCategory[category]"
            :key="questionnaire.id"
            class="baseBoxRoundedShadow flex w-full p-0.5 mt-2"
            @click="gotoQuestionnaire(questionnaire.id)"
          >
            <div class="w-1/3 p-0.5 overflow-hidden rounded-xl">
              <div class="w-full aspect-1/1">
                <img
                  v-if="questionnaireDisplayByKey[questionnaire.key]?.image"
                  :src="questionnaireDisplayByKey[questionnaire.key]?.image ?? ''"
                  class="object-cover"
                />
              </div>
            </div>
            <div class="w-2/3 p-0.5 flex flex-wrap content-between">
              <div class="w-full space-y-0.5">
                <div class="w-full flex items-center space-x-2">
                  <div class="text-xl truncate">
                    {{ questionnaire.title }}
                  </div>
                  <CompleteTag :state="questionnaireSubmissionState(questionnaire.id)" />
                </div>
                <span>{{ questionnaire.introduction }}</span>
              </div>
              <div class="w-full text-right">
                <button class="px-2 py-0.5 text-sm xl:px-3 xl:py-2">
                  {{
                    questionnaireSubmissionState(questionnaire.id) === 'submitted'
                      ? '修改问卷'
                      : questionnaireSubmissionState(questionnaire.id) === 'not-started'
                      ? '开始填写'
                      : '继续填写'
                  }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import {
  isQuestionnaireAllDoneV2,
  isQuestionnaireSavedAllDoneV2,
  questionnaireSubmissionState,
  questionnaires,
} from '@/questionnaire/lib/questionnaireStateV2'
import { categoryDisplay, questionnaireDisplayByKey } from '@/home/lib/questionnaireNameById'
import CompleteTag from '@/home/components/CompleteTag.vue'

const router = useRouter()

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

function gotoQuestionnaire(questionnaireId: number): void {
  router.push({
    path: '/questionnaire',
    query: { questionnaireId },
  })
}
</script>
