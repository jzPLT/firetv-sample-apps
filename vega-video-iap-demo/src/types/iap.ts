// ── IAP Types ──

export type ProductType = 'CONSUMABLE' | 'ENTITLED' | 'SUBSCRIPTION';

export type SubscriptionTier = 'basic' | 'standard' | 'premium';

export interface Product {
  sku: string;
  title: string;
  description: string;
  price: string;
  productType: ProductType;
  tier?: SubscriptionTier;
  freeTrialDays?: number;
}

export interface Receipt {
  receiptId: string;
  sku: string;
  productType: ProductType;
  purchaseDate: string;
  cancelDate: string | null;
  subscriptionPeriod?: {startDate: string; endDate: string | null};
  isTrial?: boolean;
  gracePeriodEndDate?: string | null;
}

export interface UserData {
  userId: string;
  marketplace: string;
}

// ── SubEnt Types ──

export type SubscriptionState = 'active' | 'trial' | 'grace_period' | 'expired' | 'none';

export interface EntitlementLevel {
  tier: SubscriptionTier;
  features: string[];
  maxStreams: number;
  quality: 'SD' | 'HD' | '4K';
}

export const TIER_ENTITLEMENTS: Record<SubscriptionTier, EntitlementLevel> = {
  basic: {
    tier: 'basic',
    features: ['ad_supported', 'single_device'],
    maxStreams: 1,
    quality: 'SD',
  },
  standard: {
    tier: 'standard',
    features: ['ad_free', 'multi_device', 'downloads'],
    maxStreams: 3,
    quality: 'HD',
  },
  premium: {
    tier: 'premium',
    features: ['ad_free', 'multi_device', 'downloads', 'live_events', 'dolby_atmos'],
    maxStreams: 5,
    quality: '4K',
  },
};

// ── SKU Catalog ──

export const SKU_CATALOG: Product[] = [
  // Subscriptions (tiered) — with free trials
  {sku: 'com.demo.sub.basic.monthly', title: 'Basic Monthly', description: 'SD streaming, 1 device', price: '$4.99', productType: 'SUBSCRIPTION', tier: 'basic', freeTrialDays: 7},
  {sku: 'com.demo.sub.standard.monthly', title: 'Standard Monthly', description: 'HD streaming, 3 devices', price: '$9.99', productType: 'SUBSCRIPTION', tier: 'standard', freeTrialDays: 7},
  {sku: 'com.demo.sub.premium.monthly', title: 'Premium Monthly', description: '4K + Dolby Atmos, 5 devices', price: '$14.99', productType: 'SUBSCRIPTION', tier: 'premium', freeTrialDays: 14},
  // Entitlement
  {sku: 'com.demo.ent.lifetime', title: 'Lifetime Access', description: 'Permanent premium unlock', price: '$99.99', productType: 'ENTITLED'},
  // Consumable
  {sku: 'com.demo.cons.rental.48h', title: '48h Movie Rental', description: 'Rent any title for 48 hours', price: '$3.99', productType: 'CONSUMABLE'},
  {sku: 'com.demo.cons.credits.10', title: '10 Credits Pack', description: 'Use credits to rent or buy', price: '$9.99', productType: 'CONSUMABLE'},
];
