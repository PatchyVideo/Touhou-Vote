import { draftKeys } from '@/common/lib/voteDraft'
import { computed, ref } from 'vue'
import type { VoterFe as Voter } from '@/graphql/__generated__/graphql'
import {
  clearQuestionnaireV2LocalData,
  loadQuestionnaireStructure,
  restorePaperV2,
} from '@/questionnaire/lib/questionnaireStateV2'
import { API_PREFIX } from '@/common/lib/apiPrefix'
import { displayNickname } from './nickname'
import {
  clearVoteSubmissionStatus,
  refreshVoteSubmissionSnapshots,
  sectionsNeedingSnapshot,
  voteSubmissionState,
} from '@/common/lib/voteSubmissionStatus'
import { aggregateSubmissionState } from '@/common/lib/submissionState'
import { draftRevision } from '@/vote-card/lib/voteDraftBridge'

export function createDefaultVoter(): Voter {
  return {
    username: null,
    pfp: 'default',
    password: false,
    phone: null,
    email: null,
    patchyvideo: false,
    thbwiki: false,
    __typename: 'VoterFE',
    createdAt: new Date(),
  }
}

export const user = ref<Voter>(createDefaultVoter())

export const username = computed(() => displayNickname(user.value))

export const createdAt = computed(() => {
  const reg = /^\d+-\d+-\d+/
  const createdAt = (String(user.value.createdAt).match(reg) || ['0000-00-00'])[0].split('-')
  const year = createdAt[0] || '0000'
  const month = createdAt[1] || '00'
  const day = createdAt[2] || '00'
  const with9 = (str: string): string =>
    str
      .split('')
      .map((item) => {
        if (item === '9') return '⑨'
        else return item
      })
      .join('')
  const yearWith9 = with9(year)
  const monthWith9 = with9(month)
  const dayWith9 = with9(day)
  return yearWith9 + '年' + monthWith9 + '月' + dayWith9 + '日'
})

export const voteToken = ref<string>('')

export const sessionToken = ref<string>('')

/**
 * 开发模式标志
 * 仅用于开发和测试环境，允许使用测试数据绕过后端验证
 */
export const isDevMode = ref<boolean>(false)

export const isLogin = computed(() => voteToken.value != '')

/**
 * 启用开发模式
 * 警告：仅用于开发和测试，生产环境不要使用
 */
export function enableDevMode() {
  if (import.meta.env.DEV) {
    isDevMode.value = true
    console.warn('⚠️ 开发模式已启用 - 绕过后端验证')
  } else {
    console.error('❌ 无法在生产环境启用开发模式')
  }
}

/**
 * 禁用开发模式
 */
export function disableDevMode() {
  isDevMode.value = false
  console.log('✅ 开发模式已禁用')
}

export const voteCharacterComplete = ref(false)
export const voteMusicComplete = ref(false)
export const voteCoupleComplete = ref(false)
export const voteDoujinComplete = ref(false)
export const characterSubmissionState = computed(() => voteSubmissionState('role', voteCharacterComplete.value))
export const musicSubmissionState = computed(() => voteSubmissionState('music', voteMusicComplete.value))
export const coupleSubmissionState = computed(() => voteSubmissionState('cp', voteCoupleComplete.value))
export const doujinSubmissionState = computed(() => voteSubmissionState('doujin', voteDoujinComplete.value))
export const allVoteSubmissionState = computed(() =>
  aggregateSubmissionState(
    [characterSubmissionState.value, musicSubmissionState.value, coupleSubmissionState.value],
    voteCharacterComplete.value && voteMusicComplete.value && voteCoupleComplete.value
  )
)
function setVoteStatus(
  votingStatus = { characters: true, cps: true, musics: true, papers: false, dojin: false }
): void {
  voteCharacterComplete.value = votingStatus.characters
  voteMusicComplete.value = votingStatus.musics
  voteCoupleComplete.value = votingStatus.cps
  voteDoujinComplete.value = votingStatus.dojin
}

export function setUserDataToLocalStorage(user: Voter, token: string, session: string): void {
  if (user.phone != null) user.phone = replacePhoneNum(user.phone)
  localStorage.setItem('user', JSON.stringify(user))
  localStorage.setItem('voteToken', token)
  localStorage.setItem('sessionToken', session)

  // 同时更新响应式变量
  voteToken.value = token
  sessionToken.value = session
}
// Update only the profile, preserving the current session and all vote drafts.
export function updateLocalNickname(nickname: string, expectedSession: string): boolean {
  if (sessionToken.value !== expectedSession || localStorage.getItem('sessionToken') !== expectedSession) return false
  const updated = { ...user.value, username: nickname }
  localStorage.setItem('user', JSON.stringify(updated))
  user.value = updated
  return true
}

