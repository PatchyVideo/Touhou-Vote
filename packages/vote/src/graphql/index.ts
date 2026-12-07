import { provide } from 'vue'
import type { NormalizedCacheObject } from '@apollo/client/core'
import { ApolloClient, HttpLink, InMemoryCache, disableFragmentWarnings, from } from '@apollo/client/core'
import { DefaultApolloClient, useQuery as vUseQuery } from '@vue/apollo-composable'
import { logErrorMessages } from '@vue/apollo-util'

import { API_PREFIX } from '@/common/lib/apiPrefix'
import scalarTypePolicies from './__generated__/typePolicies'

import type * as schema from './__generated__/graphql'
export type { schema }
export type Query = schema.Query
export type Mutation = schema.Mutation

export { gql } from '@apollo/client/core'

// eslint-disable-next-line import/export
export * from '@vue/apollo-composable'

disableFragmentWarnings()

export function createApollo(): ApolloClient<NormalizedCacheObject> {
  const link = from([
    // Backend Server
    new HttpLink({
      uri: `${API_PREFIX}/graphql`,
      credentials: 'include',
    }),
  ])
  const cache = new InMemoryCache({
    typePolicies: scalarTypePolicies,
  })
  const client = new ApolloClient({
    link,
    cache,
  })
  return client
}

export function provideClient(client: ApolloClient<NormalizedCacheObject>): void {
  provide(DefaultApolloClient, client)
}

// eslint-disable-next-line import/export
export const useQuery = function useQuery(this: never, ...args: never) {
  const query = vUseQuery.apply(this, args)

  // force refetch new queries
  query.result.value = undefined
  query.loading.value = true
  query.restart()

  // log all errors
  query.onError((error) => {
    logErrorMessages(error)
  })

  return query
} as typeof vUseQuery
