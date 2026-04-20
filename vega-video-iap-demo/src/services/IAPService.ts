/**
 * IAPService — Simulates Amazon Appstore IAP SDK (PurchasingService)
 *
 * Now includes free trial and grace period handling.
 */
import {Product, Receipt, UserData, SKU_CATALOG} from '../types/iap';

type IAPListener = {
  onUserData: (data: UserData) => void;
  onProductData: (products: Product[]) => void;
  onPurchaseResponse: (receipt: Receipt | null, status: string) => void;
  onPurchaseUpdates: (receipts: Receipt[], hasMore: boolean) => void;
  onModifySubscription: (oldSku: string, newReceipt: Receipt | null, status: string) => void;
};

let listener: IAPListener | null = null;
const purchasedReceipts: Receipt[] = [];
const fulfillmentStatus = new Map<string, 'FULFILLED' | 'UNAVAILABLE'>();
let receiptCounter = 0;

export const IAPService = {
  registerListener(l: IAPListener) {
    listener = l;
    console.log('[IAP] Listener registered');
  },

  getUserData() {
    setTimeout(() => {
      listener?.onUserData({
        userId: 'demo-user-' + Math.random().toString(36).slice(2, 8),
        marketplace: 'US',
      });
    }, 200);
  },

  getProductData(skus: string[]) {
    setTimeout(() => {
      const products = SKU_CATALOG.filter(p => skus.includes(p.sku));
      listener?.onProductData(products);
    }, 300);
  },

  purchase(sku: string) {
    setTimeout(() => {
      const product = SKU_CATALOG.find(p => p.sku === sku);
      if (!product) {
        listener?.onPurchaseResponse(null, 'INVALID_SKU');
        return;
      }
      if (product.productType === 'ENTITLED') {
        const existing = purchasedReceipts.find(r => r.sku === sku && !r.cancelDate);
        if (existing) {
          listener?.onPurchaseResponse(existing, 'ALREADY_PURCHASED');
          return;
        }
      }

      // Determine if this is a free trial start
      const isTrial = product.productType === 'SUBSCRIPTION' && (product.freeTrialDays ?? 0) > 0;
      const now = new Date();

      const receipt: Receipt = {
        receiptId: `rcpt-${++receiptCounter}-${Date.now()}`,
        sku,
        productType: product.productType,
        purchaseDate: now.toISOString(),
        cancelDate: null,
        isTrial,
        gracePeriodEndDate: null,
        ...(product.productType === 'SUBSCRIPTION' && {
          subscriptionPeriod: {
            startDate: now.toISOString(),
            endDate: null, // null = active
          },
        }),
      };
      purchasedReceipts.push(receipt);
      listener?.onPurchaseResponse(receipt, 'SUCCESSFUL');
    }, 500);
  },

  getPurchaseUpdates(reset: boolean) {
    setTimeout(() => {
      listener?.onPurchaseUpdates(reset ? [...purchasedReceipts] : purchasedReceipts.slice(-5), false);
    }, 200);
  },

  notifyFulfillment(receiptId: string, status: 'FULFILLED' | 'UNAVAILABLE') {
    const existing = fulfillmentStatus.get(receiptId);
    if (existing) {
      console.log(`[IAP] notifyFulfillment REJECTED: ${receiptId} already ${existing}, cannot change to ${status} (IMMUTABLE)`);
      return {accepted: false, reason: 'IMMUTABLE', existingStatus: existing};
    }
    fulfillmentStatus.set(receiptId, status);
    if (status === 'UNAVAILABLE') {
      const receipt = purchasedReceipts.find(r => r.receiptId === receiptId);
      if (receipt) receipt.cancelDate = new Date().toISOString();
    }
    console.log(`[IAP] Fulfillment: ${receiptId} → ${status}`);
    return {accepted: true, status};
  },

  getFulfillmentStatus: (receiptId: string) => fulfillmentStatus.get(receiptId) ?? null,

  isFulfilled: (receiptId: string) => fulfillmentStatus.get(receiptId) === 'FULFILLED',

  modifySubscription(newSku: string, prorationMode: 'IMMEDIATE' | 'DEFERRED') {
    setTimeout(() => {
      const activeSub = purchasedReceipts.find(
        r => r.productType === 'SUBSCRIPTION' && !r.cancelDate,
      );
      if (!activeSub) {
        listener?.onModifySubscription('', null, 'NO_ACTIVE_SUBSCRIPTION');
        return;
      }
      const oldSku = activeSub.sku;
      if (prorationMode === 'IMMEDIATE') {
        activeSub.cancelDate = new Date().toISOString();
      }
      const product = SKU_CATALOG.find(p => p.sku === newSku);
      if (!product) {
        listener?.onModifySubscription(oldSku, null, 'INVALID_SKU');
        return;
      }
      const newReceipt: Receipt = {
        receiptId: `rcpt-${++receiptCounter}-${Date.now()}`,
        sku: newSku,
        productType: 'SUBSCRIPTION',
        purchaseDate: new Date().toISOString(),
        cancelDate: null,
        isTrial: false, // upgrades are never trials
        gracePeriodEndDate: null,
        subscriptionPeriod: {startDate: new Date().toISOString(), endDate: null},
      };
      purchasedReceipts.push(newReceipt);
      listener?.onModifySubscription(oldSku, newReceipt, 'SUCCESSFUL');
    }, 500);
  },

  /** Simulate entering grace period (for demo purposes) */
  simulateGracePeriod(receiptId: string) {
    const receipt = purchasedReceipts.find(r => r.receiptId === receiptId);
    if (receipt) {
      const graceEnd = new Date();
      graceEnd.setDate(graceEnd.getDate() + 3); // 3-day grace period
      receipt.gracePeriodEndDate = graceEnd.toISOString();
      console.log(`[IAP] Grace period started for ${receiptId}, ends ${receipt.gracePeriodEndDate}`);
      listener?.onPurchaseUpdates([receipt], false);
    }
  },

  /** Simulate trial expiry converting to paid (for demo purposes) */
  simulateTrialConversion(receiptId: string) {
    const receipt = purchasedReceipts.find(r => r.receiptId === receiptId);
    if (receipt) {
      receipt.isTrial = false;
      console.log(`[IAP] Trial converted to paid: ${receiptId}`);
      listener?.onPurchaseUpdates([receipt], false);
    }
  },

  /**
   * Test: Verify notifyFulfillment immutability.
   * 1. Purchase a subscription
   * 2. Send FULFILLED
   * 3. Send UNAVAILABLE on same receipt
   * 4. Check if subscription is still active
   *
   * Run on device: IAPService.testFulfillmentImmutability()
   */
  async testFulfillmentImmutability(): Promise<{passed: boolean; log: string[]}> {
    const log: string[] = [];
    const push = (msg: string) => { log.push(msg); console.log(`[IMMUTABILITY TEST] ${msg}`); };

    push('=== notifyFulfillment Immutability Test ===');

    // Step 1: Create a test receipt
    const receipt: Receipt = {
      receiptId: `test-immutable-${Date.now()}`,
      sku: 'com.demo.subscription.basic',
      productType: 'SUBSCRIPTION',
      purchaseDate: new Date().toISOString(),
      cancelDate: null,
      isTrial: false,
      gracePeriodEndDate: null,
      subscriptionPeriod: {startDate: new Date().toISOString(), endDate: null},
    };
    purchasedReceipts.push(receipt);
    push(`1. Created receipt: ${receipt.receiptId}`);

    // Step 2: Send FULFILLED
    const r1 = IAPService.notifyFulfillment(receipt.receiptId, 'FULFILLED');
    push(`2. notifyFulfillment(FULFILLED) → accepted: ${r1.accepted}`);

    // Step 3: Send UNAVAILABLE on same receipt
    const r2 = IAPService.notifyFulfillment(receipt.receiptId, 'UNAVAILABLE');
    push(`3. notifyFulfillment(UNAVAILABLE) → accepted: ${r2.accepted}, reason: ${(r2 as any).reason ?? 'n/a'}`);

    // Step 4: Check state
    const finalStatus = IAPService.getFulfillmentStatus(receipt.receiptId);
    const stillActive = !receipt.cancelDate;
    push(`4. Final status: ${finalStatus}, subscription active: ${stillActive}`);

    const passed = finalStatus === 'FULFILLED' && stillActive && !r2.accepted;
    push(passed
      ? '✅ PASSED — UNAVAILABLE was rejected, subscription still active'
      : '❌ FAILED — immutability NOT enforced');

    // Cleanup
    const idx = purchasedReceipts.indexOf(receipt);
    if (idx >= 0) purchasedReceipts.splice(idx, 1);
    fulfillmentStatus.delete(receipt.receiptId);

    return {passed, log};
  },
};
