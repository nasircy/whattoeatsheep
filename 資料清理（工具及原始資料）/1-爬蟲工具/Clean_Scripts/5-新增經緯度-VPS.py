import pandas as pd
import os
import requests
import random
import time
import sys
import threading
import csv
import traceback
import urllib3
import re
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor, as_completed

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(CURRENT_DIR)))
SOURCE_DIR = os.path.join(BASE_DIR, '3-清洗後資料', 'Cleaned_Data_For_Firebase')
DEST_DIR = os.path.join(BASE_DIR, '4-最終資料(含座標)', 'Final_Data_With_Geo')
PROXY_FILE = os.path.join(CURRENT_DIR, 'valid_proxies.csv')
FAILED_FILE = os.path.join(BASE_DIR, '4-最終資料(含座標)', '錯誤資料重新修復', 'impossible_records.csv')

MAX_WORKERS = 15  
BATCH_SIZE = 20

ARCGIS_URL = "https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates"
OSM_URL = "https://nominatim.openstreetmap.org/search"

BREVO_API_KEY = os.getenv("BREVO_API_KEY", "")
SENDER_EMAIL = os.getenv("BREVO_SENDER_EMAIL", "")
SENDER_NAME = os.getenv("BREVO_SENDER_NAME", "")
RECEIVER_EMAIL = os.getenv("BREVO_RECEIVER_EMAIL", "")

if not os.path.exists(DEST_DIR):
    os.makedirs(DEST_DIR)

def send_email(subject, content, is_html=False):
    url = "https://api.brevo.com/v3/smtp/email"
    headers = {"accept": "application/json", "api-key": BREVO_API_KEY, "content-type": "application/json"}
    payload = {
        "sender": {"name": SENDER_NAME, "email": SENDER_EMAIL},
        "to": [{"email": RECEIVER_EMAIL}],
        "subject": f"[{datetime.now().strftime('%H:%M')}] {subject}",
        "htmlContent": f"<html><body>{content}</body></html>" if is_html else content
    }
    try: requests.post(url, json=payload, headers=headers, timeout=10)
    except: pass

def load_proxies():
    if not os.path.exists(PROXY_FILE): return []
    try:
        df = pd.read_csv(PROXY_FILE)
        if 'proxy' in df.columns: return df['proxy'].dropna().tolist()
        return []
    except: return []

PROXY_POOL = load_proxies()

def get_random_proxy_dict():
    if not PROXY_POOL: return None
    p = random.choice(PROXY_POOL)
    return {"http": p, "https": p}

def clean_address_text(addr):
    if not isinstance(addr, str): return ""
    rubbish = ['號旁', '騎樓', '攤位', '號前', '交叉口', '隔壁', '對面', '近', '旁', '號之', '一樓', '二樓', '1F', 'B1', '市場', '夜市']
    addr = addr.replace('台', '臺').replace(' ', '').replace('·', '')
    
    match = re.search(r'(.+?號)', addr)
    if match:
        return match.group(1)
        
    for r in rubbish:
        if r in addr:
            addr = addr.split(r)[0]
    return addr.strip()

class CSVBatchWriter:
    def __init__(self, filepath, fieldnames):
        self.filepath = filepath
        self.fieldnames = fieldnames
        self.buffer = []
        self.lock = threading.Lock()
        if not os.path.exists(filepath):
            with open(filepath, 'w', newline='', encoding='utf-8-sig') as f:
                writer = csv.DictWriter(f, fieldnames=fieldnames)
                writer.writeheader()
    
    def add(self, row):
        with self.lock:
            self.buffer.append(row)
            if len(self.buffer) >= BATCH_SIZE: self.flush_unsafe()
    
    def flush(self):
        with self.lock: self.flush_unsafe()
            
    def flush_unsafe(self):
        if not self.buffer: return
        try:
            with open(self.filepath, 'a', newline='', encoding='utf-8-sig') as f:
                writer = csv.DictWriter(f, fieldnames=self.fieldnames)
                writer.writerows(self.buffer)
            self.buffer = []
        except: pass

def fetch_arcgis(query):
    if not query: return None
    params = {'f': 'json', 'singleLine': query, 'maxLocations': 1}
    attempts = [("Proxy", get_random_proxy_dict()), ("Direct", None)]
    
    for _, proxies in attempts:
        try:
            time.sleep(random.uniform(0.2, 0.8))
            resp = requests.get(ARCGIS_URL, params=params, proxies=proxies, timeout=4, verify=False)
            if resp.status_code == 200:
                data = resp.json()
                if data.get('candidates'):
                    loc = data['candidates'][0]['location']
                    return loc['y'], loc['x']
        except: pass
    return None

