<template>
  <div class="page"></div>
  <Teleport v-if="cardEditor" :to="editorTarget || 'body'" :disabled="!editorTarget"><VoteCard /></Teleport>
  <!-- Mobile View -->
  <div v-if="screenSizes['<lg']" class="min-h-100vh flex flex-col text-sm">
    <!-- Top Nav -->
    <div class="baseBoxShadow w-full py-1 pr-3 flex items-center justify-between">
      <div v-if="!systemListIsOpen" class="pl-3 text-lg">{{ '第' + voteYear + '回 中文东方人气投票' }}</div>
      <div v-else class="flex items-center space-x-2">
        <icon-uil-angle-left-b class="w-8 h-8 cursor-pointer" @click="systemListClose()" />
        <div class="text-lg">
          {{
            systemListOpenName === 'questionnaire'
              ? '投票问卷'
              : systemListOpenName === 'vote'
              ? '人气投票'
              : 'ERROR PAGE'
          }}
        </div>
      </div>
      <img
        class="h-9 w-9 rounded-full ring-2 ring-accent-color-200 cursor-pointer"
        src="@/home/assets/DefaultAvatar.jpg"
        @click="userListOpen = true"
      />

      <!-- User List -->
      <Transition name="userList">
        <div v-if="userListOpen" class="baseBoxRoundedShadow absolute min-w-30 text-center top-6 z-51 right-0.5 p-2">
          <img
            class="absolute -top-5 right-2 h-11 w-11 rounded-full ring-2 ring-accent-color-200 cursor-pointer"
            src="@/home/assets/DefaultAvatar.jpg"
          />
          <div class="pr-15 truncate">{{ username }}</div>
          <div class="space-y-2 mt-2">
            <router-link
              to="/user/settings"
              class="block rounded-xl cursor-pointer transition transition-colors hover:bg-accent-color-100"
            >
              <div>账号设置</div>
            </router-link>
            <div
              class="rounded-xl cursor-pointer transition transition-colors hover:bg-accent-color-100"
              @click="logout()"
            >
              退出登陆
            </div>
          </div>
        </div>
      </Transition>
      <Mask v-model:open="userListOpen" click-to-close />
    </div>

    <!-- Main Content -->
    <div v-if="cardEditor" ref="editorTarget" class="baseBox flex-1" />
    <div v-else class="w-full overflow-hidden">
      <div
        class="w-2/1 flex transform-gpu transition-transform duration-300 space-x-1"
        :class="{ '-translate-x-1/2': systemListIsOpen }"
      >
        <div class="w-1/2 p-3 space-y-2">
          <div
            v-for="item in TabList"
            :key="item.type"
            class="baseBoxRoundedShadow flex w-full p-0.5"
            @click="item.buttonFunction()"
          >
            <div class="w-1/3 p-0.5 overflow-hidden rounded-xl">
              <div class="w-full aspect-1/1">
                <img :src="item.icon" class="w-full h-full object-contain" />
              </div>
            </div>
            <div class="w-2/3 p-0.5 flex flex-wrap content-between">
              <div class="w-full space-y-0.5">
                <div class="w-full flex items-center space-x-2">
                  <div class="text-xl truncate">{{ item.title }}</div>
                  <CompleteTag :state="item.state()" />
                </div>
                <div class="text-sm">{{ item.desc }}</div>
              </div>
              <div class="w-full text-right">
                <button class="px-2 py-0.5 text-sm" :class="{ buttonDisabled: item.buttonDisabled() }">
                  {{ item.buttonText() }}
                </button>
              </div>
            </div>
          </div>
          <button
            type="button"
            class="home-share-entry mobile-share-entry w-full"
            :disabled="!hasShareableVote"
            @click="openVoteCard"
          >
            <icon-uil-image-download class="w-6 h-6 flex-shrink-0" aria-hidden="true" />
            <span class="text-left flex-1 min-w-0">
              <span class="block text-base font-medium">分享我的投票</span>
              <span class="block text-xs share-description">{{
                hasShareableVote ? '将已完成的投票生成分享卡片' : '完成角色、音乐或CP任一部门后即可分享'
              }}</span>
            </span>
            <span v-if="hasShareableVote" class="share-status">可生成</span>
            <icon-uil-angle-right-b class="w-5 h-5 flex-shrink-0" aria-hidden="true" />
          </button>
          <Copyright />
        </div>
        <div class="w-1/2">
          <Component
            :is="
              systemListOpenName === 'questionnaire'
                ? UserQuestionnaire
                : systemListOpenName === 'vote'
                ? UserVote
                : UserQuestionnaire
            "
          />
        </div>
      </div>
    </div>
  </div>

  <!-- DeskTop View -->
  <div v-else class="relative h-100vh p-4">
    <!-- Skip Navigation -->
    <a
      class="z-52 absolute px-2 py-1 rounded-full bg-accent-color-700 text-white transform -translate-x-3/2 focus-visible:translate-x-0"
      href="#maincontent"
      >Skip Navigation</a
    >
    <!-- Left Nav -->
    <div
      class="flex flex-col h-full text-lg lg:text-xl xl:text-2xl transition-all ease-in-out duration-600"
      :class="dpCollapseNav ? 'w-[calc(4ch)]' : 'w-[min(calc(30vh-4rem),calc(256px+1rem))]'"
    >
      <div class="grid grid-rows-3 grid-flow-col flex-1 min-h-0" role="tablist" tabindex="0">
        <RouterLink
          v-for="(tab, index) in TabList"
          :key="tab.type"
          class="flex flex-col justify-center items-center py-4 rounded-l-xl border-r-0 border-2 transform focus-visible:-translate-x-0.5 transition-transform"
          :class="
            !cardEditor && dpActiveTab === index
              ? 'bg-white border-accent-color-600 text-accent-color-700 shadow'
              : 'bg-accent-color-100 bg-opacity-60 border-accent-color-200 cursor-pointer border-r-2'
          "
          :to="{ path: '/', query: { tab: index } }"
          role="tab"
        >
          <div class="flex items-center justify-center w-[150px] max-w-full min-h-0 aspect-square">
            <img class="w-full h-full object-contain" :src="tab.icon" />
          </div>
          <CompleteTag
            class="text-xs flex-shrink-0"
            :class="dpCollapseNav ? 'origin-center scale-90' : ''"
            :state="tab.state()"
            :compact="dpCollapseNav"
          />
          <div
            class="mx-auto text-center transition-all ease-in-out duration-600"
            :class="dpCollapseNav ? 'w-3ch' : 'w-auto'"
            v-text="tab.title"
          ></div>
        </RouterLink>
      </div>
      <button
        type="button"
        class="home-share-entry desktop-share-entry"
        :class="{ 'share-entry-active': cardEditor, 'share-entry-collapsed': dpCollapseNav }"
        :disabled="!hasShareableVote"
        :title="hasShareableVote ? '分享我的投票' : '完成角色、音乐或CP任一部门后即可分享'"
        :aria-label="hasShareableVote ? '分享我的投票' : '分享我的投票，完成任一投票部门后即可分享'"
        :aria-current="cardEditor ? 'page' : undefined"
        @click="openVoteCard"
      >
        <icon-uil-image-download class="w-5 h-5 flex-shrink-0" aria-hidden="true" />
        <span class="text-xs font-medium leading-tight text-left">
          <span class="block">{{ dpCollapseNav ? '分享' : '分享我的投票' }}</span>
          <span v-if="!dpCollapseNav && !hasShareableVote" class="block mt-0.5">投票后可分享</span>
        </span>
        <icon-uil-angle-right-b v-if="!dpCollapseNav" class="w-4 h-4 flex-shrink-0" aria-hidden="true" />
      </button>
    </div>
    <!-- Content Box -->
    <div class="absolute top-4 bottom-4 left-4 right-4 flex flex-nowrap pointer-events-none">
      <!-- Left Padding -->
      <div
        class="text-lg lg:text-xl xl:text-2xl transition-all ease-in-out duration-600"
        :class="dpCollapseNav ? 'ml-[calc(4ch)]' : 'ml-[min(calc(30vh-4rem),calc(256px+1rem))]'"
      ></div>
      <div
        class="baseBox rounded-r-xl flex-1 flex flex-col gap-4 pt-2 px-4 pb-px border-2 border-l-0 border-accent-color-300 pointer-events-auto"
      >
        <!-- Top Nav -->
        <div class="flex justify-between">
          <div class="flex-1 text-lg lg:text-xl xl:text-2xl">
            <icon-uil-align-justify
              class="align-text-bottom cursor-pointer"
              tabindex="0"
              @click="() => (dpCollapseNav = !dpCollapseNav)"
              @keydown.enter="() => (dpCollapseNav = !dpCollapseNav)"
            />
            {{ '第' + voteYear + '回 中文东方人气投票' }}
          </div>
          <div class="flex flex-nowrap" @keydown.escape="() => (userListOpen = false)">
            <img
              class="h-8 w-8 rounded-full ring-2 ring-accent-color-200 cursor-pointer"
              src="@/home/assets/DefaultAvatar.jpg"
              tabindex="0"
              @click="() => (userListOpen = true)"
              @keydown.enter="() => (userListOpen = true)"
            />
            <!-- User List -->
            <Transition name="userList">
              <div
                v-if="userListOpen"
                class="baseBoxRoundedShadow absolute min-w-30 text-center top-6 z-51 right-1 p-2"
              >
                <img
                  class="absolute -top-5 right-2 h-11 w-11 rounded-full ring-2 ring-accent-color-200 cursor-pointer"
                  src="@/home/assets/DefaultAvatar.jpg"
                />
                <div class="pr-15 truncate">{{ username }}</div>
                <div class="space-y-2 mt-2">
                  <router-link
                    to="/user/settings"
                    class="block text-black rounded-xl cursor-pointer transition transition-colors hover:bg-accent-color-100"
                  >
                    <div>账号设置</div>
                  </router-link>
                  <div
                    class="rounded-xl cursor-pointer transition transition-colors hover:bg-accent-color-100"
                    tabindex="0"
                    @click="logout()"
                    @keydown.enter="logout()"
                  >
                    退出登陆
                  </div>
                </div>
              </div>
            </Transition>
            <Mask v-model:open="userListOpen" click-to-close />
          </div>
        </div>
        <!-- Main Content -->
        <div
          id="maincontent"
          :key="dpActiveTab"
          class="flex-1 overflow-auto"
          :class="{ 'card-content-panel': cardEditor }"
        >
          <div v-if="cardEditor" ref="editorTarget" />
          <component v-else :is="TabList[dpActiveTab].component" />
        </div>
        <div v-if="cardEditor" class="card-copyright"><Copyright /></div>
        <Copyright v-else />
      </div>
    </div>
  </div>
  <VoteMessageBox v-model:open="resetTabMessageBoxOpen" title="提示" close-button>
    <div class="p-2">
      需要先完成并提交<strong>全部必填问卷</strong>和<strong>至少一份选填问卷</strong>才能开始投票哦！
    </div>
  </VoteMessageBox>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from 'vue'
