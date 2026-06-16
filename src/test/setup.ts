import { config } from 'dotenv'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

import '@testing-library/jest-dom/vitest'

config({ path: '.env.local' })

// Her testten sonra DOM'u temizle (RTL otomatik cleanup globals olmadan çalışmaz)
afterEach(() => {
  cleanup()
})
