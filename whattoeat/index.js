const line = require('@line/bot-sdk');
const Database = require('better-sqlite3');
const foodmap = require('./modules/foodmap');
const oldmenu = require('./modules/oldmenu');
const { parseAddressRobust, TAIWAN_CITIES } = require('./modules/foodmap_helpers');
const flexTemplates = require('./modules/flex_templates');
const uploadmenu = require('./modules/uploadmenu');
const { resolveDbPath } = require('./modules/db_paths');

module.exports = (app) => {
    const config = {
        channelAccessToken: process.env.CHANNEL_ACCESS_TOKEN,
        channelSecret: process.env.CHANNEL_SECRET,
    };

    const dbPath = resolveDbPath('oldmenu.db');
    const db = new Database(dbPath);

    db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            user_id TEXT PRIMARY KEY,
            follow_time TEXT DEFAULT CURRENT_TIMESTAMP
        )
    `);

    function adminAuth(req, res, next) {
        const token = req.headers['authorization'];
        if (token === process.env.ADMIN_PASSWORD) {
            next();
        } else {
            res.status(403).json({ status: 'error', message: '密碼錯誤' });
        }
    }

    const userState = new Map();
    const SPAM_COOLDOWN = 1000;

    if (!config.channelAccessToken || !config.channelSecret) {
        console.error("❌ [WhatToEat] Missing Line Bot Credentials in Environment Variables!");
        console.error("   AccessToken:", config.channelAccessToken ? "OK" : "Missing");
        console.error("   Secret:", config.channelSecret ? "OK" : "Missing");
    } else {
        console.log("✅ [WhatToEat] Credentials loaded.");
    }

    const lineHandler = (req, res) => {
        Promise.all(req.body.events.map(handleEvent))
            .then((result) => res.json(result))
            .catch((err) => {
                console.error("🔥 [Line Bot Error] ", err);
                if (err instanceof line.SignatureValidationFailed) {
                    return res.status(401).send(err.signature);
                }
                if (err instanceof line.JSONParseError) {
                    return res.status(400).send(err.raw);
                }
                res.status(500).end();
            });
    };

    // 設定 Line Bot 路由
    app.post('/callback', (req, res, next) => {
        line.middleware(config)(req, res, (err) => {
            if (err) {
                console.error("🔥 [Line Middleware Error]", err);
                return res.status(500).send(err.message);
            }
            lineHandler(req, res);
        });
    });
    app.post('/webhook', (req, res, next) => {
        line.middleware(config)(req, res, (err) => {
            if (err) {
                console.error("🔥 [Line Middleware Error]", err);
                return res.status(500).send(err.message);
            }
            lineHandler(req, res);
        });
    });

    app.post('/writeandupload', uploadmenu.handleUpload);
    app.post('/api/whattoeat/upload', uploadmenu.handleUpload);

    app.get('/api/data', uploadmenu.getAllShops);
    app.get('/api/whattoeat/data', uploadmenu.getAllShops);

    app.post('/api/update', adminAuth, uploadmenu.updateShop);
    app.post('/api/whattoeat/update', adminAuth, uploadmenu.updateShop);

    app.post('/api/delete', adminAuth, uploadmenu.deleteShop);
    app.post('/api/whattoeat/delete', adminAuth, uploadmenu.deleteShop);

    app.post('/api/approve', adminAuth, uploadmenu.approveShop);
    app.post('/api/whattoeat/approve', adminAuth, uploadmenu.approveShop);


    async function handleEvent(event) {
        const userId = event.source.userId;

        if (event.type === 'follow') {
            const stmt = db.prepare('INSERT OR IGNORE INTO users (user_id) VALUES (?)');
            stmt.run(userId);
            console.log(`[FOLLOW] User: ${userId}`);
            return null;
        }

        if (event.type === 'unfollow') {
            const stmt = db.prepare('DELETE FROM users WHERE user_id = ?');
            stmt.run(userId);
            console.log(`[UNFOLLOW] User: ${userId}`);
            return null;
        }

        if (event.type !== 'message' && event.type !== 'postback') return null;

        const client = new line.Client(config);
        const replyToken = event.replyToken;
        const now = Date.now();

        if (!userState.has(userId)) {
            userState.set(userId, { mode: 'NONE', lastActionTime: 0 });
        }
        const state = userState.get(userId);

        if (now - state.lastActionTime < SPAM_COOLDOWN) {
            console.log(`[SPAM] User ${userId} clicking too fast.`);
            return null;
        }
        state.lastActionTime = now;

        try {
            if (event.type === 'postback') {
                const data = parseQuery(event.postback.data);
                console.log(`[Postback] User: ${userId}, Mode: ${state.mode}, Data:`, data);

                if (data.action.startsWith('blind_') || data.action === 'select_main' || data.action === 'show_list') {
                    state.mode = 'FOODMAP';
                }

                if (data.action === 'blind_select_type') {
                    return client.replyMessage(replyToken, {
                        type: 'text', text: "收到！那要找多遠的範圍呢？",
                        quickReply: {
                            items: [
                                { type: 'action', action: { type: 'postback', label: '500公尺', data: `action=blind_range&r=500&type=${data.type}` } },
                                { type: 'action', action: { type: 'postback', label: '1公里', data: `action=blind_range&r=1000&type=${data.type}` } },
                                { type: 'action', action: { type: 'postback', label: '2公里', data: `action=blind_range&r=2000&type=${data.type}` } }
                            ]
                        }
                    });
                }

                if (data.action === 'blind_range' || data.action === 'blind_next') {
                    if (!state.lastLoc) return client.replyMessage(replyToken, { type: 'text', text: "定位已過期，請重新按「盲盒」。" });
                    const msg = foodmap.executeBlindBox(state.lastLoc, parseInt(data.r), data.type);
                    return client.replyMessage(replyToken, msg || { type: 'text', text: "找不到店家QQ" });
                }

                if (data.action === 'select_city') {
                    state.city = data.city;
                    const districts = oldmenu.TAIWAN_DISTRICTS[data.city] || [];

                    if (state.mode === 'TRADITIONAL') {
                        return client.replyMessage(replyToken, {
                            type: 'text', text: `您選擇了【${data.city}】，請選擇行政區：`,
                            quickReply: getDistrictsQuickReply(data.city, 0)
                        });
                    } else {
                        return client.replyMessage(replyToken, flexTemplates.generateDistrictSelectionFlex(data.city, districts));
                    }
                }

                if (data.action === 'select_dist') {
                    state.mode = 'FOODMAP';
                    return client.replyMessage(replyToken, {
                        type: "flex", altText: "主選單",
                        contents: {
                            type: "bubble", header: { type: "box", layout: "vertical", backgroundColor: "#4CAF50", contents: [{ type: "text", text: "想吃什麼還是喝什麼？", weight: "bold", size: "lg", color: "#FFFFFF" }] }, body: {
                                type: "box", layout: "vertical", contents: [
                                    ["早餐", "午餐"], ["晚餐", "飲料甜點"]
                                ].map(row => ({ type: "box", layout: "horizontal", margin: "md", contents: row.map(opt => ({ type: "button", style: "primary", margin: "sm", color: "#4CAF50", action: { type: "postback", label: opt, data: `action=select_main&city=${data.city}&dist=${data.dist}&sel=${opt}` } })) }))
                            }
                        }
                    });
                }

                if (data.action === 'select_main') {
                    if (data.sel === "早餐") {
                        const result = foodmap.executeWhatToEat(data.city, data.dist, data.sel, "全部", null);
                        if (!result) return client.replyMessage(replyToken, { type: 'text', text: "查無資料" });
                        state.shops = result.shops;
                        return client.replyMessage(replyToken, result.messages);
                    } else {
                        const options = foodmap.TIME_SLOT_OPTIONS[data.sel] || ["全部"];
                        const buttons = [];
                        for (let i = 0; i < options.length; i += 3) {
                            const row = options.slice(i, i + 3).map(opt => ({ type: "button", style: "secondary", margin: "xs", color: "#81C784", action: { type: "postback", label: opt, data: `action=show_list&city=${data.city}&dist=${data.dist}&time=${data.sel}&cat=${opt}` } }));
                            buttons.push({ type: "box", layout: "horizontal", margin: "md", contents: row });
                        }
                        return client.replyMessage(replyToken, { type: "flex", altText: "類別", contents: { type: "bubble", body: { type: "box", layout: "vertical", contents: buttons } } });
                    }
                }

                if (data.action === 'show_list' || data.action === 'list_refresh') {
                    const result = foodmap.executeWhatToEat(data.city, data.dist, data.time, data.cat, null);
                    if (!result) return client.replyMessage(replyToken, { type: 'text', text: "查無資料" });
                    state.shops = result.shops;
                    return client.replyMessage(replyToken, result.messages);
                }

                if (data.action === 'precise_loc') {
                    return client.replyMessage(replyToken, { type: 'text', text: "請傳送定位給小羊～", quickReply: { items: [{ type: 'action', action: { type: 'location', label: '📍 發送位置' } }] } });
                }
            }

            if (event.message.type === 'text') {
                const text = event.message.text.trim();

                if (text === '盲盒') {
                    state.mode = 'FOODMAP';
                    return client.replyMessage(replyToken, { type: 'text', text: '請告訴小羊尼的位置～', quickReply: { items: [{ type: 'action', action: { type: 'location', label: '📍 發送位置' } }] } });
                }

                if (text === '吃什麼') {
                    state.mode = 'FOODMAP';
                    return client.replyMessage(replyToken, flexTemplates.generateCitySelectionFlex(TAIWAN_CITIES));
                }

                if (text === '傳統菜單') {
                    state.mode = 'TRADITIONAL';
                    return client.replyMessage(replyToken, {
                        type: 'text', text: "請選擇查詢區域：",
                        quickReply: { items: Object.keys(oldmenu.TAIWAN_HIERARCHY).map(r => ({ type: 'action', action: { type: 'message', label: r, text: r } })) }
                    });
                }

                if (oldmenu.TAIWAN_HIERARCHY[text]) {
                    state.mode = 'TRADITIONAL';
                    return client.replyMessage(replyToken, {
                        type: 'text', text: `您選擇了【${text}】，請選擇縣市：`,
                        quickReply: { items: oldmenu.TAIWAN_HIERARCHY[text].map(c => ({ type: 'action', action: { type: 'message', label: c, text: c } })) }
                    });
                }

                if (oldmenu.TAIWAN_DISTRICTS[text]) {
                    state.city = text;
                    state.page = 0;

                    if (state.mode === 'TRADITIONAL') {
                        return client.replyMessage(replyToken, {
                            type: 'text', text: `您選擇了【${text}】，請選擇行政區：`,
                            quickReply: getDistrictsQuickReply(text, 0)
                        });
                    } else {
                        const districts = oldmenu.TAIWAN_DISTRICTS[text] || [];
                        return client.replyMessage(replyToken, flexTemplates.generateDistrictSelectionFlex(text, districts));
                    }
                }

                let foundCity = state.city;
                if (!foundCity) {
                    for (let c in oldmenu.TAIWAN_DISTRICTS) {
                        if (oldmenu.TAIWAN_DISTRICTS[c].includes(text)) { foundCity = c; break; }
                    }
                }

                if (foundCity && oldmenu.TAIWAN_DISTRICTS[foundCity].includes(text)) {
                    state.city = foundCity;
                    state.district = text;
                    state.page = 0;

                    if (state.mode === 'TRADITIONAL') {
                        const result = oldmenu.getShops(state.city, state.district, 0);
                        if (!result) return client.replyMessage(replyToken, { type: 'text', text: "查無店家資料" });
                        state.shops = result.shops;
                        return client.replyMessage(replyToken, result.message);
                    } else {
                        state.mode = 'FOODMAP';
                        return client.replyMessage(replyToken, {
                            type: "flex", altText: "主選單",
                            contents: {
                                type: "bubble", header: { type: "box", layout: "vertical", backgroundColor: "#4CAF50", contents: [{ type: "text", text: "想吃什麼還是喝什麼？", weight: "bold", size: "lg", color: "#FFFFFF" }] }, body: {
                                    type: "box", layout: "vertical", contents: [
                                        ["早餐", "午餐"], ["晚餐", "飲料甜點"]
                                    ].map(row => ({ type: "box", layout: "horizontal", margin: "md", contents: row.map(opt => ({ type: "button", style: "primary", margin: "sm", color: "#4CAF50", action: { type: "postback", label: opt, data: `action=select_main&city=${data.city}&dist=${data.dist}&sel=${opt}` } })) }))
                                }
                            }
                        });
                    }
                }

                if (text === '顯示更多行政區' || text === '顯示更多') {
                    if (state.mode !== 'TRADITIONAL') return null;
                    state.page = (state.page || 0) + 1;

                    if (text === '顯示更多行政區') {
                        return client.replyMessage(replyToken, { type: 'text', text: `【${state.city}】更多行政區：`, quickReply: getDistrictsQuickReply(state.city, state.page) });
                    } else {
                        const result = oldmenu.getShops(state.city, state.district, state.page);
                        if (!result) return client.replyMessage(replyToken, { type: 'text', text: "沒有更多店家了" });
                        state.shops = state.shops.concat(result.shops);
                        return client.replyMessage(replyToken, result.message);
                    }
                }

                if (/^\d+$/.test(text)) {
                    if (state.mode !== 'TRADITIONAL') return null;
                    const index = parseInt(text) - 1;
                    const stmt = oldmenu.db.prepare('SELECT id FROM shops WHERE city=? AND district=? LIMIT 1 OFFSET ?');
                    const row = stmt.get(state.city, state.district, index);
                    if (row) return client.replyMessage(replyToken, oldmenu.getShopImages(row.id));
                    return client.replyMessage(replyToken, { type: 'text', text: "找不到編號 " + text + " 的店家" });
                }

                if (/^[a-zA-Z]$/.test(text)) {
                    if (state.mode !== 'FOODMAP') return null;

                    if (!state.shops || state.shops.length === 0) {
                        return client.replyMessage(replyToken, { type: 'text', text: "請先查詢「吃什麼」清單喔！" });
                    }

                    const charCode = text.toUpperCase().charCodeAt(0);
                    const index = charCode - 65;

                    if (index < 0 || index >= state.shops.length) {
                        return client.replyMessage(replyToken, { type: 'text', text: "這個字母沒有對應的店家喔！" });
                    }

                    const targetShop = state.shops[index];

                    const flexMsg = flexTemplates.generateShopFlex(targetShop, false);
                    return client.replyMessage(replyToken, flexMsg);
                }
            }

            if (event.message.type === 'location') {
                const { latitude, longitude, address } = event.message;
                const locInfo = parseAddressRobust(address);

                state.lastLoc = { lat: latitude, lng: longitude, address, parsedCity: locInfo.city, parsedDist: locInfo.dist };
                state.mode = 'FOODMAP';

                return client.replyMessage(replyToken, {
                    type: 'text', text: '收到定位！請問要找...',
                    quickReply: {
                        items: [
                            { type: 'action', action: { type: 'postback', label: '🍱 吃的', data: `action=blind_select_type&type=food` } },
                            { type: 'action', action: { type: 'postback', label: '🥤 喝的', data: `action=blind_select_type&type=drink` } }
                        ]
                    }
                });
            }

        } catch (err) {
            console.error("處理錯誤:", err);
            return client.replyMessage(replyToken, { type: 'text', text: '系統發生錯誤 😵‍💫' });
        }
    }

    function parseQuery(q) {
        const query = {};
        const pairs = (q[0] === '?' ? q.substr(1) : q).split('&');
        for (let i = 0; i < pairs.length; i++) {
            const pair = pairs[i].split('=');
            query[decodeURIComponent(pair[0])] = decodeURIComponent(pair[1] || '');
        }
        return query;
    }

    function getDistrictsQuickReply(city, page) {
        const allDists = oldmenu.TAIWAN_DISTRICTS[city] || [];
        const pageSize = 10;
        const start = page * pageSize;
        const currentDists = allDists.slice(start, start + pageSize);

        const items = currentDists.map(d => ({ type: 'action', action: { type: 'message', label: d, text: d } }));

        if (start + pageSize < allDists.length) {
            items.push({ type: 'action', action: { type: 'message', label: '➡️ 顯示更多行政區', text: '顯示更多行政區' } });
        }
        items.push({ type: 'action', action: { type: 'message', label: '❌ 離開', text: '離開' } });

        return { items };
    }

    console.log('✅ WhatToEat Bot (Line API) loaded.');

    app.get('/api/send-welcome-message', (req, res) => {
        sendWelcomeMessageToAllUsers();
        res.json({ status: 'success', message: '歡迎訊息已發送' });
    });

    async function sendWelcomeMessageToAllUsers() {
        try {
            const stmt = db.prepare('SELECT user_id FROM users');
            const users = stmt.all();

            if (users.length === 0) {
                console.log('📢 沒有用戶可以發送歡迎訊息');
                return;
            }

            const client = new line.Client(config);
            const message = {
                type: 'text',
                text: `🎉 哈囉喔～感謝您使用小羊請問要吃啥？這套 LINE Bot 機器人

這是由 Nasir 所進行開發，也歡迎有興趣的朋友可以研究看看喔！

順便幫我抓抓 BUG～ 很歡迎大家一起共同努力、切磋！

💡 功能說明：
✅ 盲盒模式 - 隨機推薦餐廳
✅ 分類搜尋 - 按時段和區域查詢
✅ 傳統菜單 - 瀏覽完整清單

祝大家用餐愉快！🍱`
            };

            let successCount = 0;
            let failCount = 0;

            for (const user of users) {
                try {
                    await client.pushMessage(user.user_id, message);
                    successCount++;
                } catch (err) {
                    console.error(`推送失敗 [${user.user_id}]:`, err.message);
                    failCount++;
                }
            }

            console.log(`📢 歡迎訊息發送完成: ${successCount} 成功, ${failCount} 失敗`);
        } catch (error) {
            console.error('❌ 發送歡迎訊息時出錯:', error);
        }
    }

    return { sendWelcomeMessageToAllUsers };
};
