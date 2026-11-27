import { Toaster } from 'sonner'
import { useTheme } from '../../context/use-theme'

export const ThemedToaster = () => {
  const { theme } = useTheme()
  return <Toaster theme={theme} richColors position="top-right" />
}
