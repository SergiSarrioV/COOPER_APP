/**
 * Foreground behavior of the monthly-close reminder. Mounted once in the app
 * shell (hooks → data is a sanctioned downward import, like use-widget-sync):
 * without a handler, a local notification that fires while the app is open
 * would be swallowed silently.
 */

import { useEffect } from 'react';

import { configureNotificationHandler } from '@/data/close-reminder-repository';

/** Renders nothing; registers the notification foreground handler. */
export function useCloseReminderHandler(): void {
  useEffect(() => {
    configureNotificationHandler();
  }, []);
}
