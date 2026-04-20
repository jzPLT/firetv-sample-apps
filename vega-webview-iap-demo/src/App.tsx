import React, {useRef, useCallback} from 'react';
import {View, Text, StyleSheet} from 'react-native';

let WebView: any = null;
let PurchasingService: any = null;
let importErr: string | null = null;

try { WebView = require('@amazon-devices/webview').WebView; } catch (e: any) { importErr = 'WebView: ' + e.message; }
try { PurchasingService = require('@amazon-devices/keplerscript-appstore-iap-lib').PurchasingService; } catch (e: any) { importErr = (importErr ? importErr + '\n' : '') + 'IAP: ' + e.message; }

const SKUS = ['com.demo.sub.basic.monthly','com.demo.sub.standard.monthly','com.demo.sub.premium.monthly'];

export default function App() {
  const webViewRef = useRef<any>(null);

  const sendToWeb = useCallback((action: string, result: any, error?: string) => {
    const payload = JSON.stringify({action, result: result ?? null, error: error ?? null});
    webViewRef.current?.injectJavaScript(`window.__iapCallback(${payload});true;`);
  }, []);

  // RN drives init: call IAP SDK and push results to WebView
  const initIAP = useCallback(async () => {
    if (!PurchasingService) {
      iapFailed.current = true;
      sendToWeb('getUserData', null, 'IAP SDK not available');
      sendToWeb('getProductData', null, 'IAP SDK not available');
      return;
    }
    try { sendToWeb('getUserData', await PurchasingService.getUserData()); } catch (e: any) { sendToWeb('getUserData', null, e.message); }
    try { sendToWeb('getProductData', await PurchasingService.getProductData(SKUS)); } catch (e: any) { iapFailed.current = true; sendToWeb('getProductData', null, e.message); }
    try { sendToWeb('getPurchaseUpdates', await PurchasingService.getPurchaseUpdates(true)); } catch (e: any) { sendToWeb('getPurchaseUpdates', null, e.message); }
  }, [sendToWeb]);

  const iapFailed = useRef(false); // tracks if IAP SDK failed → use simulated purchases

  const onMessage = useCallback(async (event: any) => {
    let msg: any;
    try { msg = JSON.parse(event.nativeEvent.data); } catch { return; }
    if (msg.type !== 'iap_request') return;
    const {action, payload} = msg;

    // Simulated purchase when IAP SDK isn't available or failed
    if (iapFailed.current && (action === 'purchase' || action === 'modifySubscription')) {
      sendToWeb(action, {
        requestStatus: 'SUCCESSFUL',
        receipt: {sku: payload.sku, receiptId: 'sim-' + Date.now(), isTrial: false},
      });
      return;
    }

    try {
      let result: any;
      switch (action) {
        case 'purchase': result = await PurchasingService.purchase(payload.sku); break;
        case 'getUserData': result = await PurchasingService.getUserData(); break;
        case 'modifySubscription': result = await PurchasingService.modifySubscription(payload.sku, payload.prorationMode); break;
        case 'cancelSubscription': result = await PurchasingService.cancelSubscription(payload.sku); break;
        case 'notifyFulfillment': await PurchasingService.notifyFulfillment(payload.receiptId, payload.fulfillmentResult); result = {status: 'OK'}; break;
        default: sendToWeb(action, null, 'Unknown action: ' + action); return;
      }
      sendToWeb(action, result);
    } catch (e: any) { sendToWeb(action, null, e.message); }
  }, [sendToWeb]);

  if (importErr) return (
    <View style={s.err}>
      <Text style={s.errTitle}>Import Error</Text>
      <Text style={s.errMsg}>{importErr}</Text>
    </View>
  );

  return (
    <View style={s.root}>
      <WebView
        ref={webViewRef}
        source={{uri: 'file:///pkg/assets/html/store.html'}}
        javaScriptEnabled={true}
        allowFileAccess={true}
        domStorageEnabled={true}
        onMessage={onMessage}
        onLoad={() => {
          // Give WebView a moment to finish setup, then push IAP data
          setTimeout(() => initIAP(), 500);
        }}
        onError={(e: any) => console.log('WebView error:', e.nativeEvent?.description)}
        style={s.wv}
      />
    </View>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#0a0a0a'},
  wv: {flex: 1},
  err: {flex: 1, backgroundColor: '#1a0a0a', justifyContent: 'center', alignItems: 'center', padding: 40},
  errTitle: {color: '#ff6b6b', fontSize: 24, fontWeight: 'bold', marginBottom: 16},
  errMsg: {color: '#ff9999', fontSize: 16, textAlign: 'center'},
});
