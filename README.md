# 🐑 小羊要吃啥？

這是一款菜單機器人和解決你要吃什麼的 LINE Bot 機器人，幫你快速決定吃什麼。由 Nasir 開發，歡迎大家一起研究跟改進！

![Copyright](https://img.shields.io/badge/Copyright-2026%20Nasir-green)
![License](https://img.shields.io/badge/License-MIT-blue)
![Node.js](https://img.shields.io/badge/Node.js-v18%2B-green)

---

## 🎬 Demo 影片

> 📌 **點擊下方看看這個LINEBOT機器人要怎麼用吧：**

> **[▶️ 點我 Demo 影片](images/demo-full.mp4)**
>
> （內容：盲盒、吃什麼和傳統菜單的使用 DEMO）

*上面是完整的功能DEMO影片，包含盲盒、吃什麼和傳統菜單的使用DEMO*

---

## 💡 專題開發動機

哈囉，我是 **Nasir** 👋

這個是我的 LINE Bot 個人開發專案之一。說實話，最一開始的想法是想要建立一個**菜單搜集平台**。我的想法是，大家可以把手上已經有的菜單檔案上傳上來，這樣在 LINE Bot 上就會有很多種菜單，大家就可以共享，多方便啊！

但是，在實際開發的過程中，我發現了一個很大的問題——這種蒐集菜單的方式**實在是太慢了**。光是等使用者慢慢上傳菜單，根本沒辦法快速累積龐大的菜單資料庫。所以我就改變了思路，開發出了現在的 **「盲盒」** 和 **「吃什麼」** 兩個核心功能，而這兩個功能確實便利了許多人解決「午餐要吃什麼」這個大難題！

**盲盒**是什麼呢？簡單來說，當你真的想不到要吃什麼的時候，盲盒就能幫你解決這個難題。利用定位功能，這個bot 就能找到你附近美食給你。而且如果喜歡，還可以一直換，直到找到喜歡的！ 

**吃什麼**，你可以依據自己想要的地區，然後選擇要吃什麼喝什麼。

無論是盲盒還是吃什麼，我都有加入 Google Map 的連結，所以只要點一下，就能直接連結到google map 的那間餐廳，超級方便！

---

## 🌍 為什麼決定開源？

說到開源的原因，其實我現在面臨了一個滿實際的問題。我是一個租屋族，伺服器需要長期運作，但最大的困境是——**我的資料庫資料量太龐大了**！如果利用線上server less 服務可能很快就要面臨龐大的帳單問題，那目前使用我的linux server ，電費1度5元是個問題，加上租屋處的網路根本不穩定，頻繁掉線，這導致伺服器經常連線不到，用戶體驗非常糟糕。

既然自己一個人維護成本這麼高，與其讓這個專案鎖在我的server裡，不如直接把它開源出來，讓對這個專案感興趣的朋友也可以自己架設和運行，體驗看看怎麼安裝機器人、怎麼架設 LINE Bot，如果有發現BUG也都歡迎直接跟我說告訴我我也會很開心欸 ～

所以，就當是給大家一個好玩的機會吧。有興趣的開發者、美食愛好者，甚至只是想玩玩 LINE Bot 的朋友，我都歡迎哈哈哈哈～～～～～

---

## 📸 DEMO

### 🎭 盲盒 - 一鍵找美食

當你完全不知道要吃什麼時，盲盒模式就是你的救星。定位一下，就能幫你隨機推薦附近的餐廳。不滿意？一直滑一直換，直到找到你想吃的為止！

<div align="center">

<img src="images/blind-box-demo-1.png" width="200" alt="Blind Box Demo 1"> <img src="images/blind-box-demo-2.png" width="200" alt="Blind Box Demo 2">

<img src="images/blind-box-demo-3.png" width="200" alt="Blind Box Demo 3"> <img src="images/blind-box-demo-4.png" width="200" alt="Blind Box Demo 4">

</div>

---

### 🍽️ 吃什麼 - 按地區挑選

如果你已經有想法，知道自己想在哪個地區吃飯，那就用「吃什麼」功能。選擇縣市、選擇區域，馬上就能看到該地區的所有美食推薦。讓你有更多的掌控權！

<div align="center">

<img src="images/eat-what-demo-1.png" width="200" alt="Eat What Demo 1"> <img src="images/eat-what-demo-2.png" width="200" alt="Eat What Demo 2"> <img src="images/eat-what-demo-3.png" width="200" alt="Eat What Demo 3">

</div>

---

### 📖 傳統菜單 - 經典不敗

喜歡一個一個慢慢看？沒問題，傳統菜單功能就是給你完整的菜單列表。直接瀏覽所有餐廳資訊，找到自己喜歡的為止。但是啊因為傳統菜單是靠每個人獨自搜集，所以菜單數量非常少，品質也不太一定！ （可能需要有人定期來稽核哈哈哈）

<div align="center">

<img src="images/traditional-menu-demo-1.png" width="200" alt="Traditional Menu Demo 1"> <img src="images/traditional-menu-demo-2.png" width="200" alt="Traditional Menu Demo 2"> <img src="images/traditional-menu-demo-3.PNG" width="200" alt="Traditional Menu Demo 3">

</div>

---

### 🎨 介面設計

介面設計秉持簡潔、直觀的原則，讓每個使用者都能輕鬆上手，不需要複雜的操作就能使用（但我的美術有點弱請見諒）

<div align="center">

<img src="images/interface-style.png" width="250" alt="Interface Style">

</div>

---

### 💬 LINE機器人介紹（即將於2026年4月停止服務）

<div align="center">

<img src="images/line-official-intro.png" width="200" alt="LINE Official Intro"> <img src="images/line-official-interface.png" width="200" alt="LINE Official Interface">

</div>

---

### 自訂部署建立需要什麼？

其實不難，但我的建議是至少要有一組網域，然後綁定Cloudflare，這樣子才不會需要經常換ngrok 的外網網址！

- **Node.js v18 或以上** - 現代化的 JavaScript 執行環境
- **LINE Developers 帳號** - [這裡](https://developers.line.biz/)申請一個免費帳號

---

##  取得專案

首先，複製這個專案到你的電腦：

```bash
git clone https://github.com/nasircy/whattoeatsheep.git
cd whattoeatsheep
```

(如果你還沒安裝 Git，可以從 [這裡](https://git-scm.com/) 下載)

---

## 📋 必要設定

請直接編輯根目錄的 `.env`，裡面需要填入：

**⚠️ 檔案位置一定要放在專案根目錄（/）**
- 正確位置：`whattoeatsheep/.env`
- `config/.env.example` 只是範例檔，不會被程式自動讀取

```env
CHANNEL_ACCESS_TOKEN=your-token      # 你的 LINE 機器人 Token
CHANNEL_SECRET=your-secret           # 你的 LINE 機器人 Secret
ADMIN_PASSWORD=your-password         # 後台管理系統的密碼
CF_TUNNEL_TOKEN=your-token          # (選擇性) Cloudflare Tunnel Token
PORT=3000                            # 應用程式運行的埠口（可不改）
NODE_ENV=production                  # 運行環境（可不改）
```

**重要：**
- **CHANNEL_ACCESS_TOKEN** 和 **CHANNEL_SECRET** 是必填的，從 [LINE Developers](https://developers.line.biz/) 取得
- **CF_TUNNEL_TOKEN** 只有在用 Cloudflare Tunnel Token 方式時才需要

**⚠️ Webhook URL 設定說明：**

`WEBHOOK_URL` 是你的應用對外的網址，需要在 **LINE Developers 後台** 填入：

1. 進入 [LINE Developers Console](https://developers.line.biz/)
2. 選擇你的 Bot → Messaging API → Webhook URL
3. 根據你的部署方式填入：

| 部署方式 | Webhook URL 格式 | 範例 |
|---------|-----------------|------|
| **Docker + ngrok** | `https://your-ngrok-url.ngrok.io/webhook` | `https://abc-123.ngrok.io/webhook` |
| **Docker + Cloudflare Tunnel** | `https://your-subdomain.your-domain.com/webhook` | `https://bot.example.com/webhook` |
| **本地開發（ngrok）** | `https://your-ngrok-url.ngrok.io/webhook` | 同上 |
| **本地開發（Cloudflare）** | `https://your-subdomain.your-domain.com/webhook` | 同上 |

---

### 一鍵啟動（最簡單的方式） - 推薦使用 Docker

我知道大家可能對於部署有可能不太熟悉，所以我強烈推薦使用 Docker，這樣可以避免本地環境配置的麻煩：

**所有系統（Windows / macOS / Linux）：**

1. 安裝 Docker Desktop - [下載](https://www.docker.com/products/docker-desktop)
2. 編輯根目錄 `.env` 檔案，填入你的 LINE Bot Token 和 Secret
3. 啟動應用：
   ```bash
   docker-compose up -d
   ```

完成！應用會自動在 `http://localhost:3000` 執行。

---

##  什麼樣的網路環境下部署？

根據你的網路環境和需求，有不同的部署選擇：

###  本地 （如果要讓LINE連結，必須要用ngrok 或是tunnel,或看看能不能對外開port）
如果你熟悉 Node.js，也可以手動部署：

1. 安裝 Node.js v18 以上 - [下載](https://nodejs.org/)
2. 編輯根目錄 `.env` 檔案
3. 安裝並啟動：
   ```bash
   npm install
   npm start
   ```

###  ngrok（快速的方式）
想要快速讓外面的人試試看？ 

```bash
# 第一次要安裝和認證
brew install ngrok  # macOS
ngrok authtoken [your-token]

# 啟動應用
npm start
```

###  Cloudflare Tunnel（推薦用來正式部署）
這是長期穩定運行的最佳方式。Cloudflare 提供的連線很穩定，而且免費。

**方式 1：使用 Token（推薦 ，所有系統都可用,但是就是要有一組網域）**

```bash
# 1. 安裝 cloudflared
# Windows
choco install cloudflared
# macOS
brew install cloudflare/cloudflare/cloudflared
# Ubuntu/Debian
sudo apt-get install cloudflared

# 2. 到 Cloudflare Dashboard 建立 Tunnel
# https://dash.cloudflare.com → Access → Tunnels → Create a tunnel

# 3. 建立 Tunnel 後，在「Public Hostname」欄位設定：
# Subdomain: bot (或任意名稱)
# Domain: your-domain.com
# Type: HTTP
# URL: http://localhost:3000
#
# 這樣就會產生 Tunnel Token

# 4. 在 .env 設定
# CF_TUNNEL_TOKEN=你的tunnel-token

# 5. 啟動應用
npm start
```

**方式 2：動態配置（macOS/Linux ，這種就是適合沒有網域的人可以用）**

```bash
# 安裝 cloudflared
brew install cloudflare/cloudflare/cloudflared

# 認證
cloudflared login

# 執行應用
npm start
```

---

##  功能介紹

### 📱 給使用者的功能

- **盲盒** - 透過定位找到你附近的美食，一直滑一直換
- **吃什麼** - 選擇地區，瀏覽該區美食推薦
- **傳統菜單** - 完整的菜單列表任你瀏覽

###  後台管理系統

- **店家管理** - 新增、編輯、刪除或審核餐廳資訊
- **密碼保護** - 只有知道密碼的人才能存取後台

---

## 📁 專案結構

```
whattoeatsheep/
├── public/               # 前端頁面
│   ├── index.html       # 主應用
│   ├── admin.html  # 後台管理
│   └── addfunction.js
├── whattoeat/           # Bot 邏輯
│   ├── index.js
│   └── modules/         # 各個功能模組
├── data/
│   └── database/
│       ├── oldmenu.db
│       └── foodmap.db.zip  # 自動解壓
├── server.js            # Express 伺服器
├── .env                 # 實際運行設定（必須放根目錄）
├── config/
│   └── .env.example     # 範例參考用，不會自動載入
└── README.md           # 這個文件
```

---

##  常見問題

### 想改管理員密碼？

編輯 `.env` 檔案，找到這一行：

```env
ADMIN_PASSWORD=new-password
```

改成你想要的密碼，然後重啟應用就搞定了！

---

## 🤝 有想法？想幫忙改進？

如果你用了這個專案，有任何想法或建議，我超歡迎！畢竟，開源的精神就是大家一起把東西變得更好嘛～～～～

---

## 📄 授權與使用

這個專案採用 **MIT 許可證**，但是要詳細閱覽 LICENSE 的授權條款喔～
如果你有任何改進，也超歡迎回饋給我，一起讓這個專案變得更棒！

---
**Copyright © 2026 Nasir. All rights reserved.**

</div>
