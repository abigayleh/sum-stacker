import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';
import { expo } from '../../app.json';

const REVIEW_KEY = '@number-puzzle/review/v1';
const MIN_LEVEL = 3;
const MIN_OPEN_DAYS = 2;

type ReviewState = { lastOpenDay: string | null; openDays: number; askedVersion: string | null };

async function load(): Promise<ReviewState> {
  const fallback: ReviewState = { lastOpenDay: null, openDays: 0, askedVersion: null };
  try {
    return { ...fallback, ...JSON.parse((await AsyncStorage.getItem(REVIEW_KEY)) ?? '{}') };
  } catch {
    return fallback;
  }
}

const save = (state: ReviewState) => AsyncStorage.setItem(REVIEW_KEY, JSON.stringify(state));

// Counts distinct local calendar days the app was opened on.
export async function recordAppOpen(): Promise<void> {
  const state = await load();
  const today = new Date().toDateString();
  if (state.lastOpenDay === today) return;
  await save({ ...state, lastOpenDay: today, openDays: state.openDays + 1 });
}

// Asks Apple for the native review sheet at most once per app version; Apple may still show nothing.
export async function maybeRequestReview(levelId: number): Promise<void> {
  if (levelId < MIN_LEVEL) return;
  const state = await load();
  if (state.openDays < MIN_OPEN_DAYS || state.askedVersion === expo.version) return;
  if (!(await StoreReview.isAvailableAsync())) return;
  await save({ ...state, askedVersion: expo.version });
  await StoreReview.requestReview();
}
