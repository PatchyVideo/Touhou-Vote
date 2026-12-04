interface NicknameProfile {
  username?: string | null
  phone?: string | null
  email?: string | null
}

// The backend stores at most 64 characters, even when a login email is longer.
export function fallbackNickname(profile: NicknameProfile): string {
  const name = profile.phone?.slice(-4) || profile.email || '匿名用户'
  return Array.from(name).slice(0, 64).join('')
}

export function displayNickname(profile: NicknameProfile): string {
  return profile.username?.trim() ? profile.username : fallbackNickname(profile)
}
