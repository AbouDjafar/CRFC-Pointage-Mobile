import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";

import { STORAGE_KEYS } from "@/utils/storage";

const DOWNLOADS_ROOT = "Download";

async function requestDownloadsDirectoryUri() {
  const rootUri = FileSystem.StorageAccessFramework.getUriForDirectoryInRoot(
    DOWNLOADS_ROOT,
  );
  const permission =
    await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync(rootUri);

  if (!permission.granted || !permission.directoryUri) {
    throw new Error(
      "L'acces au dossier Telechargements a ete refuse. Impossible d'enregistrer le fichier.",
    );
  }

  await AsyncStorage.setItem(
    STORAGE_KEYS.downloadsDirectoryUri,
    permission.directoryUri,
  );

  return permission.directoryUri;
}

async function resolveDownloadsDirectoryUri(forceRefresh = false) {
  if (Platform.OS !== "android") {
    throw new Error("Cette fonctionnalite est disponible sur Android uniquement.");
  }

  if (!forceRefresh) {
    const savedUri = await AsyncStorage.getItem(STORAGE_KEYS.downloadsDirectoryUri);
    if (savedUri) {
      return savedUri;
    }
  }

  return requestDownloadsDirectoryUri();
}

function splitFileName(fileName: string) {
  const dotIndex = fileName.lastIndexOf(".");
  if (dotIndex === -1) {
    return { baseName: fileName, extension: "" };
  }

  return {
    baseName: fileName.slice(0, dotIndex),
    extension: fileName.slice(dotIndex + 1),
  };
}

async function createWritableFile(
  directoryUri: string,
  fileName: string,
  mimeType: string,
) {
  try {
    return await FileSystem.StorageAccessFramework.createFileAsync(
      directoryUri,
      fileName,
      mimeType,
    );
  } catch {
    const { baseName, extension } = splitFileName(fileName);
    const suffix = new Date().toISOString().replace(/[:.]/g, "-");
    const fallbackName = extension
      ? `${baseName}-${suffix}.${extension}`
      : `${baseName}-${suffix}`;

    return FileSystem.StorageAccessFramework.createFileAsync(
      directoryUri,
      fallbackName,
      mimeType,
    );
  }
}

export async function saveBase64ToDownloads(params: {
  fileName: string;
  base64: string;
  mimeType: string;
}) {
  const { fileName, base64, mimeType } = params;

  const tryWrite = async (forceRefresh = false) => {
    const directoryUri = await resolveDownloadsDirectoryUri(forceRefresh);
    const fileUri = await createWritableFile(directoryUri, fileName, mimeType);

    await FileSystem.writeAsStringAsync(fileUri, base64, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return fileUri;
  };

  try {
    return await tryWrite(false);
  } catch (error) {
    await AsyncStorage.removeItem(STORAGE_KEYS.downloadsDirectoryUri);
    return tryWrite(true);
  }
}

export async function saveFileUriToDownloads(params: {
  fileName: string;
  sourceUri: string;
  mimeType: string;
}) {
  const base64 = await FileSystem.readAsStringAsync(params.sourceUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  return saveBase64ToDownloads({
    fileName: params.fileName,
    base64,
    mimeType: params.mimeType,
  });
}
