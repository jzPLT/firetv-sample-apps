#!/bin/bash
set -e
VPT="/Users/jeffzhzh/vega/sdk/vega-sdk/main/0.22.6759/packages/VegaPackagingTool/VegaPackagingTool-1.0.10682.0/AL2_x86_64/DEV.STD.PTHREAD/build/aarch64-Darwin/bin/vpt"
VPKG="build/armv7-debug/vega-webview-iap-demo_armv7.vpkg"
cd "$(dirname "$0")"

echo "🔑 Signing $VPKG with DevTest cert..."
"$VPT" pull --json-digest "$VPKG" /tmp/digest.json
"$VPT" sign /tmp/digest.json key.pem cert.pem /tmp/digest.json.sig
"$VPT" push --json-signature /tmp/digest.json.sig "$VPKG"
echo "✅ Signed. Upload this file to DevTest console:"
echo "   $(pwd)/$VPKG"
