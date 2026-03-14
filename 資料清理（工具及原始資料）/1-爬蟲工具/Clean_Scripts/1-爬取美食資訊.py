import time
import random
import os
import csv
import subprocess
import requests
import pandas as pd
import threading
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime

from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.options import Options

from webdriver_manager.chrome import ChromeDriverManager
from webdriver_manager.core.os_manager import ChromeType

from colorama import Fore, Style, init

init(autoreset=True)

BREVO_API_KEY = os.getenv("BREVO_API_KEY", "")
SENDER_EMAIL = os.getenv("BREVO_SENDER_EMAIL", "")
SENDER_NAME = os.getenv("BREVO_SENDER_NAME", "")
RECEIVER_EMAIL = os.getenv("BREVO_RECEIVER_EMAIL", "")

MAX_WORKERS = 3
TOTAL_CITIES_TO_CRAWL = 12
HEADLESS_MODE = True

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(CURRENT_DIR)))
OUTPUT_FOLDER = os.path.join(BASE_DIR, '2-爬蟲輸出', 'Raw_Data_Priority')
LOG_FILE = os.path.join(OUTPUT_FOLDER, 'completed_cities.txt')

if not os.path.exists(OUTPUT_FOLDER):
    os.makedirs(OUTPUT_FOLDER)

DRIVER_EXECUTABLE_PATH = None

SEARCH_KEYWORDS = [
    "滷肉飯", "雞肉飯", "控肉飯", "排骨飯", "豬腳飯",
    "炒飯", "燴飯", "粥", "海產粥",
    "麵店", "牛肉麵", "陽春麵", "切仔麵", "乾麵",
    "水餃", "鍋貼", "蒸餃", "湯包", "小籠包", "肉圓",
    "便當", "自助餐", "燒臘", "健康餐盒",
    "麵線", "肉羹", "魷魚羹", "土魠魚羹",
    "刈包", "潤餅", "碗粿", "米糕", "蘿蔔糕",
    "蔥油餅", "胡椒餅", "韭菜盒",
    "臭豆腐", "蚵仔煎", "甜不辣", 
    "鹹酥雞", "雞排", "炸雞", "烤鴨",
    "滷味", "東山鴨頭", "鹹水雞", "煙燻滷味",
    "串燒", "燒烤", "居酒屋", "熱炒", "海鮮餐廳",
    "火鍋", "麻辣鍋", "小火鍋", "臭臭鍋", "壽喜燒",
    "羊肉爐", "薑母鴨", "藥燉排骨",
    "日式料理", "壽司", "生魚片", "丼飯", "拉麵", "咖哩",
    "韓式料理", "韓式炸雞", 
    "泰式料理", "越式料理", "印度料理",
    "港式飲茶", "茶餐廳",
    "義大利麵", "披薩", "漢堡", "美式餐廳", "牛排", "鐵板燒",
    "早餐", "早午餐", "蛋餅", "飯糰", "三明治",
    "素食", "蔬食", "沙拉", "波奇碗",
    "咖啡廳", "甜點", "蛋糕", "鬆餅", "肉桂捲",
    "麵包店", "車輪餅", "雞蛋糕", "地瓜球", "章魚燒",
    "手搖飲", "飲料店", "果汁",
    "冰店", "豆花", "剉冰", "雪花冰", "冰淇淋"
]

