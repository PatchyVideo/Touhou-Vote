<template>
  <transition name="loginBox">
    <div
      v-if="open"
      class="baseBoxRoundedShadow fixed max-h-full top-1/2 mx-auto left-0 right-0 -mt-40 p-4 w-19/20 md:w-100 z-51"
    >
      <form v-if="pendingLogin" class="space-y-4" :aria-busy="loading" @submit.prevent="finishNickname(newNickname)">
        <div class="space-y-1">
          <h2 class="text-lg font-medium">设置昵称</h2>
          <p class="text-sm">欢迎参加投票！昵称用于个人主页和投票卡片，你也可以之后再修改。</p>
        </div>
        <label class="block space-y-1">
          <span class="text-sm">昵称（选填）</span>
          <input
            v-model="newNickname"
            class="input-border w-full px-4 py-2 bg-transparent focus:outline-none"
            placeholder="给自己起个昵称"
            maxlength="30"
            :disabled="loading"
          />
        </label>
        <p class="text-xs break-all">不填写将使用「{{ pendingDefaultNickname }}」作为昵称。</p>
        <p v-if="nicknameError" class="text-sm" role="alert">{{ nicknameError }}</p>
        <button type="submit" class="w-full py-2" :disabled="loading">
          {{ loading ? '正在保存…' : '开始投票' }}
        </button>
        <button type="button" class="nickname-skip w-full py-1 text-sm" :disabled="loading" @click="finishNickname('')">
          暂时跳过
        </button>
      </form>
      <div v-else class="w-full overflow-hidden">
        <div
          class="w-2/1 flex transform-gpu transition-transform duration-300 space-x-1"
          :class="{ '-translate-x-1/2': useOldSystemLogin }"
        >
          <!-- Normal Login -->
          <div class="w-1/2 space-y-2">
            <div class="flex justify-between items-center">
              <div class="text-lg">请先登录您的账号</div>
              <icon-uil-times class="w-8 h-8 cursor-pointer" @click="loading || close()"></icon-uil-times>
            </div>
            <div>
              <label class="input-border flex flex-row py-2 px-4">
                <span class="h-6 w-6"><icon-uil-user class="inline-block w-6 h-6" /></span>
                <input
                  v-model="userEmailOrPhoneNum"
                  class="ml-2 w-full bg-transparent focus:outline-none"
                  placeholder="手机号(仅限国内)或邮箱"
                  autocomplete="username"
                  autocapitalize="none"
                  spellcheck="false"
                  type="text"
                  @keypress.enter="
                    () => {
                      verificationCodeGet()
                      codeEl?.focus()
                    }
                  "
              /></label>
              <div class="text-xs h-5" v-text="userTypeError"></div>
              <div class="flex justify-between">
                <label class="w-1/2 py-2 px-4 inline-block input-border flex flex-row">
                  <span class="h-6 w-6"><icon-uil-lock-alt class="inline-block w-6 h-6" /></span>
                  <input
                    ref="codeEl"
                    v-model.trim="verificationCode"
                    class="ml-2 w-full bg-transparent focus:outline-none"
                    placeholder="验证码"
                    inputmode="numeric"
                    autocomplete="one-time-code"
                    maxlength="8"
                    type="text"
                    @keypress.enter="login()"
                /></label>
                <button
                  class="py-2 px-5"
                  :class="{ buttonDisabled: !verificationCodeAvailable || loading }"
                  @click="verificationCodeGet()"
                >
                  {{ '获取' + (verificationCodeAvailable ? '' : '(' + verificationCodeAvailableTime + ')') }}
                </button>
              </div>
              <div class="text-xs h-5" v-text="verificationCodeError"></div>
              <button
                class="w-full py-2 flex items-center space-x-1 justify-center"
                :class="{ buttonDisabled: loading }"
                @click="login()"
              >
                <icon-uil-spinner-alt v-if="loading" class="animate-spin" /><label>开始投票</label>
              </button>
            </div>
            <div class="h-1 w-full"></div>
            <!-- The third party login -->
            <!-- <div class="flex justify-between items-center space-y-1 border-t-2 p-2">
              <div class="text-gray-600 text-sm">其他方式登录:</div>
              <div class="flex flex-row-reverse">
                <div class="rounded-full shadow p-0.5 mx-2 border-3 border-accent-color-300">
                  <img
                    class="w-5 h-6 cursor-pointer mx-0.5"
                    src="@/common/assets/logoPatchyVideo.png"
                    title="通过 PatchyVideo 登录"
                  />
                </div>
                <div class="rounded-full shadow p-0.5 mx-2 border-3 border-accent-color-300">
                  <img class="w-6 h-6 cursor-pointer" src="https://static.thwiki.cc/favicon.png" title="通过 THBWiki 登录" />
                </div>
                <div
                  class="rounded-full shadow p-0.5 mx-2 border-3 border-accent-color-300"
                  @click="loading || (useOldSystemLogin = true)"
                >
                  <img
                    class="w-6 h-6 cursor-pointer"
                    src="@/common/assets/logoOldSystem.ico"
                    title="使用旧版账号密码登录"
                  />
                </div>
              </div>
            </div> -->
            <div
              class="text-sm text-right cursor-pointer transition transition-colors hover:text-accent-color-600"
              @click="loading || (useOldSystemLogin = true)"
            >
              使用旧版账号密码登录
            </div>
          </div>
          <!-- Old System Login -->
          <div class="w-1/2 pr-1/100">
            <div class="flex justify-between items-center">
              <div class="flex items-center space-x-2">
                <icon-uil-angle-left-b class="w-8 h-8" @click="loading || (useOldSystemLogin = false)" />
                <div class="text-lg">使用旧版账号密码登录</div>
              </div>
            </div>
            <div class="mt-10">
              <label class="input-border flex flex-row py-2 px-4">
                <span class="h-6 w-6"><icon-uil-user class="inline-block w-6 h-6 text-gray-700" /></span>
                <input
                  v-model="userName"
                  class="ml-2 w-full bg-transparent focus:outline-none"
                  placeholder="邮箱"
                  type="text"
              /></label>
              <div class="text-xs h-5" v-text="userNameError"></div>
              <label class="input-border flex flex-row py-2 px-4">
                <span class="h-6 w-6"><icon-uil-lock-alt class="inline-block w-6 h-6 text-gray-700" /></span>
                <input
                  v-model="userPassword"
                  class="ml-2 w-full bg-transparent focus:outline-none"
                  placeholder="密码"
                  type="password"
              /></label>
              <div class="text-xs h-5" v-text="userPasswordError"></div>
              <button
                class="w-full py-2 flex items-center space-x-1 justify-center"
                :class="{ buttonDisabled: loading }"
                @click="oldSystemlogin()"
              >
                <icon-uil-spinner-alt v-if="loading" class="animate-spin" /><label>登录</label>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </transition>
  <Mask v-model:open="open" />
