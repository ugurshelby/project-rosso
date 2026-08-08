import { StyleSheet } from 'react-native'
import { space } from '@/theme/tokens'

/** Story chrome overlay payı — alt sayaç + safe-area için ekstra boşluk. */
export const recapCardChrome = StyleSheet.create({
  pad: {
    paddingTop: space[16],
    paddingBottom: space[20],
    paddingHorizontal: space[5],
  },
})
