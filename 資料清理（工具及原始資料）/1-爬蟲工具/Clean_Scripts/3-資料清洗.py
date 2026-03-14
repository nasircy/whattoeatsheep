import pandas as pd
import os
import re

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(CURRENT_DIR)))
SOURCE_DIR = os.path.join(BASE_DIR, '2-爬蟲輸出')
DEST_DIR = os.path.join(BASE_DIR, '3-清洗後資料', 'Cleaned_Data_For_Firebase')

if not os.path.exists(DEST_DIR):
    os.makedirs(DEST_DIR)

def clean_string(text):
    if not isinstance(text, str): return ""
    return text.strip()

def parse_google_info_v4(raw_text, shop_name):
    if not isinstance(raw_text, str) or not raw_text:
        return {'歷史評分': '', '價格': '', '類別': '', '地址': '', '營業時間': ''}

    text = raw_text

    if shop_name:
        text = text.replace(shop_name, " ")
        simple_name = shop_name.split('(')[0].split('（')[0].strip()
        if simple_name and len(simple_name) > 1:
            text = text.replace(simple_name, " ")

    rating = ""
    rating_match = re.search(r"(\d\.\d\([\d,]+\))", text)
    if not rating_match:
        rating_match = re.search(r"(\d\.\d)", text)
    if rating_match:
        rating = rating_match.group(1)
        text = text.replace(rating, " ")

    price = ""
    price_match = re.search(r"(\$[\d,]+(?:-[\d,]+)?)", text)
    if price_match:
        price = price_match.group(1)
        text = text.replace(price, " ")

    time_info = ""
    time_patterns = [
        r"營業中\s*·\s*打烊時間：\d{1,2}:\d{2}",
        r"已打烊\s*·\s*開始營業時間：.*?\d{1,2}:\d{2}",
        r"24\s*小時營業",
        r"營業中",
        r"已打烊",
        r"暫時關閉"
    ]
    for pattern in time_patterns:
        match = re.search(pattern, text)
        if match:
            if len(match.group(0)) > len(time_info):
                time_info = match.group(0)
    if time_info:
        text = text.replace(time_info, " ")

    noise_keywords = [
        '內用', '外帶', '外送', '無外送服務', '店外取貨', '來店取貨', '路邊取貨',
        '免下車服務', '線上點餐', '', '', '', '•', '·', '⋅', '無 服務'
    ]
    for noise in noise_keywords:
        text = text.replace(noise, " ")

    tokens = [t.strip() for t in text.split() if t.strip()]
    
    addr_parts = []
    category_candidates = []
    
    for token in tokens:
        has_road = re.search(r'[路街巷弄段市區鄉鎮大道]', token)
        has_num = re.search(r'[\d號樓]', token)
        is_special = any(k in token for k in ['市場', '攤位', '地下街'])
        
        if (has_road and has_num) or is_special:
            addr_parts.append(token)
        else:
            if not re.match(r'^[\d.,]+$', token):
                if len(token) < 15:
                    category_candidates.append(token)

    address = "".join(addr_parts)
    
    category = category_candidates[0] if category_candidates else ""

    return {
        '歷史評分': rating.strip(),
        '價格': price.strip(),
        '類別': category.strip(),
        '地址': address.strip(),
        '營業時間': time_info.strip()
    }

def extract_info(row):
    raw_text = clean_string(row.get('店家資訊_地址', ''))
    shop_name = clean_string(row.get('原始店名', ''))
    keyword = clean_string(row.get('搜尋關鍵字', ''))
    
    parsed = parse_google_info_v4(raw_text, shop_name)
    
    final_category = parsed['類別'] if parsed['類別'] else keyword
    
    std_name = shop_name
    if '(' in std_name: std_name = std_name.split('(')[0].strip()
    if '（' in std_name: std_name = std_name.split('（')[0].strip()

    return pd.Series({
        '標準店名': std_name,
        '歷史評分': parsed['歷史評分'],
        '價格': parsed['價格'],
        '類別': final_category,
        '地址': parsed['地址'],
        '營業時間': parsed['營業時間']
    })

def process_all_files():
    print(f"🔍 正在掃描資料夾: {SOURCE_DIR}")
    all_files = os.listdir(SOURCE_DIR)
    csv_files = [f for f in all_files if f.endswith('.csv') and not f.startswith('clean_') and not f.startswith('geo_')]
    
    if len(csv_files) == 0:
        print("❌ 錯誤：找不到任何原始 CSV 檔案！")
        return

    print(f"📂 找到 {len(csv_files)} 個檔案待處理: {csv_files}")
    total_processed_count = 0
    
    for filename in csv_files:
        try:
            file_path = os.path.join(SOURCE_DIR, filename)
            print(f"Processing {filename}...", end=" ")
            
            try:
                df = pd.read_csv(file_path, encoding='utf-8')
            except:
                df = pd.read_csv(file_path, encoding='cp950')
                
            if '店家資訊_地址' not in df.columns:
                print("⚠️ 跳過 (無 '店家資訊_地址' 欄位)")
                continue

            extracted_df = df.apply(extract_info, axis=1)
            
            base_cols = ['城市', '行政區', '原始店名']
            if '圖片連結' in df.columns: base_cols.append('圖片連結')
            if '地圖連結' in df.columns: base_cols.append('地圖連結')
            
            df_final = pd.concat([df[base_cols], extracted_df], axis=1)
            
            if '地圖連結' in df_final.columns:
                df_final.drop_duplicates(subset=['地圖連結'], keep='first', inplace=True)
            
            cols_order = ['城市', '行政區', '標準店名', '原始店名', '類別', '歷史評分', '價格', '營業時間', '地址', '圖片連結', '地圖連結']
            final_cols = [c for c in cols_order if c in df_final.columns]
            df_final = df_final[final_cols]
            
            output_filename = f"clean_{filename}"
            output_path = os.path.join(DEST_DIR, output_filename)
            df_final.to_csv(output_path, index=False, encoding='utf-8-sig')
            
            print(f"✅ 完成! ({len(df_final)} 筆)")
            total_processed_count += len(df_final)
            
        except Exception as e:
            print(f"\n❌ 錯誤: {filename} - {str(e)}")
            
    print(f"\n🎉 全部完成！共處理 {total_processed_count} 筆資料。")

if __name__ == "__main__":
    process_all_files()