TAIWAN_DISTRICTS = {
  "基隆市": ["仁愛區", "信義區", "中正區", "中山區", "安樂區", "暖暖區", "七堵區"],
  "臺北市": ["中正區", "大同區", "中山區", "松山區", "大安區", "萬華區", "信義區", "士林區", "北投區", "內湖區", "南港區", "文山區"],
  "新北市": ["板橋區", "新莊區", "中和區", "永和區", "土城區", "樹林區", "三峽區", "鶯歌區", "三重區", "蘆洲區", "五股區", "泰山區", "林口區", "八里區", "淡水區", "三芝區", "石門區", "金山區", "萬里區", "汐止區", "瑞芳區", "貢寮區", "平溪區", "雙溪區", "新店區", "深坑區", "石碇區", "坪林區", "烏來區"],
  "桃園市": ["桃園區", "中壢區", "大溪區", "楊梅區", "蘆竹區", "大園區", "龜山區", "八德區", "龍潭區", "平鎮區", "新屋區", "觀音區", "復興區"],
  "新竹市": ["東區", "北區", "香山區"],
  "新竹縣": ["竹北市", "竹東鎮", "新埔鎮", "關西鎮", "湖口鄉", "新豐鄉", "芎林鄉", "橫山鄉", "北埔鄉", "寶山鄉", "峨眉鄉", "尖石鄉", "五峰鄉"],
  "宜蘭縣": ["宜蘭市", "羅東鎮", "蘇澳鎮", "頭城鎮", "礁溪鄉", "壯圍鄉", "員山鄉", "冬山鄉", "五結鄉", "三星鄉", "大同鄉", "南澳鄉"],
  "苗栗縣": ["苗栗市", "頭份市", "竹南鎮", "後龍鎮", "通霄鎮", "苑裡鎮", "卓蘭鎮", "造橋鄉", "西湖鄉", "頭屋鄉", "公館鄉", "銅鑼鄉", "三義鄉", "大湖鄉", "獅潭鄉", "泰安鄉", "南庄鄉"],
  "臺中市": ["中區", "東區", "南區", "西區", "北區", "北屯區", "西屯區", "南屯區", "太平區", "大里區", "霧峰區", "烏日區", "豐原區", "后里區", "石岡區", "東勢區", "和平區", "新社區", "潭子區", "大雅區", "神岡區", "大肚區", "沙鹿區", "龍井區", "梧棲區", "清水區", "大甲區", "外埔區", "大安區"],
  "彰化縣": ["彰化市", "員林市", "和美鎮", "鹿港鎮", "溪湖鎮", "二林鎮", "田中鎮", "北斗鎮", "花壇鄉", "芬園鄉", "大村鄉", "埔心鄉", "永靖鄉", "社頭鄉", "二水鄉", "田尾鄉", "埤頭鄉", "芳苑鄉", "大城鄉", "竹塘鄉", "溪州鄉", "秀水鄉", "伸港鄉", "線西鄉", "福興鄉", "埔鹽鄉"],
  "南投縣": ["南投市", "埔里鎮", "草屯鎮", "竹山鎮", "集集鎮", "名間鄉", "鹿谷鄉", "中寮鄉", "魚池鄉", "國姓鄉", "水里鄉", "信義鄉", "仁愛鄉"],
  "雲林縣": ["斗六市", "斗南鎮", "虎尾鎮", "西螺鎮", "土庫鎮", "北港鎮", "古坑鄉", "大埤鄉", "莿桐鄉", "林內鄉", "二崙鄉", "崙背鄉", "麥寮鄉", "東勢鄉", "褒忠鄉", "臺西鄉", "元長鄉", "四湖鄉", "口湖鄉", "水林鄉"],
  "嘉義市": ["東區", "西區"],
  "嘉義縣": ["太保市", "朴子市", "布袋鎮", "大林鎮", "民雄鄉", "溪口鄉", "新港鄉", "六腳鄉", "東石鄉", "義竹鄉", "鹿草鄉", "水上鄉", "中埔鄉", "竹崗鄉", "梅山鄉", "番路鄉", "大埔鄉", "阿里山鄉"],
  "臺南市": ["中西區", "東區", "南區", "北區", "安平區", "安南區", "永康區", "歸仁區", "新化區", "左鎮區", "玉井區", "楠西區", "南化區", "仁德區", "關廟區", "龍崎區", "官田區", "麻豆區", "佳里區", "西港區", "七股區", "將軍區", "學甲區", "北門區", "新營區", "後壁區", "白河區", "東山區", "六甲區", "下營區", "柳營區", "鹽水區", "善化區", "大內區", "山上區", "新市區", "安定區"],
  "高雄市": ["楠梓區", "左營區", "鼓山區", "三民區", "鹽埕區", "前金區", "新興區", "苓雅區", "前鎮區", "旗津區", "小港區", "鳳山區", "林園區", "大寮區", "大樹區", "大社區", "仁武區", "鳥松區", "岡山區", "橋頭區", "燕巢區", "田寮區", "阿蓮區", "路竹區", "湖內區", "茄萣區", "永安區", "彌陀區", "梓官區", "旗山區", "美濃區", "六龜區", "甲仙區", "杉林區", "內門區", "茂林區", "桃源區", "那瑪夏區"],
  "屏東縣": ["屏東市", "潮州鎮", "東港鎮", "恆春鎮", "萬丹鄉", "長治鄉", "麟洛鄉", "九如鄉", "里港鄉", "鹽埔鄉", "高樹鄉", "萬巒鄉", "內埔鄉", "竹田鄉", "新埤鄉", "枋寮鄉", "新園鄉", "崁頂鄉", "林邊鄉", "南州鄉", "佳冬鄉", "琉球鄉", "車城鄉", "滿州鄉", "枋山鄉", "三地門鄉", "霧臺鄉", "瑪家鄉", "泰武鄉", "來義鄉", "春日鄉", "獅子鄉", "牡丹鄉"],
  "花蓮縣": ["花蓮市", "鳳林鎮", "玉里鎮", "新城鄉", "吉安鄉", "壽豐鄉", "光復鄉", "豐濱鄉", "瑞穗鄉", "富里鄉", "秀林鄉", "萬榮鄉", "卓溪鄉"],
  "臺東縣": ["臺東市", "成功鎮", "關山鎮", "卑南鄉", "大武鄉", "太麻里鄉", "東河鄉", "長濱鄉", "鹿野鄉", "池上鄉", "綠島鄉", "蘭嶼鄉", "延平鄉", "海端鄉", "達仁鄉", "金峰鄉"],
  "澎湖縣": ["馬公市", "湖西鄉", "白沙鄉", "西嶼鄉", "望安鄉", "七美鄉"],
  "金門縣": ["金城鎮", "金湖鎮", "金沙鎮", "金寧鄉", "烈嶼鄉", "烏坵鄉"],
  "連江縣": ["南竿鄉", "北竿鄉", "莒光鄉", "東引鄉"]
}

