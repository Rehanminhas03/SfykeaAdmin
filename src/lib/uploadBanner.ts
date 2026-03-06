import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "./firebase";

/**
 * Upload a banner image to Firebase Storage under /banners/ folder.
 * Returns the public download URL.
 */
export async function uploadBannerImage(file: File): Promise<string> {
  if (!storage) throw new Error("Firebase Storage not initialised");
  const name = `banners/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "")}`;
  const storageRef = ref(storage, name);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}