</template>
<script lang="ts" setup>
import { computed, onUnmounted, ref, shallowRef, watchEffect } from 'vue'
import { useVModel } from '@vueuse/core'
import { gql, useMutation } from '@/graphql'
import type { Mutation } from '@/graphql'
import type { LoginResult } from '@/graphql/__generated__/graphql'
import { setUserDataToLocalStorage } from '@/home/lib/user'
import { fallbackNickname } from '@/home/lib/nickname'
import { useNicknameUpdate } from '@/home/lib/useNicknameUpdate'
import { popMessageText } from '@/common/lib/popMessage'
import { preloadAliyunCaptcha, verifyHuman } from '@/common/lib/aliyunCaptcha'
import { getDeviceId } from '@/common/lib/deviceId'
import { reloadWithBootstrap } from '@/main/lib/appBootstrap'
import Mask from '@/common/components/Mask.vue'

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
    required: true,
  },
})
const emit = defineEmits<{
  (event: 'update:open', value: boolean): void
}>()
const open = useVModel(props, 'open', emit)

watchEffect(() => {
  if (!open.value) document.getElementsByTagName('body')[0].setAttribute('style', 'overflow:auto')
  else document.getElementsByTagName('body')[0].setAttribute('style', 'overflow:hidden')
})
onUnmounted(() => {
  document.getElementsByTagName('body')[0].setAttribute('style', 'overflow:auto')
  if (verificationCodeAvailableTimer) clearInterval(verificationCodeAvailableTimer)
})
function close(): void {
  open.value = false
}

