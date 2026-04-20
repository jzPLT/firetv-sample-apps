/**
 * SubEntService — Subscription + Entitlement integration
 *
 * Now tracks subscription state: active, trial, grace_period, expired, none.
 * Grace period: user retains full access for 3 days after payment failure.
 * Trial: user gets full tier access during free trial period.
 */
import {Receipt, SubscriptionTier, SubscriptionState, EntitlementLevel, TIER_ENTITLEMENTS} from '../types/iap';

type SubEntListener = (entitlement: EntitlementLevel | null, state: SubscriptionState) => void;

const listeners = new Set<SubEntListener>();
let currentEntitlement: EntitlementLevel | null = null;
let subscriptionState: SubscriptionState = 'none';
let credits = 0;
const ownedEntitlements = new Set<string>();

const skuToTier: Record<string, SubscriptionTier> = {
  'com.demo.sub.basic.monthly': 'basic',
  'com.demo.sub.standard.monthly': 'standard',
  'com.demo.sub.premium.monthly': 'premium',
};

function notify() {
  listeners.forEach(l => l(currentEntitlement, subscriptionState));
}

export const SubEntService = {
  subscribe(listener: SubEntListener) {
    listeners.add(listener);
    listener(currentEntitlement, subscriptionState);
    return () => listeners.delete(listener);
  },

  getEntitlement: () => currentEntitlement,
  getSubscriptionState: () => subscriptionState,
  getCredits: () => credits,
  hasEntitlement: (sku: string) => ownedEntitlements.has(sku),

  processReceipt(receipt: Receipt) {
    switch (receipt.productType) {
      case 'SUBSCRIPTION': {
        const tier = skuToTier[receipt.sku];
        if (!tier) break;

        if (receipt.cancelDate) {
          // Cancelled/expired
          if (currentEntitlement?.tier === tier) {
            currentEntitlement = null;
            subscriptionState = 'expired';
            console.log(`[SubEnt] Revoked tier: ${tier}`);
            this.broadcastEntitlementChange(null);
          }
        } else if (receipt.gracePeriodEndDate) {
          // Grace period — retain access but flag state
          const graceEnd = new Date(receipt.gracePeriodEndDate);
          if (graceEnd > new Date()) {
            currentEntitlement = TIER_ENTITLEMENTS[tier];
            subscriptionState = 'grace_period';
            console.log(`[SubEnt] Grace period active for ${tier}, ends ${receipt.gracePeriodEndDate}`);
            this.broadcastEntitlementChange(currentEntitlement);
          } else {
            // Grace period expired
            currentEntitlement = null;
            subscriptionState = 'expired';
            console.log(`[SubEnt] Grace period expired for ${tier}`);
            this.broadcastEntitlementChange(null);
          }
        } else if (receipt.isTrial) {
          // Free trial — full tier access
          currentEntitlement = TIER_ENTITLEMENTS[tier];
          subscriptionState = 'trial';
          console.log(`[SubEnt] Free trial active: ${tier}`);
          this.broadcastEntitlementChange(currentEntitlement);
        } else {
          // Active paid subscription
          currentEntitlement = TIER_ENTITLEMENTS[tier];
          subscriptionState = 'active';
          console.log(`[SubEnt] Active subscription: ${tier}`);
          this.broadcastEntitlementChange(currentEntitlement);
        }
        break;
      }
      case 'ENTITLED': {
        if (!receipt.cancelDate) {
          ownedEntitlements.add(receipt.sku);
          if (receipt.sku === 'com.demo.ent.lifetime') {
            currentEntitlement = TIER_ENTITLEMENTS.premium;
            subscriptionState = 'active';
            this.broadcastEntitlementChange(currentEntitlement);
          }
          console.log(`[SubEnt] Entitlement granted: ${receipt.sku}`);
        } else {
          ownedEntitlements.delete(receipt.sku);
          console.log(`[SubEnt] Entitlement revoked: ${receipt.sku}`);
        }
        break;
      }
      case 'CONSUMABLE': {
        if (!receipt.cancelDate) {
          if (receipt.sku === 'com.demo.cons.credits.10') credits += 10;
          console.log(`[SubEnt] Consumable fulfilled: ${receipt.sku}, credits: ${credits}`);
        }
        break;
      }
    }
    notify();
  },

  broadcastEntitlementChange(entitlement: EntitlementLevel | null) {
    // Production: sendBroadcast(new Intent("com.amazon.tv.launcher.ENTITLEMENT_CHANGE"))
    console.log('[SubEnt] Broadcast → Fire TV Launcher:', entitlement ? `ACTIVE:${entitlement.tier}` : 'NONE');
  },

  canStream(requiredQuality: 'SD' | 'HD' | '4K'): boolean {
    if (!currentEntitlement) return false;
    const rank = {SD: 1, HD: 2, '4K': 3};
    return rank[currentEntitlement.quality] >= rank[requiredQuality];
  },
};
