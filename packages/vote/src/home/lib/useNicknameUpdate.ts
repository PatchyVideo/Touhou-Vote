import { gql, useMutation } from '@/graphql'
import type { Mutation } from '@/graphql'

export function useNicknameUpdate() {
  const { mutate, loading } = useMutation<Pick<Mutation, 'updateNickname'>>(
    gql`
      mutation ($userToken: String!, $newNickname: String!) {
        updateNickname(userToken: $userToken, newNickname: $newNickname)
      }
    `
  )

  async function saveNickname(userToken: string, newNickname: string): Promise<void> {
    const result = await mutate({ userToken, newNickname })
    if (!result?.data?.updateNickname) throw new Error('昵称保存失败，请重试')
  }

  return { saveNickname, loading }
}
