import type { FieldPolicy } from '@apollo/client/core'

export const dateTypePolicy: FieldPolicy = {
  merge: (_, incoming) => {
    if (incoming == undefined || incoming == null) {
      return incoming
    } else if (incoming instanceof Date) {
      return incoming
    } else {
      return new Date(incoming as string)
    }
  },
}
