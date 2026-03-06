/**
 * Full Firebase SDK (not lite) for onSnapshot real-time listeners.
 * Uses a separate app instance to coexist with the lite SDK used for reads/writes.
 */
import { initializeApp, getApps } from "firebase/app";
import {
  getFirestore,
  collection,
  collectionGroup,
  onSnapshot,
  type Firestore,
} from "firebase/firestore";
import { firebaseConfig, isFirebaseConfigured } from "./config";

const REALTIME_APP_NAME = "sfykea-realtime";

let realtimeDb: Firestore | null = null;

export function getRealtimeFirestore(): Firestore | null {
  if (realtimeDb) return realtimeDb;
  if (!isFirebaseConfigured) return null;
  const existing = getApps().find((a) => a.name === REALTIME_APP_NAME);
  const app = existing || initializeApp(firebaseConfig, REALTIME_APP_NAME);
  realtimeDb = getFirestore(app);
  return realtimeDb;
}

export { collection, collectionGroup, onSnapshot };