const { saveNickname } = useNicknameUpdate()
const pendingLogin = shallowRef<LoginResult | null>(null)
const pendingDefaultNickname = ref('')
const newNickname = ref('')
const nicknameError = ref('')
const savingNickname = ref(false)

const loading = computed<boolean>(
  () => newLoginPhoneNumLoading.value || newLoginEmailLoading.value || oldLoginLoading.value || savingNickname.value
)

function handleVerifiedLogin(login: LoginResult, method: 'phone' | 'email'): void {
  if (login.user.username?.trim()) {
    void reloadWithBootstrap(() => setUserDataToLocalStorage(login.user, login.voteToken, login.sessionToken))
    return
  }
  pendingDefaultNickname.value = fallbackNickname(
    method === 'phone'
      ? { phone: login.user.phone || userEmailOrPhoneNum.value }
      : { email: login.user.email || userEmailOrPhoneNum.value }
  )
  newNickname.value = ''
  nicknameError.value = ''
  pendingLogin.value = login
}

async function finishNickname(value: string): Promise<void> {
  const login = pendingLogin.value
  if (!login || loading.value) return
  const nickname = value.trim() || pendingDefaultNickname.value
  savingNickname.value = true
  nicknameError.value = ''
  try {
    await saveNickname(login.sessionToken, nickname)
    await reloadWithBootstrap(() =>
      setUserDataToLocalStorage({ ...login.user, username: nickname }, login.voteToken, login.sessionToken)
    )
  } catch {
    nicknameError.value = '昵称保存失败，请重试。'
  } finally {
    savingNickname.value = false
  }
}

/* Verification Code Login */
const emailFormat =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/
const phoneFormat = /^1[3-9]\d{9}$/
const userEmailOrPhoneNum = ref<string>('')
const userTypeError = ref<' ' | '请输入邮箱或手机号！' | '请输入正确格式的邮箱或手机号！(不支持海外手机号)'>(' ')
const userType = computed<'phone' | 'email' | 'invalid'>(() => {
  if (emailFormat.test(userEmailOrPhoneNum.value)) return 'email'
  else if (phoneFormat.test(userEmailOrPhoneNum.value)) return 'phone'
  else return 'invalid'
})
function userEmailOrPhoneNumVerify(): boolean {
  userTypeError.value = ' '
  verificationCodeError.value = ' '
  if (userEmailOrPhoneNum.value === '') {
    userTypeError.value = '请输入邮箱或手机号！'
    return false
  } else if (userType.value === 'invalid') {
    userTypeError.value = '请输入正确格式的邮箱或手机号！(不支持海外手机号)'
    return false
  }
  return true
}
const verificationCode = ref<string>('')
const verificationCodeError = ref<
  ' ' | '请输入验证码！' | '请输入正确的验证码！' | '网络错误！请稍后重试' | '验证码错误或已失效，请重新获取'