CITY_PRIORITY_LIST = [
    "臺北市", "新北市", "基隆市", "桃園市", "新竹市", "新竹縣", "宜蘭縣",
    "臺中市", "苗栗縣", "彰化縣", "南投縣", "雲林縣",
    "臺南市", "嘉義市", "嘉義縣", "高雄市", "屏東縣",
    "花蓮縣", "臺東縣", "澎湖縣", "金門縣", "連江縣"
]

if not os.path.exists(OUTPUT_FOLDER):
    os.makedirs(OUTPUT_FOLDER)

lock = threading.Lock()

def kill_zombie_processes():
    print(f"{Fore.YELLOW}🧹 正在清理殭屍程序 (Chrome & Driver)...")
    try:
        subprocess.run(['pkill', '-9', 'chromedriver'], stderr=subprocess.DEVNULL)
        subprocess.run(['pkill', '-9', 'Google Chrome'], stderr=subprocess.DEVNULL)
        time.sleep(2)
    except Exception:
        pass

def load_completed_cities():
    if not os.path.exists(LOG_FILE):
        return set()
    with open(LOG_FILE, "r", encoding="utf-8") as f:
        return set(line.strip() for line in f)

def mark_city_completed(city):
    with lock:
        with open(LOG_FILE, "a", encoding="utf-8") as f:
            f.write(f"{city}\n")

def send_brevo_notification(subject, message):
    url = "https://api.brevo.com/v3/smtp/email"
    headers = {"accept": "application/json", "api-key": BREVO_API_KEY, "content-type": "application/json"}
    payload = {
        "sender": {"name": SENDER_NAME, "email": SENDER_EMAIL},
        "to": [{"email": RECEIVER_EMAIL}],
        "subject": subject,
        "htmlContent": f"<html><body><h3>{subject}</h3><p>{message}</p><p>時間: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p></body></html>"
    }
    try:
        requests.post(url, json=payload, headers=headers)
    except:
        pass

