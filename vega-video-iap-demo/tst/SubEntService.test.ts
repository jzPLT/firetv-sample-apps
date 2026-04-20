import {SubEntService} from '../src/services/SubEntService';
import {Receipt} from '../src/types/iap';

const makeReceipt = (overrides: Partial<Receipt>): Receipt => ({
  receiptId: `test-${Date.now()}-${Math.random()}`,
  sku: 'com.demo.sub.basic.monthly',
  productType: 'SUBSCRIPTION',
  purchaseDate: new Date().toISOString(),
  cancelDate: null,
  isTrial: false,
  gracePeriodEndDate: null,
  subscriptionPeriod: {startDate: new Date().toISOString(), endDate: null},
  ...overrides,
});

describe('SubEntService', () => {
  test('processReceipt grants subscription entitlement', () => {
    SubEntService.processReceipt(makeReceipt({sku: 'com.demo.sub.standard.monthly'}));
    const ent = SubEntService.getEntitlement();
    expect(ent).not.toBeNull();
    expect(ent!.tier).toBe('standard');
    expect(ent!.quality).toBe('HD');
    expect(SubEntService.getSubscriptionState()).toBe('active');
  });

  test('processReceipt revokes on cancellation', () => {
    SubEntService.processReceipt(makeReceipt({sku: 'com.demo.sub.standard.monthly'}));
    SubEntService.processReceipt(makeReceipt({sku: 'com.demo.sub.standard.monthly', cancelDate: new Date().toISOString()}));
    expect(SubEntService.getEntitlement()).toBeNull();
    expect(SubEntService.getSubscriptionState()).toBe('expired');
  });

  test('free trial grants full tier access with trial state', () => {
    SubEntService.processReceipt(makeReceipt({sku: 'com.demo.sub.premium.monthly', isTrial: true}));
    expect(SubEntService.getEntitlement()!.tier).toBe('premium');
    expect(SubEntService.getEntitlement()!.quality).toBe('4K');
    expect(SubEntService.getSubscriptionState()).toBe('trial');
  });

  test('grace period retains access with warning state', () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 3);
    SubEntService.processReceipt(makeReceipt({
      sku: 'com.demo.sub.standard.monthly',
      gracePeriodEndDate: futureDate.toISOString(),
    }));
    expect(SubEntService.getEntitlement()!.tier).toBe('standard');
    expect(SubEntService.getSubscriptionState()).toBe('grace_period');
  });

  test('expired grace period revokes access', () => {
    SubEntService.processReceipt(makeReceipt({sku: 'com.demo.sub.standard.monthly'})); // activate first
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 1);
    SubEntService.processReceipt(makeReceipt({
      sku: 'com.demo.sub.standard.monthly',
      gracePeriodEndDate: pastDate.toISOString(),
    }));
    expect(SubEntService.getEntitlement()).toBeNull();
    expect(SubEntService.getSubscriptionState()).toBe('expired');
  });

  test('canStream checks quality level', () => {
    SubEntService.processReceipt(makeReceipt({sku: 'com.demo.sub.basic.monthly'}));
    expect(SubEntService.canStream('SD')).toBe(true);
    expect(SubEntService.canStream('HD')).toBe(false);

    SubEntService.processReceipt(makeReceipt({sku: 'com.demo.sub.premium.monthly'}));
    expect(SubEntService.canStream('4K')).toBe(true);
  });

  test('consumable adds credits', () => {
    const before = SubEntService.getCredits();
    SubEntService.processReceipt(makeReceipt({sku: 'com.demo.cons.credits.10', productType: 'CONSUMABLE'}));
    expect(SubEntService.getCredits()).toBe(before + 10);
  });

  test('lifetime entitlement grants premium', () => {
    SubEntService.processReceipt(makeReceipt({sku: 'com.demo.ent.lifetime', productType: 'ENTITLED'}));
    expect(SubEntService.getEntitlement()!.tier).toBe('premium');
    expect(SubEntService.getSubscriptionState()).toBe('active');
  });

  test('subscribe listener receives state updates', () => {
    const listener = jest.fn();
    const unsub = SubEntService.subscribe(listener);
    expect(listener).toHaveBeenCalledTimes(1);

    SubEntService.processReceipt(makeReceipt({sku: 'com.demo.sub.basic.monthly', isTrial: true}));
    expect(listener).toHaveBeenLastCalledWith(expect.objectContaining({tier: 'basic'}), 'trial');

    unsub();
  });
});
