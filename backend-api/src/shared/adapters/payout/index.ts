import { MockPayoutProvider } from "./mock-payout-provider.js";
import { PayoutProvider } from "./payout-provider.js";

// Singleton payout provider instance for current environment.
let cached: PayoutProvider | null = null;

// Get payout provider.
export function getPayoutProvider(): PayoutProvider {
  if (!cached) {
    cached = new MockPayoutProvider();
  }
  return cached;
}

