import { Toaster } from 'sonner';
import { useTheme } from '../../context/use-theme';

const TOAST_STYLE = { borderRadius: 4 };

export const ThemedToaster = () => {
  const { theme } = useTheme();
  return <Toaster theme={theme} richColors position="top-right" toastOptions={{ style: TOAST_STYLE }} />;
};
