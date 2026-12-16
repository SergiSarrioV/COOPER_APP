# i18n

Spanish (`locales/es.json`) is the source language; `locales/en.json` must mirror its key tree exactly. Keys are namespaced by feature (`hierarchy.title`). Parity is checked by the `i18n-sync` skill.

The runtime (i18next/expo-localization) is not wired yet — generated screens carry `TODO(i18n)` markers until it lands.
