/**
 * HealthKit / Google Fit bridge.
 *
 * There is no first-party Expo health module; wiring real sync requires a
 * development build with `react-native-health` (iOS) and Health Connect
 * (Android). This abstraction keeps the rest of the app decoupled — settings
 * toggles call `connect()`, and the workout/nutrition flows call the write
 * methods, which no-op until a native module is installed.
 */

export interface HealthBridge {
  isAvailable(): Promise<boolean>;
  connect(): Promise<boolean>;
  writeWorkout(opts: { startedAt: number; finishedAt: number; calories?: number }): Promise<void>;
  writeNutrition(opts: { date: string; calories: number; protein: number }): Promise<void>;
  readSteps(date: string): Promise<number | null>;
}

const stub: HealthBridge = {
  async isAvailable() {
    return false;
  },
  async connect() {
    return false;
  },
  async writeWorkout() {},
  async writeNutrition() {},
  async readSteps() {
    return null;
  },
};

export const health: HealthBridge = stub;
