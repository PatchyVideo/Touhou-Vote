type ResultError = {
  message?: string
  extensions?: { error_kind?: unknown }
  graphQLErrors?: readonly ResultError[]
  networkError?: unknown
}

function isNotComputed(error: ResultError): boolean {
  const kind = error.extensions?.error_kind
  if (typeof kind === 'string') return kind === 'RESULT_NOT_COMPUTED'
  return error.message === 'RESULT_NOT_COMPUTED' || error.message === '投票结果尚未生成，请稍后再试'
}

export function isResultNotComputedError(error: unknown): boolean {
  if (typeof error === 'string') return isNotComputed({ message: error })
  if (!error || typeof error !== 'object') return false
  const resultError = error as ResultError
  if (resultError.networkError) return false
  if (resultError.graphQLErrors?.length) return resultError.graphQLErrors.every(isNotComputed)
  return isNotComputed(resultError)
}
