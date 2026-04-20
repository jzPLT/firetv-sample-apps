const DEVELOPER_SECRET = 'YOUR_DEVELOPER_SECRET_HERE';
const RVS_BASE = 'https://appstore-sdk.amazon.com/version/1.0';

interface ReceiptVerification {
  valid: boolean;
  purchaseDate: string | null;
  cancelDate: string | null;
  renewalDate: string | null;
  productType: string | null;
  termSku: string | null;
}

export async function verifyReceipt(userId: string, receiptId: string): Promise<ReceiptVerification> {
  const url = `${RVS_BASE}/verifyReceiptId/developer/${DEVELOPER_SECRET}/user/${userId}/receiptId/${receiptId}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return { valid: false, purchaseDate: null, cancelDate: null, renewalDate: null, productType: null, termSku: null };
    const data = await res.json();
    return {
      valid: true,
      purchaseDate: data.purchaseDate ?? null,
      cancelDate: data.cancelDate ?? null,
      renewalDate: data.renewalDate ?? null,
      productType: data.productType ?? null,
      termSku: data.termSku ?? null,
    };
  } catch {
    return { valid: false, purchaseDate: null, cancelDate: null, renewalDate: null, productType: null, termSku: null };
  }
}

export async function verifySubscriptionStatus(userId: string, receiptId: string): Promise<ReceiptVerification> {
  const url = `${RVS_BASE}/subscription/developer/${DEVELOPER_SECRET}/user/${userId}/receiptId/${receiptId}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return { valid: false, purchaseDate: null, cancelDate: null, renewalDate: null, productType: null, termSku: null };
    const data = await res.json();
    return {
      valid: data.status === 'ACTIVE',
      purchaseDate: data.purchaseDate ?? null,
      cancelDate: data.cancelDate ?? null,
      renewalDate: data.renewalDate ?? null,
      productType: data.productType ?? null,
      termSku: data.termSku ?? null,
    };
  } catch {
    return { valid: false, purchaseDate: null, cancelDate: null, renewalDate: null, productType: null, termSku: null };
  }
}
