import AsyncStorage from "@react-native-async-storage/async-storage";

export const STORAGE_KEYS = {
  version: "CRFC_MOBILE_SCHEMA_VERSION",
  users: "CRFC_MOBILE_USERS_V2",
  session: "CRFC_MOBILE_SESSION_V2",
  employees: "CRFC_MOBILE_EMPLOYEES_V2",
  absenceReasons: "CRFC_MOBILE_ABSENCE_REASONS_V2",
  recurringAbsences: "CRFC_MOBILE_RECURRING_ABSENCES_V2",
  reports: "CRFC_MOBILE_REPORTS_V2",
  downloadsDirectoryUri: "CRFC_MOBILE_DOWNLOADS_DIRECTORY_URI",
} as const;

const STORAGE_VERSION = "2";
const LEGACY_KEYS = [
  "EMPLOYEES",
  "ABSENCE_REASONS",
  "REPORTS",
  "CRFC_USERS",
  "CRFC_SESSION",
  "CRFC_FIRST_LAUNCH",
  ...Object.values(STORAGE_KEYS),
];

let migrationPromise: Promise<void> | null = null;

export async function ensureStorageVersion() {
  if (!migrationPromise) {
    migrationPromise = (async () => {
      const currentVersion = await AsyncStorage.getItem(STORAGE_KEYS.version);
      if (currentVersion === STORAGE_VERSION) {
        return;
      }

      await AsyncStorage.multiRemove(Array.from(new Set(LEGACY_KEYS)));
      await AsyncStorage.setItem(STORAGE_KEYS.version, STORAGE_VERSION);
    })();
  }

  await migrationPromise;
}
