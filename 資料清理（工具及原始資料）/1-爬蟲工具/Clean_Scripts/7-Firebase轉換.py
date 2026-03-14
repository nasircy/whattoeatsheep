import json
import pandas as pd
import time
import os
import hashlib
from datetime import datetime

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(CURRENT_DIR)))
OUTPUT_DIR = os.path.join(BASE_DIR, '4-最終資料(含座標)')
FIREBASE_DIR = os.path.join(BASE_DIR, '5-Firebase轉換', '資料合併及轉換成Firebase')

CSV_FILE = os.path.join(OUTPUT_DIR, '完整資料.csv')
JSON_FILE = os.path.join(FIREBASE_DIR, 'whattoeatsheep-default-rtdb-export.json')
OUTPUT_FILE = os.path.join(FIREBASE_DIR, 'firebase_optimized_final.json')

if not os.path.exists(FIREBASE_DIR):
    os.makedirs(FIREBASE_DIR)

NEW_ROOT_NODE = "taiwan_food_map" 

def load_json(filepath):
    if not os.path.exists(filepath):
        return {}
    print(f"📂 讀取 JSON: {filepath} ...")
    with open(filepath, 'r', encoding='utf-8') as f:
        return json.load(f)

def generate_shop_id(name, address):
    raw_str = f"{name}_{address}"
    return hashlib.md5(raw_str.encode('utf-8')).hexdigest()[:16]

def clean_value(val):
    if pd.isna(val) or val == "":
        return None
    return str(val).strip()

def clean_float(val):
    try:
        if pd.isna(val) or val == "":
            return None
        return float(val)
    except:
        return None

def process_merge():
    db_data = load_json(JSON_FILE)
    
    if 'whattoeat' not in db_data:
        db_data['whattoeat'] = {}
    
    if NEW_ROOT_NODE not in db_data:
        db_data[NEW_ROOT_NODE] = {}
    
    target_root = db_data[NEW_ROOT_NODE]
    
    if not os.path.exists(CSV_FILE):
        print(f"❌ 找不到 {CSV_FILE}")
        return

    print(f"📖 讀取 CSV: {CSV_FILE} (包含經緯度)...")
    df = pd.read_csv(CSV_FILE) 
    
    print(f"🚀 開始處理 {len(df)} 筆資料...")
    
    count = 0
    
    for _, row in df.iterrows():
        city = clean_value(row.get('城市'))
        dist = clean_value(row.get('行政區'))
        name = clean_value(row.get('標準店名')) or clean_value(row.get('原始店名'))
        address = clean_value(row.get('地址'))
        
        if not city or not dist or not name:
            continue 

        shop_id = generate_shop_id(name, address)
        
        lat = clean_float(row.get('lat'))
        lng = clean_float(row.get('lng'))

        shop_data = {
            "n": name,               
            "a": address,            
            "c": clean_value(row.get('類別')),
            "p": clean_value(row.get('價格')),
            "r": clean_value(row.get('評分')),
            "t": clean_value(row.get('營業時間')),
            "m": clean_value(row.get('地圖連結')),
            "u": datetime.utcnow().isoformat()[:19],
            "lat": lat,
            "lng": lng
        }
        
        img_link = clean_value(row.get('圖片連結'))
        if img_link:
            shop_data["i"] = [img_link]

        shop_data = {k: v for k, v in shop_data.items() if v is not None}

        if city not in target_root:
            target_root[city] = {}
        if dist not in target_root[city]:
            target_root[city][dist] = {}
            
        target_root[city][dist][shop_id] = shop_data
        count += 1

    print(f"💾 寫入檔案: {OUTPUT_FILE} ...")
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(db_data, f, ensure_ascii=False, separators=(',', ':'))
        
    print(f"🎉 修正完成！已包含經緯度欄位 (lat, lng)。")
    print(f"   - 總共處理: {count} 筆")
    print(f"👉 請重新匯入 {OUTPUT_FILE} 到 Firebase。")

if __name__ == "__main__":
    process_merge()
