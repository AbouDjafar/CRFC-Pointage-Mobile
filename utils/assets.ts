import { Asset } from "expo-asset";
import * as FileSystem from "expo-file-system/legacy";

const cache = new Map<string, Promise<string>>();

export async function assetToDataUri(
  moduleId: number,
  mimeType: "image/jpeg" | "image/png",
) {
  const cacheKey = `${moduleId}-${mimeType}`;

  if (!cache.has(cacheKey)) {
    cache.set(
      cacheKey,
      (async () => {
        const asset = Asset.fromModule(moduleId);
        await asset.downloadAsync();
        const uri = asset.localUri ?? asset.uri;
        if (!uri) {
          throw new Error("Impossible de charger un asset local pour le document.");
        }

        const base64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });

        return `data:${mimeType};base64,${base64}`;
      })(),
    );
  }

  return cache.get(cacheKey)!;
}
