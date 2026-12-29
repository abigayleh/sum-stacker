import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';
import { maybeRequestReview, recordAppOpen } from './reviewPrompt';

jest.mock('expo-store-review', () => ({
  isAvailableAsync: jest.fn(async () => true),
  requestReview: jest.fn(async () => {}),
}));

const requestReview = StoreReview.requestReview as jest.Mock;

async function openOnDays(...days: string[]) {
  for (const day of days) {
    jest.setSystemTime(new Date(day));
    await recordAppOpen();
  }
}

beforeEach(async () => {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
  await AsyncStorage.clear();
  requestReview.mockClear();
});

afterEach(() => jest.useRealTimers());

describe('review prompt', () => {
  it('never asks on a first day, however many times the app opens', async () => {
    await openOnDays('2026-12-01T09:00', '2026-12-01T21:00');
    await maybeRequestReview(5);
    expect(requestReview).not.toHaveBeenCalled();
  });

  it('never asks before level 3', async () => {
    await openOnDays('2026-12-01T09:00', '2026-12-02T09:00');
    await maybeRequestReview(2);
    expect(requestReview).not.toHaveBeenCalled();
  });

  it('asks once on level 3+ after opens on two days, then not again this version', async () => {
    await openOnDays('2026-12-01T09:00', '2026-12-03T09:00');
    await maybeRequestReview(3);
    await maybeRequestReview(4);
    expect(requestReview).toHaveBeenCalledTimes(1);
  });

  it('does not ask or spend the version when the store review is unavailable', async () => {
    (StoreReview.isAvailableAsync as jest.Mock).mockResolvedValueOnce(false);
    await openOnDays('2026-12-01T09:00', '2026-12-02T09:00');
    await maybeRequestReview(3);
    await maybeRequestReview(3);
    expect(requestReview).toHaveBeenCalledTimes(1);
  });
});
