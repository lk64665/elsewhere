#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p build/crypto
javac -d build/crypto src/dev/elsewhere/mobile/HandoffCrypto.java HandoffSelfTest.java
fixture="$(node -e 'const c=require("node:crypto"),salt=Buffer.alloc(16),iv=Buffer.alloc(12),key=c.pbkdf2Sync("cross-device fixture password",salt,310000,32,"sha256"),x=c.createCipheriv("aes-256-gcm",key,iv);x.setAAD(Buffer.from("elsewhere-sync-v1"));console.log(Buffer.concat([x.update("Elsewhere handoff fixture"),x.final(),x.getAuthTag()]).toString("base64"))')"
java -cp build/crypto dev.elsewhere.mobile.HandoffSelfTest "$fixture"
