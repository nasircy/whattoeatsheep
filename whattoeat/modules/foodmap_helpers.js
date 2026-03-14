const TAIWAN_CITIES = [
  "基隆市", "臺北市", "新北市", "桃園市", "新竹市", "新竹縣", "苗栗縣",
  "臺中市", "彰化縣", "南投縣", "雲林縣", "嘉義市", "嘉義縣",
  "臺南市", "高雄市", "屏東縣", "宜蘭縣", "花蓮縣", "臺東縣",
  "澎湖縣", "金門縣", "連江縣"
];

const ENGLISH_MAP = {
  "Keelung": "基隆市", "New Taipei": "新北市", "Taipei": "臺北市", "Taoyuan": "桃園市", 
  "Hsinchu City": "新竹市", "Hsinchu County": "新竹縣", "Miaoli": "苗栗縣", "Taichung": "臺中市", 
  "Changhua": "彰化縣", "Nantou": "南投縣", "Yunlin": "雲林縣", "Chiayi City": "嘉義市", 
  "Chiayi County": "嘉義縣", "Tainan": "臺南市", "Kaohsiung": "高雄市", "Pingtung": "屏東縣", 
  "Yilan": "宜蘭縣", "Hualien": "花蓮縣", "Taitung": "臺東縣", "Penghu": "澎湖縣", 
  "Kinmen": "金門縣", "Lienchiang": "連江縣",
  "Banqiao": "板橋區", "Xinyi": "信義區", "Da'an": "大安區", "Zhongshan": "中山區", 
  "Zhongzheng": "中正區", "Datong": "大同區", "Wanhua": "萬華區", "Wenshan": "文山區", 
  "Nangang": "南港區", "Neihu": "內湖區", "Shilin": "士林區", "Beitou": "北投區", 
  "Songshan": "松山區", "Sanchong": "三重區", "Yonghe": "永和區", "Zhonghe": "中和區",
  "Xinzhuang": "新莊區", "Xindian": "新店區", "Tamsui": "淡水區", "Xizhi": "汐止區",
  "Ren'ai": "仁愛區", "Anle": "安樂區", "Qidu": "七堵區", "Nuannuan": "暖暖區",
  "Sanxia": "三峽區", "Linkou": "林口區", "Luzhou": "蘆洲區", "Wugu": "五股區", "Taishan": "泰山區"
};

function parseAddressRobust(rawAddr) {
  if (!rawAddr) return { city: null, dist: null };

  let city = null;
  let dist = null;

  let cleanAddr = rawAddr.replace(/^\d+/, '').replace(/\s+/g, '').replace(/^(台灣|臺灣|TW|Taiwan)/i, '').trim();
  let normalizedAddr = cleanAddr.replace(/台/g, "臺");

  for (let c of TAIWAN_CITIES) {
    if (normalizedAddr.indexOf(c) === 0) { 
      city = c;
      let remaining = normalizedAddr.substring(c.length);
      let distMatch = remaining.match(/^(.{1,4}[區鄉鎮市])/);
      if (distMatch) dist = distMatch[0];
      break;
    }
  }

  if (!city || !dist) {
    let lowerAddr = rawAddr.toLowerCase();
    let keys = Object.keys(ENGLISH_MAP);
    keys.sort((a, b) => b.length - a.length);

    for (let engKey of keys) {
       if (lowerAddr.indexOf(engKey.toLowerCase()) !== -1) {
         let mapped = ENGLISH_MAP[engKey];
         if (TAIWAN_CITIES.includes(mapped)) {
            if (!city) city = mapped;
         } else {
            if (!dist) dist = mapped;
         }
       }
    }
  }
  return { city, dist };
}

module.exports = { TAIWAN_CITIES, parseAddressRobust };
