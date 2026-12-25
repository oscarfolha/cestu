import { NativeTabs } from 'expo-router/native-tabs';

import { useT } from '@/i18n';
import { useCart } from '@/stores/cart';
import { fonts, useTheme } from '@/theme';

export default function TabsLayout() {
  const c = useTheme();
  const t = useT();
  const count = useCart((s) => s.lines.length);
  return (
    <NativeTabs
      backgroundColor={c.bgElevated}
      tintColor={c.accentText}
      indicatorColor={c.accentSoft}
      labelStyle={{ fontFamily: fonts.bodyBold }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t('tab.search')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="tag.fill" md="sell" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="cart">
        <NativeTabs.Trigger.Label>{t('tab.cart')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="cart.fill" md="shopping_cart" />
        {count > 0 ? <NativeTabs.Trigger.Badge>{String(count)}</NativeTabs.Trigger.Badge> : null}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="stores">
        <NativeTabs.Trigger.Label>{t('tab.stores')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="storefront.fill" md="storefront" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>{t('tab.settings')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="gearshape.fill" md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
