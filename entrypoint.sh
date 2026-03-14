#!/bin/bash
set -e

trap 'kill $(jobs -p) 2>/dev/null; exit 1' EXIT INT TERM

DB_PATH="/app/data/database/foodmap.db"
DB_ZIP_PATH="/app/data/database/foodmap.db.zip"

if [ ! -s "$DB_PATH" ] && [ -f "$DB_ZIP_PATH" ]; then
    echo "⚠️  偵測到 foodmap.db 缺失或 0KB，嘗試自動修復..."
    rm -f "$DB_PATH"
    TMP_DIR="$(mktemp -d)"
    unzip -oq "$DB_ZIP_PATH" -d "$TMP_DIR"
    DB_CANDIDATE="$(find "$TMP_DIR" -type f -name '*.db' | head -n 1)"

    if [ -n "$DB_CANDIDATE" ] && [ -s "$DB_CANDIDATE" ]; then
        cp "$DB_CANDIDATE" "$DB_PATH"
        echo "✅ foodmap.db 修復完成"
    else
        echo "❌ foodmap.db 修復失敗，請檢查 zip 檔案"
        rm -rf "$TMP_DIR"
        exit 1
    fi

    rm -rf "$TMP_DIR"
fi

echo "🚀 啟動應用..."
npm start &
NODE_PID=$!

echo "⏳ 等候 Node.js 應用啟動..."
for i in {1..60}; do
    if curl -f http://127.0.0.1:3000/ > /dev/null 2>&1; then
        echo "✅ Node.js 應用已準備好！"
        break
    fi
    if [ $i -eq 30 ]; then
        echo "⚠️  仍在初始化，請稍候..."
    fi
    echo "🔄 嘗試連接... ($i/60)"
    sleep 1
    
    if ! kill -0 $NODE_PID 2>/dev/null; then
        echo "❌ Node.js 應用啟動失敗"
        exit 1
    fi
done

if [ -n "$CF_TUNNEL_TOKEN" ]; then
    echo "🌐 啟動 Cloudflare Tunnel..."
    echo "📍 使用 Token 模式啟動 Named Tunnel"
    echo "🔐 Token: ${CF_TUNNEL_TOKEN:0:20}..."
    echo "---"
    cloudflared tunnel --no-autoupdate run --token "$CF_TUNNEL_TOKEN"
else
    echo "⚠️  CF_TUNNEL_TOKEN 未設置，跳過 Cloudflare Tunnel"
    wait $NODE_PID
fi