def fetch_osm(query):
    if not query: return None
    params = {'q': query, 'format': 'json', 'limit': 1}
    headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) VPS_Geo_Bot/2.0'}
    
    try:
        time.sleep(1.2) 
        resp = requests.get(OSM_URL, params=params, headers=headers, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if data:
                return data[0]['lat'], data[0]['lon']
    except: pass
    return None

def get_best_coordinates(row):
    city = str(row.get('城市', '')).replace('nan', '').strip()
    district = str(row.get('行政區', '')).replace('nan', '').strip()
    raw_addr = str(row.get('地址', '')).replace('nan', '').strip()
    name = str(row.get('標準店名', '')).replace('nan', '').strip()
    
    full_addr = raw_addr
    if district and district not in full_addr: full_addr = district + full_addr
    if city and city not in full_addr: full_addr = city + full_addr
    
    clean_addr = clean_address_text(full_addr)

    res = fetch_arcgis(clean_addr)
    if res: return res[0], res[1], "ArcGIS_Addr"

    if len(name) > 2:
        query_name = f"{city} {name}"
        res = fetch_arcgis(query_name)
        if res: return res[0], res[1], "ArcGIS_Name"

    res = fetch_osm(clean_addr)
    if res: return res[0], res[1], "OSM_Addr"
    
    if len(name) > 2:
        res = fetch_osm(f"{city} {name}")
        if res: return res[0], res[1], "OSM_Name"

    return None, None, "Failed"

def process_row(row):
    if pd.notna(row.get('lat')) and str(row.get('lat')).strip() != '':
        return row, True

    lat, lng, method = get_best_coordinates(row)
    
    if lat:
        row['lat'] = lat
        row['lng'] = lng
        return row, True
    else:
        return row, False

def process_file(filename, failed_writer):
    print(f"\n📂 處理檔案: {filename}")
    src_path = os.path.join(SOURCE_DIR, filename)
    dst_path = os.path.join(DEST_DIR, f"geo_{filename}")
    
    try: df = pd.read_csv(src_path, encoding='utf-8')
    except: df = pd.read_csv(src_path, encoding='cp950')
        
    if 'lat' not in df.columns: df['lat'] = None
    if 'lng' not in df.columns: df['lng'] = None
    
    fieldnames = list(df.columns)
    if 'lat' not in fieldnames: fieldnames.extend(['lat', 'lng'])
    
    success_writer = CSVBatchWriter(dst_path, fieldnames)
    
    processed_links = set()
    if os.path.exists(dst_path):
        try:
            df_done = pd.read_csv(dst_path, encoding='utf-8-sig')
            processed_links = set(df_done['地圖連結'].astype(str))
            print(f"   🔄 跳過 {len(processed_links)} 筆已完成")
        except: pass

    pending_rows = []
    for row in df.to_dict('records'):
        if str(row.get('地圖連結', '')) not in processed_links and (pd.isna(row.get('lat')) or str(row.get('lat')) == ''):
            pending_rows.append(row)
            
    if not pending_rows:
        print("   ✅ 全部完成")
        return 0, 0

    print(f"   ⚡ 啟動混合引擎處理 {len(pending_rows)} 筆...")
    
    success_count = 0
    fail_count = 0
    
    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
        futures = {executor.submit(process_row, row): row for row in pending_rows}
        for i, future in enumerate(as_completed(futures)):
            result_row, is_success = future.result()
            
            if is_success:
                success_writer.add(result_row)
                success_count += 1
            else:
                failed_writer.add(result_row)
                fail_count += 1
                print(f"💀 徹底放棄: {result_row.get('標準店名')} | {result_row.get('地址')}")
            
            if i % 10 == 0:
                sys.stdout.write(f"\r   🚀 進度: {i}/{len(pending_rows)} | ✅ 成功: {success_count} | ❌ 失敗: {fail_count}")
                sys.stdout.flush()
                
    success_writer.flush()
    return success_count, fail_count

def main():
    start = datetime.now()
    send_email("VPS 終極任務啟動", f"策略: ArcGIS + OSM + 店名搜索\n路徑: {CURRENT_DIR}", is_html=True)
    
    if not os.path.exists(SOURCE_DIR):
        print(f"❌ 錯誤: {SOURCE_DIR} 不存在")
        return

    try:
        files = [f for f in os.listdir(SOURCE_DIR) if f.endswith('.csv')]
        
        first_df = pd.read_csv(os.path.join(SOURCE_DIR, files[0]))
        fieldnames = list(first_df.columns)
        if 'lat' not in fieldnames: fieldnames.extend(['lat', 'lng'])
        failed_writer = CSVBatchWriter(FAILED_FILE, fieldnames)
        
        print(f"🔥 GeoTool 100% Mode | Files: {len(files)}")
        
        total_s = 0
        total_f = 0
        
        for f in files: 
            s, f_count = process_file(f, failed_writer)
            total_s += s
            total_f += f_count
            
        failed_writer.flush()
        
        elapsed = datetime.now() - start
        send_email("✅ 任務完成", f"成功: {total_s}筆\n失敗: {total_f}筆\n耗時: {elapsed}", is_html=True)
        
        print(f"\n🏁 全部任務完成！")
        print(f"✅ 成功: {total_s}")
        print(f"❌ 失敗: {total_f} (已儲存至 {FAILED_FILE})")
        
    except Exception as e:
        print(f"❌ 執行期間發生錯誤: {e}")
        send_email("❌ 任務異常", str(e))

if __name__ == "__main__":
    main()
