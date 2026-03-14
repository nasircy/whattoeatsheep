const Database = require('better-sqlite3');
const { generateShopFlex, generatePrettyListFlex } = require('./flex_templates');
const { resolveDbPath } = require('./db_paths');

const dbPath = resolveDbPath('foodmap.db');
console.log(`[DB] foodmap.db path: ${dbPath}`);
const db = new Database(dbPath);

const TIME_SLOT_OPTIONS = {
  "早餐": ["中式早餐", "西式早午餐", "咖啡輕食", "麵食粥品", "全部"],
  "午餐": ["中式飯食", "麵食麵點", "異國料理", "火鍋燒烤", "小吃", "飲料店"],
  "晚餐": ["中式飯食", "麵食麵點", "異國料理", "火鍋燒烤", "小吃", "飲料店"],
  "飲料甜點": ["飲料店", "咖啡廳", "冰品甜點", "全部"]
};

const CATEGORY_RULES = {
  "中式早餐": ["蛋餅", "飯糰", "包子", "饅頭", "豆漿", "燒餅", "油條", "小籠包", "蘿蔔糕", "粥"],
  "西式早午餐": ["早餐", "早午餐", "三明治", "吐司", "漢堡", "貝果", "沙拉", "輕食"],
  "咖啡輕食": ["咖啡", "甜點", "蛋糕", "鬆餅", "肉桂捲", "下午茶"],
  "中式飯食": ["飯", "便當", "自助餐", "燒臘", "熱炒", "合菜", "餐廳", "台菜", "客家", "家常菜", "雞肉飯", "魯肉飯", "滷肉飯", "排骨飯", "控肉飯", "豬腳飯", "燴飯", "炒飯", "粥", "健康餐盒"],
  "麵食麵點": ["麵", "米粉", "冬粉", "餃", "餛飩", "鍋貼", "湯包", "牛肉麵", "拉麵", "意麵", "油麵", "烏龍麵", "涼麵", "肉羹", "魷魚羹"],
  "異國料理": ["日式", "日本", "壽司", "丼", "咖哩", "定食", "韓式", "韓國", "石鍋", "泰式", "越南", "義式", "義大利麵", "披薩", "牛排", "美式", "漢堡", "法式", "印度", "異國"],
  "火鍋燒烤": ["火鍋", "鍋", "麻辣", "涮涮鍋", "壽喜燒", "羊肉爐", "薑母鴨", "燒烤", "烤肉", "串燒", "鐵板燒"],
  "小吃": ["小吃", "夜市", "路邊攤", "炸雞", "鹽酥雞", "魯味", "滷味", "臭豆腐", "肉圓", "碗粿", "點心", "刈包", "潤餅", "甜不辣", "章魚燒", "地瓜球"],
  "飲料店": ["飲料", "手搖", "茶", "果汁", "綠豆沙", "紅茶", "綠茶", "奶茶", "迷客夏", "50嵐", "可不可", "飲品", "烏龍", "青茶", "春水堂", "麻古"],
  "咖啡廳": ["咖啡", "路易莎", "星巴克", "Cama", "下午茶", "Louisa", "Starbucks"],
  "冰品甜點": ["冰", "豆花", "剉冰", "雪花冰", "冰淇淋", "甜點", "蛋糕", "鬆餅", "燒仙草", "湯圓", "芋圓", "仙草"]
};

const DRINK_KEYWORDS_FLAT = [...CATEGORY_RULES["飲料店"], ...CATEGORY_RULES["咖啡廳"], ...CATEGORY_RULES["冰品甜點"]];

function getShopsByLocation(city, district) {
  try {
    const stmt = db.prepare('SELECT * FROM shops WHERE city = ? AND district = ?');
    return stmt.all(city, district).map(row => JSON.parse(row.json_data));
  } catch (e) {
    console.error("DB Error:", e);
    return [];
  }
}

function isDrinkShop(rawCat) {
  if (!rawCat) return false;
  return DRINK_KEYWORDS_FLAT.some(k => rawCat.includes(k));
}