import VoteCard from '@/vote-card/VoteCard.vue'
const props = defineProps<{ cardEditor?: boolean }>()
const editorTarget = ref<HTMLElement>()
import { useRoute, useRouter } from 'vue-router'
import UserQuestionnaire from '@/home/components/UserQuestionnaire.vue'
import UserVote from '@/home/components/UserVote.vue'
import VoteMessageBox from '@/common/components/VoteMessageBox.vue'
import UserQuestionnaireDp from '@/home/components/UserQuestionnaireDp.vue'
import UserVoteDp from '@/home/components/UserVoteDp.vue'
import VoteDoujinDp from '@/vote-doujin/components/VoteDoujinDp.vue'
import CompleteTag from '@/home/components/CompleteTag.vue'
import Copyright from '@/common/components/Copyright.vue'
import Mask from '@/common/components/Mask.vue'
import { screenSizes } from '@/tailwindcss'
import {
  allVoteSubmissionState,
  deleteUserData,
  doujinSubmissionState,
  username,
  voteCharacterComplete,
  voteCoupleComplete,
  voteDoujinComplete,
  voteMusicComplete,
} from '@/home/lib/user'
import {
  isQuestionnaireEligibleV2 as IsQuestionnaireAllDone,
  overallQuestionnaireSubmissionState,
} from '@/questionnaire/lib/questionnaireStateV2'
import { popConfirmText } from '@/common/lib/popMessage'
import { setSiteTitle } from '@/common/lib/setSiteTitle'
import { voteYear } from '@/common/lib/voteYear'