>(' ')
const verificationCodeAvailable = ref(true)
const verificationCodeAvailableTime = ref(120)
let verificationCodeAvailableTimer: number
preloadAliyunCaptcha()
async function verificationCodeGet(): Promise<void> {
  if (!verificationCodeAvailable.value || loading.value) return
  if (!userEmailOrPhoneNumVerify()) return
  const captchaVerifyParam = await verifyHuman()
  if (captchaVerifyParam === null) return // 用户关闭了人机验证弹窗
  verificationCodeAvailable.value = false
  verificationCodeAvailableTime.value = 120
  verificationCodeAvailableTimer = setInterval(() => {
    verificationCodeAvailableTime.value--
  }, 1000)
  if (userType.value === 'phone') getPhoneCode({ phone: userEmailOrPhoneNum.value, captchaVerifyParam })
  else if (userType.value === 'email') getEmailCode({ email: userEmailOrPhoneNum.value, captchaVerifyParam })
  codeEl.value?.focus()
}
watchEffect(() => {
  if (!verificationCodeAvailableTime.value) {
    clearInterval(verificationCodeAvailableTimer)
    verificationCodeAvailable.value = true
  }
})
const { mutate: getPhoneCode, onError: getPhoneCodeError } = useMutation<Mutation>(
  gql`
    mutation ($phone: String!, $captchaVerifyParam: String) {
      requestPhoneCode(phone: $phone, captchaVerifyParam: $captchaVerifyParam)
    }
  `
)
getPhoneCodeError((error) => {
  console.log(error.graphQLErrors?.[0]?.extensions?.error_kind)
  if (error.graphQLErrors?.[0]?.extensions?.error_kind === 'REQUEST_TOO_FREQUENT')
    popMessageText('请求过于频繁，请稍后再试！')
  else if (String(error.graphQLErrors?.[0]?.extensions?.error_kind ?? '').startsWith('CAPTCHA'))
    popMessageText(String(error.graphQLErrors?.[0]?.extensions?.human_readable_message ?? '请完成人机验证'))
  else verificationCodeError.value = '网络错误！请稍后重试'
})
const { mutate: getEmailCode, onError: getEmailCodeError } = useMutation<Mutation>(
  gql`
    mutation ($email: String!, $captchaVerifyParam: String) {
      requestEmailCode(email: $email, captchaVerifyParam: $captchaVerifyParam)
    }
  `
)
getEmailCodeError((error) => {
  console.log(error.graphQLErrors?.[0]?.extensions?.error_kind)
  if (error.graphQLErrors?.[0]?.extensions?.error_kind === 'REQUEST_TOO_FREQUENT')
    popMessageText('请求过于频繁，请稍后再试！')
  else if (String(error.graphQLErrors?.[0]?.extensions?.error_kind ?? '').startsWith('CAPTCHA'))
    popMessageText(String(error.graphQLErrors?.[0]?.extensions?.human_readable_message ?? '请完成人机验证'))
  else verificationCodeError.value = '网络错误！请稍后重试'
})
async function login(): Promise<void> {
  if (!userEmailOrPhoneNumVerify() || loading.value) return
  if (verificationCode.value === '') {
    verificationCodeError.value = '请输入验证码！'
    return
  }
  if (userType.value === 'phone') {
    newLoginPhoneNum({ phone: userEmailOrPhoneNum.value, verifyCode: verificationCode.value, deviceId: getDeviceId() })
  } else if (userType.value === 'email') {
    newLoginEmail({ email: userEmailOrPhoneNum.value, verifyCode: verificationCode.value, deviceId: getDeviceId() })
  } else return
}
const {
  mutate: newLoginPhoneNum,
  loading: newLoginPhoneNumLoading,
  onDone: newLoginPhoneNumDone,
  onError: newLoginPhoneNumError,
} = useMutation<Mutation>(
  gql`
    mutation ($phone: String!, $nickname: String, $verifyCode: String!, $deviceId: String) {
      loginPhone(phone: $phone, nickname: $nickname, verifyCode: $verifyCode, deviceId: $deviceId) {
        user {
          username
          pfp
          password
          phone
          email
          thbwiki
          patchyvideo
          createdAt
        }
        sessionToken
        voteToken
      }
    }
  `
)
newLoginPhoneNumDone((result) => {
  const login = result.data?.loginPhone
  if (!login?.user || !login.voteToken || !login.sessionToken) {
    verificationCodeError.value = login ? '网络错误！请稍后重试' : '验证码错误或已失效，请重新获取'
    popMessageText(verificationCodeError.value)
    return
  }
  handleVerifiedLogin(login, 'phone')
})
newLoginPhoneNumError((error) => {
  if (error.graphQLErrors?.[0]?.extensions?.error_kind === 'INCORRECT_VERIFY_CODE')
    verificationCodeError.value = '请输入正确的验证码！'
  else if (error.graphQLErrors?.[0]?.extensions?.error_kind === 'SMS_VERIFY_FAILED')
    verificationCodeError.value = '验证码错误或已失效，请重新获取'
  else if (error.graphQLErrors?.[0]?.extensions?.error_kind === 'REQUEST_TOO_FREQUENT') popMessageText('请求过于频繁！')
  else verificationCodeError.value = '网络错误！请稍后重试'
  console.log(error.graphQLErrors?.[0]?.extensions?.error_kind)
})
const {
  mutate: newLoginEmail,
  loading: newLoginEmailLoading,
  onDone: newLoginEmailDone,
  onError: newLoginEmailError,
} = useMutation<Mutation>(
  gql`
    mutation ($email: String!, $nickname: String, $verifyCode: String!, $deviceId: String) {
      loginEmail(email: $email, nickname: $nickname, verifyCode: $verifyCode, deviceId: $deviceId) {
        user {
          username
          pfp
          password
          phone
          email
          thbwiki
          patchyvideo
          createdAt
        }
        sessionToken
        voteToken
      }
    }
  `
)
newLoginEmailDone((result) => {
  const login = result.data?.loginEmail
  if (!login?.user || !login.voteToken || !login.sessionToken) {
    verificationCodeError.value = login ? '网络错误！请稍后重试' : '验证码错误或已失效，请重新获取'
    popMessageText(verificationCodeError.value)
    return
  }
  handleVerifiedLogin(login, 'email')
})
newLoginEmailError((error) => {
  if (error.graphQLErrors?.[0]?.extensions?.error_kind === 'INCORRECT_VERIFY_CODE')
    verificationCodeError.value = '请输入正确的验证码！'
  else if (error.graphQLErrors?.[0]?.extensions?.error_kind === 'SMS_VERIFY_FAILED')
    verificationCodeError.value = '验证码错误或已失效，请重新获取'
  else if (error.graphQLErrors?.[0]?.extensions?.error_kind === 'REQUEST_TOO_FREQUENT') popMessageText('请求过于频繁！')
  else verificationCodeError.value = '网络错误！请稍后重试'
  console.log(error.graphQLErrors?.[0]?.extensions?.error_kind)
})

