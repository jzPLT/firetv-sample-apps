import React, {useEffect, useState} from 'react';
import {View, Text, Pressable, ScrollView, StyleSheet} from 'react-native';
import {IAPService} from '../services/IAPService';
import {SubEntService} from '../services/SubEntService';
import {Product, EntitlementLevel, SubscriptionState, SKU_CATALOG} from '../types/iap';

interface Props {
  navigation: any;
}

const STATE_LABELS: Record<SubscriptionState, {label: string; color: string}> = {
  active: {label: '● Active', color: '#4ECDC4'},
  trial: {label: '● Free Trial', color: '#FFD700'},
  grace_period: {label: '⚠ Grace Period', color: '#FF6B6B'},
  expired: {label: '○ Expired', color: '#666'},
  none: {label: '○ No Plan', color: '#666'},
};

export const StoreScreen: React.FC<Props> = ({navigation}) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [entitlement, setEntitlement] = useState<EntitlementLevel | null>(null);
  const [subState, setSubState] = useState<SubscriptionState>('none');
  const [credits, setCredits] = useState(0);
  const [lastAction, setLastAction] = useState('');

  useEffect(() => {
    IAPService.registerListener({
      onUserData: data => console.log('[Store] User:', data.userId, data.marketplace),
      onProductData: prods => setProducts(prods),
      onPurchaseResponse: (receipt, status) => {
        if (receipt && status === 'SUCCESSFUL') {
          SubEntService.processReceipt(receipt);
          IAPService.notifyFulfillment(receipt.receiptId, 'FULFILLED');
          const trialNote = receipt.isTrial ? ' (Free Trial Started!)' : '';
          setLastAction(`✅ Purchased: ${receipt.sku}${trialNote}`);
        } else if (status === 'ALREADY_PURCHASED') {
          setLastAction(`ℹ️ Already owned: ${receipt?.sku}`);
        } else {
          setLastAction(`❌ Failed: ${status}`);
        }
      },
      onPurchaseUpdates: (receipts, _hasMore) => {
        receipts.forEach(r => SubEntService.processReceipt(r));
      },
      onModifySubscription: (oldSku, newReceipt, status) => {
        if (newReceipt && status === 'SUCCESSFUL') {
          SubEntService.processReceipt(newReceipt);
          IAPService.notifyFulfillment(newReceipt.receiptId, 'FULFILLED');
          setLastAction(`🔄 Switched: ${oldSku} → ${newReceipt.sku}`);
        }
      },
    });

    IAPService.getUserData();
    IAPService.getProductData(SKU_CATALOG.map(p => p.sku));
    IAPService.getPurchaseUpdates(true);

    return SubEntService.subscribe((ent, state) => {
      setEntitlement(ent);
      setSubState(state);
      setCredits(SubEntService.getCredits());
    });
  }, []);

  const subs = products.filter(p => p.productType === 'SUBSCRIPTION');
  const ents = products.filter(p => p.productType === 'ENTITLED');
  const cons = products.filter(p => p.productType === 'CONSUMABLE');
  const stateInfo = STATE_LABELS[subState];

  const renderProduct = (product: Product) => {
    const isCurrentTier = entitlement && product.tier === entitlement.tier;
    return (
      <Pressable
        key={product.sku}
        style={[styles.card, isCurrentTier && styles.cardActive]}
        onPress={() => {
          if (isCurrentTier) return;
          if (entitlement && product.productType === 'SUBSCRIPTION') {
            IAPService.modifySubscription(product.sku, 'IMMEDIATE');
          } else {
            IAPService.purchase(product.sku);
          }
        }}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{product.title}</Text>
          <Text style={styles.cardPrice}>{product.price}</Text>
        </View>
        <Text style={styles.cardDesc}>{product.description}</Text>
        {product.freeTrialDays && !isCurrentTier && !entitlement && (
          <Text style={styles.trialBadge}>🎁 {product.freeTrialDays}-day free trial</Text>
        )}
        {isCurrentTier && (
          <Text style={styles.currentBadge}>
            ✓ Current Plan {subState === 'trial' ? '(Trial)' : subState === 'grace_period' ? '(Grace Period)' : ''}
          </Text>
        )}
        {product.tier && !isCurrentTier && entitlement && (
          <Text style={styles.switchLabel}>
            {['basic', 'standard', 'premium'].indexOf(product.tier) >
            ['basic', 'standard', 'premium'].indexOf(entitlement.tier)
              ? '⬆ Upgrade' : '⬇ Downgrade'}
          </Text>
        )}
      </Pressable>
    );
  };

  return (
    <ScrollView style={styles.container}>
      {/* Status bar */}
      <View style={styles.statusBar}>
        <View style={styles.statusRow}>
          <Text style={styles.statusText}>
            Tier: {entitlement ? `${entitlement.tier.toUpperCase()} (${entitlement.quality})` : 'None'}
            {'  |  '}Credits: {credits}
          </Text>
          <Text style={[styles.stateBadge, {color: stateInfo.color}]}>{stateInfo.label}</Text>
        </View>
        {subState === 'grace_period' && (
          <Text style={styles.graceWarning}>
            ⚠ Payment failed — you have 3 days to update your payment method before access is revoked.
          </Text>
        )}
        {subState === 'trial' && (
          <Text style={styles.trialInfo}>
            🎁 Free trial active — you'll be charged when the trial ends unless you cancel.
          </Text>
        )}
        {lastAction ? <Text style={styles.lastAction}>{lastAction}</Text> : null}
      </View>

      {/* Entitlement features */}
      {entitlement && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Features</Text>
          <View style={styles.featureRow}>
            {entitlement.features.map(f => (
              <View key={f} style={styles.featureChip}>
                <Text style={styles.featureText}>{f.replace(/_/g, ' ')}</Text>
              </View>
            ))}
            <View style={styles.featureChip}>
              <Text style={styles.featureText}>Max {entitlement.maxStreams} streams</Text>
            </View>
          </View>
        </View>
      )}

      {/* Subscriptions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📺 Subscription Plans</Text>
        {subs.map(renderProduct)}
      </View>

      {/* Entitlements */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🔓 One-Time Purchases</Text>
        {ents.map(renderProduct)}
      </View>

      {/* Consumables */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🎟 Consumables</Text>
        {cons.map(renderProduct)}
      </View>

      <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
        <Text style={styles.backBtnText}>← Back to Player</Text>
      </Pressable>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#0a0a0a'},
  statusBar: {backgroundColor: '#1a1a2e', padding: 16, borderBottomWidth: 1, borderBottomColor: '#333'},
  statusRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  statusText: {color: '#FF9900', fontSize: 18, fontWeight: 'bold'},
  stateBadge: {fontSize: 14, fontWeight: 'bold'},
  graceWarning: {color: '#FF6B6B', fontSize: 13, marginTop: 8, backgroundColor: '#2a1a1a', padding: 8, borderRadius: 6},
  trialInfo: {color: '#FFD700', fontSize: 13, marginTop: 8, backgroundColor: '#2a2a1a', padding: 8, borderRadius: 6},
  lastAction: {color: '#aaa', fontSize: 14, marginTop: 4},
  section: {padding: 16},
  sectionTitle: {color: '#fff', fontSize: 22, fontWeight: 'bold', marginBottom: 12},
  card: {backgroundColor: '#1a1a1a', borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 2, borderColor: '#333'},
  cardActive: {borderColor: '#FF9900', backgroundColor: '#1a1a0a'},
  cardHeader: {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6},
  cardTitle: {color: '#fff', fontSize: 18, fontWeight: 'bold'},
  cardPrice: {color: '#4ECDC4', fontSize: 18, fontWeight: 'bold'},
  cardDesc: {color: '#999', fontSize: 14},
  trialBadge: {color: '#FFD700', fontSize: 13, fontWeight: 'bold', marginTop: 6},
  currentBadge: {color: '#FF9900', fontSize: 14, fontWeight: 'bold', marginTop: 8},
  switchLabel: {color: '#4ECDC4', fontSize: 14, marginTop: 8},
  featureRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  featureChip: {backgroundColor: '#2a2a3a', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16},
  featureText: {color: '#4ECDC4', fontSize: 13, textTransform: 'capitalize'},
  backBtn: {margin: 16, padding: 14, backgroundColor: '#333', borderRadius: 8, alignItems: 'center'},
  backBtnText: {color: '#fff', fontSize: 16},
});