setSiteTitle(String(username.value))

const route = useRoute()
const router = useRouter()

const hasShareableVote = computed(
  () => voteCharacterComplete.value || voteMusicComplete.value || voteCoupleComplete.value
)
function openVoteCard(): void {
  if (hasShareableVote.value && !props.cardEditor) void router.push({ path: '/vote-card' })
}

const TabList = [
  {
    type: 'questionnaire',
    title: '填写问卷',
    icon: 'https://image.touhou.ai/i/2026/09/14/6aa7469a4fcd0.png',
    desc: '投票之前请先完成调查问卷哦',
    state: () => overallQuestionnaireSubmissionState.value,
    buttonText: () => (IsQuestionnaireAllDone.value ? '修改问卷' : '开始填写'),
    buttonDisabled: () => false,
    buttonFunction: () => systemListOpen('questionnaire'),
    component: UserQuestionnaireDp,
  },
  {
    type: 'vote',
    title: '参与投票',
    icon: 'https://image.touhou.ai/i/2026/08/25/6a8da841bd525.png',
    desc: '为您喜爱的角色/曲目/CP投上一票吧！',
    state: () => allVoteSubmissionState.value,
    buttonText: () =>
      IsQuestionnaireAllDone.value
        ? voteCharacterComplete.value && voteMusicComplete.value && voteCoupleComplete.value
          ? '修改投票'
          : '开始投票'
        : '请先填写问卷哦',
    buttonDisabled: () => !IsQuestionnaireAllDone.value,
    buttonFunction: () => IsQuestionnaireAllDone.value && systemListOpen('vote'),
    component: UserVoteDp,
  },
  {
    type: 'doujin',
    title: '作品提名',
    icon: 'https://image.touhou.ai/i/2026/11/22/6b02f47e93eae.png',
    desc: '为自己喜爱的同人作品提名！',
    state: () => doujinSubmissionState.value,
    buttonDisabled: () => !IsQuestionnaireAllDone.value,
    buttonText: () =>
      IsQuestionnaireAllDone.value ? (voteDoujinComplete.value ? '修改提名' : '前往提名') : '请先填写问卷哦',
    buttonFunction: () => IsQuestionnaireAllDone.value && gotoDoujinSystem(),
    component: VoteDoujinDp,
  },
  // {
  //   value: 'doujin',
  //   title: '查看往届数据',
  //   icon: '@/home/assets/DefaultAvatar.jpg',
  //   desc: '回顾过去的投票！',
  //   complete: () => false,
  //   buttonDisabled: () => false,
  //   buttonText: () => '查看数据',
  //   buttonFunction: () => {},
  //   component: VotePastDp,
  // },
]

