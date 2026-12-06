<template>
  <div class="page"></div>
  <QuestionnaireOverview />
</template>

<script lang="ts" setup>
import QuestionnaireOverview from '@/home/components/QuestionnaireOverview.vue'
import { username } from '../lib/user'
import { setSiteTitle } from '@/common/lib/setSiteTitle'

setSiteTitle(String(username.value))
</script>