def setup_driver():
    chrome_options = Options()
    if HEADLESS_MODE:
        chrome_options.add_argument("--headless=new") 
    
    chrome_options.add_argument("--window-size=1600,900")
    chrome_options.add_argument("--disable-gpu")
    chrome_options.add_argument("--disable-blink-features=AutomationControlled")
    chrome_options.add_argument("--no-sandbox")
    chrome_options.add_argument("--disable-dev-shm-usage")
    chrome_options.add_argument("--disable-extensions")
    chrome_options.add_argument("--blink-settings=imagesEnabled=false")
    chrome_options.add_argument("--lang=zh-TW")
    prefs = {"intl.accept_languages": "zh-TW"}
    chrome_options.add_experimental_option("prefs", prefs)
    chrome_options.add_argument("user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
    
    try:
        service = Service(executable_path=DRIVER_EXECUTABLE_PATH)
        driver = webdriver.Chrome(service=service, options=chrome_options)
        driver.set_page_load_timeout(60)
        return driver
    except Exception as e:
        print(f"{Fore.RED}❌ Driver 初始化失敗 ({e})，重試中...")
        time.sleep(2)
        try:
            service = Service(executable_path=DRIVER_EXECUTABLE_PATH)
            driver = webdriver.Chrome(service=service, options=chrome_options)
            return driver
        except Exception as e2:
            print(f"{Fore.RED}❌ 二次初始化失敗: {e2}")
            return None

def save_single_row(filename, data_dict):
    file_exists = os.path.isfile(filename)
    fieldnames = ["城市", "行政區", "搜尋關鍵字", "原始店名", "店家資訊_地址", "圖片連結", "地圖連結"]
    with open(filename, mode='a', newline='', encoding='utf-8-sig') as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        if not file_exists:
            writer.writeheader()
        writer.writerow(data_dict)

def load_existing_shops(filename):
    existing = set()
    if not os.path.exists(filename):
        return existing
    try:
        with open(filename, 'r', encoding='utf-8-sig') as f:
            reader = csv.DictReader(f)
            for row in reader:
                if '原始店名' in row and row['原始店名']:
                    existing.add(row['原始店名'])
    except:
        pass
    return existing

def get_row_count(filename):
    if not os.path.exists(filename): return 0
    try:
        with open(filename, 'r', encoding='utf-8-sig') as f:
            return sum(1 for line in f) - 1
    except: return 0

def process_city_task(city_data):
    city, districts = city_data
    time.sleep(random.uniform(1, 3)) 
    
    driver = None
    filename = os.path.join(OUTPUT_FOLDER, f"raw_{city}.csv")
    
    existing_shops = load_existing_shops(filename)
    
    print(f"{Fore.MAGENTA}▶️  [啟動線程] 正在處理：{city} (目前資料庫已有 {len(existing_shops)} 筆)")

    try:
        driver = setup_driver()
        if not driver:
            print(f"{Fore.RED}❌ {city} 無法啟動 Driver，跳過此任務")
            return None

        for district in districts:
            for keyword in SEARCH_KEYWORDS:
                search_term = f"{city}{district} {keyword}"
                url = f"https://www.google.com/maps/search/{search_term}?hl=zh-TW&entry=ttu"
                
                try:
                    driver.get(url)
                    time.sleep(random.uniform(2, 3))
                    
                    try:
                        div = driver.find_element(By.CSS_SELECTOR, 'div[role="feed"]')
                    except:
                        continue

                    last_h = driver.execute_script("return arguments[0].scrollHeight", div)
                    
                    scroll_fail_count = 0
                    for _ in range(6):
                        driver.execute_script("arguments[0].scrollTop = arguments[0].scrollHeight", div)
                        time.sleep(2)
                        new_h = driver.execute_script("return arguments[0].scrollHeight", div)
                        if new_h == last_h:
                            scroll_fail_count += 1
                            if scroll_fail_count >= 2: break
                        else:
                            scroll_fail_count = 0
                        last_h = new_h

                    cards = driver.find_elements(By.CSS_SELECTOR, "a[href*='/maps/place/']")
                    new_count = 0
                    
                    for card in cards:
                        try:
                            raw_name = card.get_attribute("aria-label")
                            if not raw_name: continue
                            
                            if raw_name in existing_shops:
                                continue
                                
                            link = card.get_attribute("href")
                            
                            img_url = "無圖片"
                            try:
                                imgs = card.find_element(By.XPATH, "./..").find_elements(By.TAG_NAME, "img")
                                for img in imgs:
                                    src = img.get_attribute("src")
                                    if src and "http" in src and "data:image" not in src:
                                        img_url = src.split('=')[0] + "=s1600-rj" if "googleusercontent" in src else src
                                        break
                            except: pass

                            addr = "無法讀取"
                            try: addr = card.find_element(By.XPATH, "./..").text.replace("\n", "  ")
                            except: pass

                            save_single_row(filename, {
                                "城市": city, "行政區": district, "搜尋關鍵字": keyword,
                                "原始店名": raw_name, "店家資訊_地址": addr,
                                "圖片連結": img_url, "地圖連結": link
                            })
                            
                            existing_shops.add(raw_name)
                            new_count += 1
                        except: continue
                except Exception as e:
                    continue
                
                time.sleep(1) 

        total = get_row_count(filename)
        mark_city_completed(city)
        print(f"{Fore.GREEN}🎉 [完成] {city} 資料收集完畢 (總共 {total} 筆)")
        send_brevo_notification(f"✅ {city} 爬取完成", f"多線程任務回報：{city} 已完成。<br>筆數：{total}")
        return city

    except Exception as e:
        print(f"{Fore.RED}❌ [嚴重錯誤] {city} 發生異常: {e}")
        return None
    finally:
        if driver:
            try:
                driver.quit()
            except:
                pass

def print_progress_report(completed, pending_tasks):
    print(f"\n{Fore.YELLOW}📊 === 全台縣市進度報告 === {Style.RESET_ALL}")
    print(f"{Fore.GREEN}✅ 已完成 ({len(completed)}): {', '.join(completed)}")
    
    if not pending_tasks:
        print(f"{Fore.GREEN}🎉 全部完成！台灣制霸！")
        return

    print(f"{Fore.CYAN}⏳ 待處理 (依優先序):")
    for i, city in enumerate(pending_tasks):
        if i < 3:
            print(f"   🔥 {i+1}. {city} (優先執行)")
        else:
            print(f"      {i+1}. {city}")
    print(f"{Fore.YELLOW}===========================\n")

def main():
    global DRIVER_EXECUTABLE_PATH

    kill_zombie_processes()
    
    print(f"{Fore.CYAN}🚀 Nasir 優先序多線程爬蟲啟動 (V3.2 Mac 終極修復版)")
    
    print(f"{Fore.YELLOW}⚙️  正在檢查 ChromeDriver 版本 (鎖定穩定版)...")
    try:
        DRIVER_EXECUTABLE_PATH = ChromeDriverManager(chrome_type=ChromeType.GOOGLE).install()
        
        os.chmod(DRIVER_EXECUTABLE_PATH, 0o755)
        
        print(f"{Fore.YELLOW}🛡️  嘗試修復 Mac 權限...")
        try:
            subprocess.run(['xattr', '-d', 'com.apple.quarantine', DRIVER_EXECUTABLE_PATH], stderr=subprocess.DEVNULL)
        except:
            pass
            
        print(f"{Fore.GREEN}✅ Driver 已就緒: {DRIVER_EXECUTABLE_PATH}")
    except Exception as e:
        print(f"{Fore.RED}❌ 無法安裝 ChromeDriver: {e}")
        print(f"{Fore.YELLOW}💡 請檢查你的 Chrome 是否為標準版，而非 Beta/Canary 版")
        return

    print(f"{Fore.YELLOW}⚙️  設定並發數 (Workers): {MAX_WORKERS}")

    completed = load_completed_cities()
    
    sorted_pending_cities = []
    
    for city in CITY_PRIORITY_LIST:
        if city not in completed and city in TAIWAN_DISTRICTS:
            sorted_pending_cities.append(city)
            
    for city in TAIWAN_DISTRICTS:
        if city not in completed and city not in sorted_pending_cities:
            sorted_pending_cities.append(city)

    print_progress_report(completed, sorted_pending_cities)

    target_cities = sorted_pending_cities[:TOTAL_CITIES_TO_CRAWL]
    
    if not target_cities:
        print("🎉 所有縣市均已完成！")
        return

    tasks_to_run = [(city, TAIWAN_DISTRICTS[city]) for city in target_cities]

    print(f"{Fore.CYAN}🚀 本次批次目標: {', '.join(target_cities)}")
    send_brevo_notification("🚀 爬蟲啟動", f"開始處理：{', '.join(target_cities)}<br>並發數：{MAX_WORKERS}")

    start_time = time.time()

    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
        future_to_city = {executor.submit(process_city_task, task): task[0] for task in tasks_to_run}
        
        for future in as_completed(future_to_city):
            city = future_to_city[future]
            try:
                future.result()
            except Exception as exc:
                print(f"{Fore.RED}❌ {city} 執行期間產生例外: {exc}")

    duration = time.time() - start_time
    print(f"\n{Fore.CYAN}🏁 本次批次結束！耗時: {duration:.2f} 秒")
    send_brevo_notification("🏁 批次結束", f"已完成 {len(target_cities)} 個縣市的任務。<br>請檢查是否繼續執行。")
    
    kill_zombie_processes()

if __name__ == "__main__":
    main()