/* User lists Operation */
const userListOpen = ref(false)

/* System List Operation */
const systemListIsOpen = computed<number>(() => {
  return route.query.open
    ? Array.isArray(route.query.open)
      ? Number(route.query.open[0])
      : Number(route.query.open)
    : 0
})
const systemListOpenName = computed<'questionnaire' | 'vote'>(() => {
  const listName = route.query.openList
    ? Array.isArray(route.query.openList)
      ? route.query.openList[0]
      : route.query.openList
    : 'questionnaire'
  if (listName != 'questionnaire' && listName != 'vote') return 'questionnaire'
  else return listName
})
function systemListOpen(listName: 'questionnaire' | 'vote'): void {
  const query = JSON.parse(JSON.stringify(route.query))
  query.openList = listName
  query.open = 1
  router.push({ path: route.path, query })
}
function systemListClose(): void {
  const query = JSON.parse(JSON.stringify(route.query))
  query.open = 0
  router.push({ path: route.path, query })
}
function gotoDoujinSystem(): void {
  router.push({ path: '/doujin' })
}

async function logout(): Promise<void> {
  if (await popConfirmText('您确定要退出登录吗（这将会失去所有未提交的内容）')) {
    deleteUserData()
    await router.push({ path: route.path, query: {} })
    location.reload()
  }
}

// destop exclusive
const dpActiveTab = computed<number>({
  get: () => (props.cardEditor ? 1 : Number(route.query.tab) || 0),
  set: (v) => {
    router.push({
      path: route.path,
      query: {
        ...route.query,
        tab: v,
      },
    })
  },
})
const resetTabMessageBoxOpen = ref(false)
watch(dpActiveTab, (tab) => {
  if (!props.cardEditor && !IsQuestionnaireAllDone.value && tab > 0) {
    resetTabMessageBoxOpen.value = true
    router.push({
      path: route.path,
      query: {
        ...route.query,
        tab: 0,
      },
    })
  }
})
const dpCollapseNav = ref(screenSizes['<xl'])
</script>

<style lang="postcss" scoped>
.home-share-entry {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--color-surface);
  color: var(--color-accent-600);
  border: 1px solid var(--color-accent-300);
  box-shadow: none;
  opacity: 1;
}
.home-share-entry:hover:not(:disabled),
.home-share-entry.share-entry-active {
  background: var(--color-accent-100);
  border-color: var(--color-accent-600);
}
.home-share-entry:disabled {
  opacity: 0.55;
  cursor: not-allowed;
  color: var(--color-text-muted);
}
.mobile-share-entry {
  border-radius: 10px;
  min-height: 58px;
  padding: 10px 12px;
}
.share-description {
  color: var(--color-text-muted);
}
.share-status {
  background: var(--color-accent-100);
  color: var(--color-accent-700);
  border-radius: 4px;
  padding: 2px 5px;
  font-size: 10px;
  white-space: nowrap;
}
.desktop-share-entry {
  flex-shrink: 0;
  justify-content: center;
  gap: 4px;
  min-height: 40px;
  padding: 6px 4px;
  margin-top: 8px;
  border-radius: 8px 0 0 8px;
}
.desktop-share-entry.share-entry-collapsed {
  flex-direction: column;
  gap: 2px;
  min-height: 48px;
}
.card-content-panel {
  min-height: 0;
}
.card-copyright {
  flex-shrink: 0;
}
.userList-enter-active,
.userList-leave-active {
  transition: opacity 0.2s ease;
}

.userList-enter-from,
.userList-leave-to {
  opacity: 0;
}
</style>
