import { translations } from "@/lib/i18n";
import { useTheme } from "@/hooks/useTheme";

export function useTranslation() {
  const { language } = useTheme();
  return translations[language];
}