function isMatchSimpleCategory(rawCat, shopName, simpleCategory) {
  if (simpleCategory === '全部') return true;
  const keywords = CATEGORY_RULES[simpleCategory] || [];
  const target = (rawCat + " " + shopName).toLowerCase();
  return keywords.some(k => target.includes(k.toLowerCase()));
}

function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const φ1 = lat1 * Math.PI/180, φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180, Δλ = (lon2-lon1) * Math.PI/180;
  const a = Math.sin(Δφ/2)*Math.sin(Δφ/2) + Math.cos(φ1)*Math.cos(φ2)*Math.sin(Δλ/2)*Math.sin(Δλ/2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function executeBlindBox(userLoc, radius, type) {
  const shops = getShopsByLocation(userLoc.parsedCity, userLoc.parsedDist);
  if (!shops.length) return null;

  const validShops = shops.filter(shop => {
    const isDrink = isDrinkShop(shop.c);
    if (type === 'drink' && !isDrink) return false;
    if (type === 'food' && isDrink) return false;

    const sLat = parseFloat(shop.lat);
    const sLng = parseFloat(shop.lng);
    if (!sLat || !sLng) return false;

    const dist = getDistance(userLoc.lat, userLoc.lng, sLat, sLng);
    if (dist <= radius) {
      shop.distance = dist;
      return true;
    }
    return false;
  });

  if (!validShops.length) return null;
  const chosen = validShops[Math.floor(Math.random() * validShops.length)];
  return generateShopFlex(chosen, true, radius, type);
}

function executeWhatToEat(city, district, timeSlot, simpleCategory, userLoc) {
  let shops = getShopsByLocation(city, district);
  if (!shops.length) return null;

  shops = shops.filter(shop => {
    if (timeSlot === "飲料甜點") {
      if (simpleCategory === "全部") return isDrinkShop(shop.c);
      return isMatchSimpleCategory(shop.c, shop.n, simpleCategory);
    } else {
      if (simpleCategory && simpleCategory !== "全部") {
        return isMatchSimpleCategory(shop.c, shop.n, simpleCategory);
      }
      return true; 
    }
  });

  if (userLoc) {
    shops = shops.filter(shop => {
        const dist = getDistance(userLoc.lat, userLoc.lng, parseFloat(shop.lat), parseFloat(shop.lng));
        return dist <= 1000;
    });
  }

  if (!shops.length) return null;

  shops.sort(() => 0.5 - Math.random());
  
  const listShops = shops.slice(0, 26);

  const messages = [];
  const catName = simpleCategory === "全部" ? "隨機推薦" : simpleCategory;
  messages.push(generatePrettyListFlex(city, district, timeSlot, catName, listShops));
  
  if (listShops.length > 0) messages.push(generateShopFlex(listShops[0], false));
  if (listShops.length > 1) messages.push(generateShopFlex(listShops[1], false));

  return {
    messages: messages,
    shops: listShops 
  };
}

function getShopImages(shopId) {
    const stmt = db.prepare('SELECT json_data FROM shops WHERE id = ?');
    const row = stmt.get(shopId);
    if (!row) return { type: 'text', text: '❌ 找不到店家資料' };
    
    const data = JSON.parse(row.json_data);
    
    let rawImages = [];
    if (data.i && Array.isArray(data.i)) rawImages = data.i;
    else if (data.images && Array.isArray(data.images)) rawImages = data.images;
    
    const validImages = rawImages.filter(url => typeof url === 'string' && url.startsWith('http'));
    
    if (validImages.length === 0) {
        return { type: 'text', text: '❌ 這家店還沒有上傳有效的菜單圖片喔！(資料庫顯示無圖片)' };
    }
    
    return validImages.slice(0, 5).map(url => ({
        type: "image", originalContentUrl: url, previewImageUrl: url
    }));
}

module.exports = {
  executeBlindBox,
  executeWhatToEat,
  getShopImages, 
  TIME_SLOT_OPTIONS
};