function replacePhoneNum(phone: string): string {
  let replacedPhoneNum = ''
  for (let i = 0; i < phone.length - 4; i++) {
    replacedPhoneNum += '*'
  }
  return (replacedPhoneNum += phone.slice(-4))
}

export function getUserDataFromLocalStorage(): void {
  const userData = JSON.parse(localStorage.getItem('user') || '{}')
  const tokenData = localStorage.getItem('voteToken') || ''
  const sessionData = localStorage.getItem('sessionToken') || ''
  if (JSON.stringify(userData) != '{}') {
    user.value = userData
    voteToken.value = tokenData
    sessionToken.value = sessionData
  } else {
    user.value = createDefaultVoter()
    voteToken.value = ''
    sessionToken.value = ''
  }
}

export function deleteUserData(): void {
  clearVoteSubmissionStatus()
  localStorage.removeItem('user')
  localStorage.removeItem('voteToken')
  localStorage.removeItem('sessionToken')
  localStorage.removeItem('questionnaireDataLocal')
  clearQuestionnaireV2LocalData()
  localStorage.removeItem(draftKeys.role)
  localStorage.removeItem('characters')
  localStorage.removeItem(draftKeys.music)
  localStorage.removeItem('musics')
  localStorage.removeItem(draftKeys.cp)
  localStorage.removeItem('couples')
  localStorage.removeItem('doujins')
  localStorage.removeItem('confirmedDoujinNotice')
  localStorage.removeItem('confirmedDoujinEditNotice')
  user.value = createDefaultVoter()
  voteToken.value = ''
  sessionToken.value = ''
}

/**
 * 跨标签页登录态同步（FE-03）。
 *
 * 登出/登录只改动执行操作的那个标签页里的响应式状态，其它标签页不会自动感知，
 * 会出现"已在别处退出但仍显示已登录"的误导 UI。这里在收到 storage 事件后
 * 按 localStorage 的实际内容刷新本标签的 user/voteToken/sessionToken。
 * 本地无 voteToken（已被其它标签登出）时回落到未登录状态。
 */
const LOGIN_STATE_STORAGE_KEYS = ['user', 'voteToken', 'sessionToken']

export function syncLoginStateFromStorage(): void {
  getUserDataFromLocalStorage()
}

export function setupCrossTabLoginSync(): () => void {
  const listener = (event: StorageEvent): void => {
    if (event.storageArea && event.storageArea !== window.localStorage) return
    if (event.key === null || ['characters', 'musics', 'couples', 'doujins'].includes(event.key)) draftRevision.value++
    if (event.key !== null && !LOGIN_STATE_STORAGE_KEYS.includes(event.key)) return
    // A different account needs fresh questionnaire progress and vote snapshots, not only a new token.
    if ((localStorage.getItem('voteToken') || '') !== voteToken.value) {
      window.location.reload()
      return
    }
    syncLoginStateFromStorage()
  }
  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}

export async function checkLoginStatus(needGetUserDataFromLocalStorage = false): Promise<void> {
  const tokenData = localStorage.getItem('voteToken')
  if (!tokenData) {
    deleteUserData()
    return
  }

  // 开发模式下，跳过后端验证，直接使用本地数据
  if (isDevMode.value) {
    console.log('🔧 开发模式：跳过后端验证，使用本地数据')
    getUserDataFromLocalStorage()
    await loadQuestionnaireStructure()
    await restorePaperV2(localStorage.getItem('voteToken') || '')
    return
  }

  await fetch(`${API_PREFIX}/user-token-status`, {
    method: 'POST',
    headers: new Headers({
      'Content-Type': 'application/json',
    }),
    body: JSON.stringify({
      user_token: localStorage.getItem('sessionToken') || '',
      vote_token: localStorage.getItem('voteToken') || '',
    }),
    credentials: 'include',
  })
    .then((data) => data.json())
    .then(async (res) => {
      if (res.status === 'valid') {
        if (res.voting_status) setVoteStatus(res.voting_status)
        if (needGetUserDataFromLocalStorage) {
          getUserDataFromLocalStorage()
        }
        await loadQuestionnaireStructure()
        const token = localStorage.getItem('voteToken') || ''
        await Promise.all([
          restorePaperV2(token),
          refreshVoteSubmissionSnapshots(
            token,
            sectionsNeedingSnapshot({
              role: voteCharacterComplete.value,
              music: voteMusicComplete.value,
              cp: voteCoupleComplete.value,
              doujin: voteDoujinComplete.value,
            })
          ),
        ])
      } else {
        deleteUserData()
      }
    })
    .catch((err) => {
      console.error('[checkLoginStatus]', err)
      deleteUserData()
    })
}
