/**
 * Bridge to the monthly-close reminder (a repeating LOCAL notification on
 * day 1 at mid-morning). Offline-first: no push, no backend — the schedule
 * lives entirely on-device, so it fires even if the app is never opened.
 *
 * The caller passes the notification strings in (i18n stays out of the data
 * layer, same contract style as the widget). The permission prompt is only
 * triggered from here, so it always happens in context — after a close or
 * from the Ajustes toggle, never on app start.
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/** Stable identifier: re-scheduling replaces instead of stacking. */
const CLOSE_REMINDER_ID = 'cooper.closeReminder.v1';

/** Day 1, mid-morning (the sprint's decision: not midnight — movements from
 * the last evening often get logged late). */
const TRIGGER = {
  type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
  day: 1,
  hour: 9,
  minute: 30,
  repeats: true,
} as const;

/**
 * Asks for permission (in context) and schedules the repeating reminder.
 *
 * @returns false when the user denied the permission — the caller keeps the
 * setting off and explains where to re-enable it. Never throws.
 */
export async function enableCloseReminder(title: string, body: string): Promise<boolean> {
  if (Platform.OS !== 'ios') {
    return false;
  }
  try {
    const existing = await Notifications.getPermissionsAsync();
    const granted = existing.granted
      ? true
      : (await Notifications.requestPermissionsAsync({
          ios: { allowAlert: true, allowBadge: false, allowSound: true },
        })).granted;
    if (!granted) {
      return false;
    }
    // Replace any previous schedule so the reminder never stacks.
    await Notifications.cancelScheduledNotificationAsync(CLOSE_REMINDER_ID).catch(() => {});
    await Notifications.scheduleNotificationAsync({
      identifier: CLOSE_REMINDER_ID,
      content: { title, body },
      trigger: TRIGGER,
    });
    return true;
  } catch {
    return false;
  }
}

/** Cancels the repeating reminder. Never throws. */
export async function disableCloseReminder(): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(CLOSE_REMINDER_ID);
  } catch {
    // Nothing scheduled (or no notification runtime): nothing to cancel.
  }
}

/**
 * Foreground behavior: the reminder still shows as a banner if the app
 * happens to be open on day 1 at 09:30. Called once from the app shell.
 */
export function configureNotificationHandler(): void {
  if (Platform.OS !== 'ios') {
    return;
  }
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}