/* Old System Login */
const useOldSystemLogin = ref(false)
const userName = ref<string>('')
const userNameError = ref<' ' | '请输入用户名！' | '该用户不存在！'>(' ')
const userPassword = ref<string>('')
const userPasswordError = ref<' ' | '密码错误！' | '邮箱或密码错误！' | '请输入密码！' | '网络错误！请稍后重试'>(' ')
async function oldSystemlogin(): Promise<void> {
  oldLogin({ email: userName.value, password: userPassword.value })
}
const {
  mutate: oldLogin,
  loading: oldLoginLoading,
  onDone: oldLoginDone,
  onError: oldLoginError,
} = useMutation<Mutation>(
  gql`
    mutation ($email: String!, $password: String!) {
      loginEmailPassword(email: $email, password: $password) {
        user {
          username
          pfp
          password
          phone
          email
          thbwiki
          patchyvideo
          createdAt
        }
        sessionToken
        voteToken
      }
    }
  `
)
oldLoginDone((result) => {
  const login = result.data?.loginEmailPassword
  if (!login?.user || !login.voteToken || !login.sessionToken) {
    userPasswordError.value = login ? '网络错误！请稍后重试' : '邮箱或密码错误！'
    popMessageText(userPasswordError.value)
    return
  }
  void reloadWithBootstrap(() => {
    setUserDataToLocalStorage(login.user, login.voteToken, login.sessionToken)
  })
})
oldLoginError((error) => {
  if (error.graphQLErrors?.[0]?.extensions?.error_kind === 'NOT_FOUND') userNameError.value = '该用户不存在！'
  else if (error.graphQLErrors?.[0]?.extensions?.error_kind === 'INCORRECT_PASSWORD')
    userPasswordError.value = '密码错误！'
  else if (error.graphQLErrors?.[0]?.extensions?.error_kind === 'REQUEST_TOO_FREQUENT') popMessageText('请求过于频繁！')
  else userPasswordError.value = '网络错误！请稍后重试'
  console.log(error.graphQLErrors?.[0]?.extensions?.error_kind)
})

const codeEl = shallowRef<HTMLInputElement | null>()
</script>
<style lang="postcss" scoped>
.nickname-skip {
  background: transparent;
  box-shadow: none;
  color: var(--color-text);
  text-decoration: underline;
}
.loginBox-enter-active,
.loginBox-leave-active {
  @apply transition-all duration-200;
}

.loginBox-enter-from,
.loginBox-leave-to {
  @apply opacity-0;
}
</style>
