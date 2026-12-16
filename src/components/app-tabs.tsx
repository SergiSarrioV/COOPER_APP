import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useTranslation } from 'react-i18next';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

export function AppTabs() {
  const { t } = useTranslation();
  const colors = useTheme();
  const scheme = useColorScheme();
  // Accent text fails contrast on the cream light background (MASTER hard
  // rule), so light mode selection falls back to the text color.
  const selectedColor = scheme === 'dark' ? colors.accent : colors.text;

  return (
    <NativeTabs
      backgroundColor={colors.background}
      indicatorColor={colors.accentSoft}
      iconColor={{ default: colors.textSecondary, selected: selectedColor }}
      labelStyle={{ default: { color: colors.textSecondary }, selected: { color: selectedColor } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t('common.tabs.dashboard')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="chart.pie.fill"
          src={require('@/assets/images/tabIcons/home.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="registro">
        <NativeTabs.Trigger.Label>{t('common.tabs.registro')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="list.bullet"
          src={require('@/assets/images/tabIcons/explore.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="hierarchy">
        <NativeTabs.Trigger.Label>{t('common.tabs.hierarchy')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="stairs"
          src={require('@/assets/images/tabIcons/home.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="ajustes">
        <NativeTabs.Trigger.Label>{t('common.tabs.ajustes')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="gearshape.fill"
          src={require('@/assets/images/tabIcons/explore.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
