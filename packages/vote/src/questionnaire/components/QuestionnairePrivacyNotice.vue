<template>
  <button
    type="button"
    class="bg-transparent text-textmuted text-xs px-1 py-0.5 underline shadow-none opacity-100 hover:bg-accent-color-100 hover:text-accent-color-700"
    @click="open = true"
  >
    数据用途与隐私说明
  </button>
  <VoteMessageBox v-model:open="open" title="问卷数据用途与个人信息保护说明">
    <div class="space-y-3 p-2 text-sm leading-relaxed">
      <p>本问卷用于本届中文东方人气投票的统计分析，帮助了解东方社群的参与情况和意见。</p>
      <p>
        公开的问卷结果不关联投票者的账号、手机号、邮箱等身份信息。选择题以统计结果展示，填空题的回答内容可能作为文字结果展示。
      </p>
      <p>请勿在自由填写题中填写真实姓名、联系方式、账号或其他可识别个人身份的信息。</p>
    </div>
    <template #footer>
      <div class="flex justify-end p-1">
        <button type="button" class="px-4 py-1" @click="open = false">关闭</button>
      </div>
    </template>
  </VoteMessageBox>
</template>

<script lang="ts" setup>
import { ref } from 'vue'
import VoteMessageBox from '@/common/components/VoteMessageBox.vue'

const open = ref(false)
</script>
