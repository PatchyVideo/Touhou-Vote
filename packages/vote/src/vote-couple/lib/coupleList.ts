import { computed } from 'vue'
import type { Couple } from '@/vote-couple/lib/couple'
import { couples } from '@/vote-couple/lib/voteData'

export const couplesValid = computed<Couple[]>(() => couples.value.filter((couple) => couple.valid))
