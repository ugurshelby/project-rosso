import type { Catalog } from '../types'
import { common } from './common'
import { nav } from './nav'
import { lock } from './lock'
import { quickStart } from './quick-start'
import { onboarding } from './onboarding'

/** Türkçe sözlük. `Catalog` tipi İngilizce yapıyla birebir eşleşmeyi derlemede zorlar. */
export const tr: Catalog = { common, nav, lock, quickStart, onboarding }
