import pandas as pd
import os
import requests
import random
import time
import sys
import threading
import csv
from concurrent.futures import ThreadPoolExecutor, as_completed
import urllib3

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(CURRENT_DIR)))
SOURCE_DIR = os.path.join(BASE_DIR, '3-清洗後資料', 'Cleaned_Data_For_Firebase')
DEST_DIR = os.path.join(BASE_DIR, '4-最終資料(含座標)', 'Final_Data_With_Geo')
PROXY_FILE = os.path.join(CURRENT_DIR, 'valid_proxies.csv')

MAX_WORKERS = 100
BATCH_SIZE = 50

API_URL = "https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates"

if not os.path.exists(DEST_DIR):
    os.makedirs(DEST_DIR)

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

class ProgressBar:
    def __init__(self, total, prefix='', suffix='', decimals=1, length=40, fill='█'):
        self.total = total
        self.prefix = prefix
        self.suffix = suffix
        self.decimals = decimals
        self.length = length
        self.fill = fill
        self.iteration = 0
        self.start_time = time.time()

    def update(self, n=1, extra_info=''):
        self.iteration += n
        percent = ("{0:." + str(self.decimals) + "f}").format(100 * (self.iteration / float(self.total)))
        filled_length = int(self.length * self.iteration // self.total)
        bar = self.fill * filled_length + '-' * (self.length - filled_length)
        
        elapsed = time.time() - self.start_time
        speed = self.iteration / elapsed if elapsed > 0 else 0
        
        sys.stdout.write(f'\r{self.prefix} |{bar}| {percent}% ({self.iteration}/{self.total}) | 🚀 {speed:.1f}筆/秒 | {extra_info} {self.suffix}')
        sys.stdout.flush()
        
    def finish(self):
        sys.stdout.write('\n')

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
            if len(self.buffer) >= BATCH_SIZE:
                self.flush_unsafe()
    
    def flush(self):
        with self.lock:
            self.flush_unsafe()
            
    def flush_unsafe(self):
        if not self.buffer: return
        try:
            with open(self.filepath, 'a', newline='', encoding='utf-8-sig') as f:
                writer = csv.DictWriter(f, fieldnames=self.fieldnames)
                writer.writerows(self.buffer)
            self.buffer = []
        except Exception as e:
            print(f"\n❌ 寫入失敗: {e}")

def fetch_lat_lng_arcgis(address):
    if not address: return None, None
    params = {'f': 'json', 'singleLine': address, 'maxLocations': 1}
    
    for _ in range(2):
        try:
            proxies = get_random_proxy_dict()
            response = requests.get(API_URL, params=params, proxies=proxies, timeout=3, verify=False)
            if response.status_code == 200:
                data = response.json()
                if data.get('candidates'):
                    loc = data['candidates'][0]['location']
                    return loc['y'], loc['x']
                return None, None
        except: continue
    return None, None

def construct_full_address(row):
    city = str(row.get('城市', '')).replace('nan', '').strip()
    district = str(row.get('行政區', '')).replace('nan', '').strip()
    addr = str(row.get('地址', '')).replace('nan', '').strip()
    full = addr
    if district and district not in full: full = district + full
    if city and city not in full: full = city + full
    full = full.replace('·', '').replace(' ', '')
    return full if len(full) >= 3 else None

def process_row(row):
    if pd.notna(row.get('lat')) and str(row.get('lat')) != '':
        return row

    full_addr = construct_full_address(row)
    if full_addr:
        lat, lng = fetch_lat_lng_arcgis(full_addr)
        row['lat'] = lat
        row['lng'] = lng
    return row

def process_file(filename):
    print(f"\n📂 準備處理: {filename}")
    src_path = os.path.join(SOURCE_DIR, filename)
    dst_path = os.path.join(DEST_DIR, f"geo_{filename}")
    
    try:
        df = pd.read_csv(src_path, encoding='utf-8')
    except:
        df = pd.read_csv(src_path, encoding='cp950')
        
    if 'lat' not in df.columns: df['lat'] = None
    if 'lng' not in df.columns: df['lng'] = None
    
    fieldnames = list(df.columns)
    if 'lat' not in fieldnames: fieldnames.extend(['lat', 'lng'])
    
    processed_map_links = set()
    if os.path.exists(dst_path):
        try:
            df_done = pd.read_csv(dst_path, encoding='utf-8-sig')
            if '地圖連結' in df_done.columns:
                processed_map_links = set(df_done['地圖連結'].astype(str))
                print(f"   🔄 偵測到已處理檔案，自動跳過 {len(processed_map_links)} 筆資料...")
        except: pass

    all_rows = df.to_dict('records')
    pending_rows = []
    
    for row in all_rows:
        map_link = str(row.get('地圖連結', ''))
        has_geo = (pd.notna(row.get('lat')) and str(row.get('lat')) != '')
        
        if map_link not in processed_map_links and not has_geo:
            pending_rows.append(row)
            
    total_tasks = len(pending_rows)
    if total_tasks == 0:
        print("   ✅ 此檔案已全部處理完畢！")
        return

    print(f"   ⚡ 啟動 {MAX_WORKERS} 線程處理 {total_tasks} 筆新資料...")
    
    writer = CSVBatchWriter(dst_path, fieldnames)
    pbar = ProgressBar(total_tasks, prefix='   ⏳ 進度', length=30)
    
    success_count = 0
    
    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
        future_to_row = {executor.submit(process_row, row): row for row in pending_rows}
        
        for future in as_completed(future_to_row):
            result = future.result()
            
            writer.add(result)
            
            if result.get('lat'): success_count += 1
            pbar.update(1, f"✅ 成功: {success_count}")
            
    writer.flush()
    pbar.finish()
    print(f"   🎉 檔案完成！已儲存至: {dst_path}")

def main():
    if not os.path.exists(SOURCE_DIR):
        print(f"❌ 錯誤: 找不到資料夾 {SOURCE_DIR}")
        return
        
    files = [f for f in os.listdir(SOURCE_DIR) if f.endswith('.csv')]
    print(f"🔥 GeoTool Ultimate 啟動 | Proxy: {len(PROXY_POOL)} 個 | 即時存檔模式")
    
    for f in files:
        process_file(f)
    print("\n🏁 所有任務執行完畢。")

if __name__ == "__main__":
    main()
