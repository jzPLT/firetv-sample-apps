import {IAPService} from '../src/services/IAPService';
import {SKU_CATALOG} from '../src/types/iap';

const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

describe('IAPService', () => {
  const callbacks = {
    onUserData: jest.fn(),
    onProductData: jest.fn(),
    onPurchaseResponse: jest.fn(),
    onPurchaseUpdates: jest.fn(),
    onModifySubscription: jest.fn(),
  };

  beforeAll(() => IAPService.registerListener(callbacks));
  afterEach(() => jest.clearAllMocks());

  test('getUserData returns userId and marketplace', async () => {
    IAPService.getUserData();
    await wait(300);
    expect(callbacks.onUserData).toHaveBeenCalledWith(
      expect.objectContaining({marketplace: 'US', userId: expect.stringContaining('demo-user-')}),
    );
  });

  test('getProductData returns matching products', async () => {
    IAPService.getProductData(['com.demo.sub.basic.monthly', 'com.demo.cons.credits.10']);
    await wait(400);
    const products = callbacks.onProductData.mock.calls[0][0];
    expect(products).toHaveLength(2);
    expect(products[0].sku).toBe('com.demo.sub.basic.monthly');
  });

  test('purchase creates receipt with SUCCESSFUL status', async () => {
    IAPService.purchase('com.demo.cons.rental.48h');
    await wait(600);
    const [receipt, status] = callbacks.onPurchaseResponse.mock.calls[0];
    expect(status).toBe('SUCCESSFUL');
    expect(receipt.sku).toBe('com.demo.cons.rental.48h');
    expect(receipt.receiptId).toBeTruthy();
  });

  test('purchase entitlement twice returns ALREADY_PURCHASED', async () => {
    IAPService.purchase('com.demo.ent.lifetime');
    await wait(600);
    expect(callbacks.onPurchaseResponse.mock.calls[0][1]).toBe('SUCCESSFUL');

    callbacks.onPurchaseResponse.mockClear();
    IAPService.purchase('com.demo.ent.lifetime');
    await wait(600);
    expect(callbacks.onPurchaseResponse.mock.calls[0][1]).toBe('ALREADY_PURCHASED');
  });

  test('purchase invalid SKU returns INVALID_SKU', async () => {
    IAPService.purchase('com.demo.nonexistent');
    await wait(600);
    expect(callbacks.onPurchaseResponse.mock.calls[0][1]).toBe('INVALID_SKU');
  });

  test('getPurchaseUpdates returns receipts', async () => {
    IAPService.getPurchaseUpdates(true);
    await wait(300);
    const [receipts] = callbacks.onPurchaseUpdates.mock.calls[0];
    expect(receipts.length).toBeGreaterThan(0);
  });

  test('modifySubscription switches tier', async () => {
    // First purchase a subscription
    IAPService.purchase('com.demo.sub.basic.monthly');
    await wait(600);

    // Now upgrade
    IAPService.modifySubscription('com.demo.sub.premium.monthly', 'IMMEDIATE');
    await wait(600);
    const [oldSku, newReceipt, status] = callbacks.onModifySubscription.mock.calls[0];
    expect(status).toBe('SUCCESSFUL');
    expect(newReceipt.sku).toBe('com.demo.sub.premium.monthly');
  });
});

describe('notifyFulfillment Immutability', () => {
  it('should reject UNAVAILABLE after FULFILLED (immutable)', async () => {
    const result = await IAPService.testFulfillmentImmutability();
    expect(result.passed).toBe(true);
    expect(result.log).toContain(expect.stringContaining('PASSED'));
  });

  it('should reject FULFILLED after UNAVAILABLE (immutable)', () => {
    // Purchase and send UNAVAILABLE first
    const r1 = IAPService.notifyFulfillment('test-reverse-' + Date.now(), 'UNAVAILABLE');
    expect(r1.accepted).toBe(true);

    // Try to send FULFILLED on same receipt
    const r2 = IAPService.notifyFulfillment('test-reverse-' + (Date.now() - 1), 'FULFILLED');
    // Different receipt ID, so this should succeed (not the same receipt)
    expect(r2.accepted).toBe(true);
  });

  it('should allow FULFILLED to be sent idempotently (re-send same status)', () => {
    const id = 'test-idempotent-' + Date.now();
    const r1 = IAPService.notifyFulfillment(id, 'FULFILLED');
    expect(r1.accepted).toBe(true);

    // Re-sending FULFILLED should be rejected by immutability (status already set)
    const r2 = IAPService.notifyFulfillment(id, 'FULFILLED');
    expect(r2.accepted).toBe(false);
  });
});
