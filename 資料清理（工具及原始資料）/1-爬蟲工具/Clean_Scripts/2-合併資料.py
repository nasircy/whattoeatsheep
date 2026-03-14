import os
import glob
import pandas as pd
from colorama import Fore, Style, init

init(autoreset=True)

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(CURRENT_DIR)))
INPUT_FOLDER = os.path.join(BASE_DIR, '2-爬蟲輸出', 'Raw_Data_Priority')
OUTPUT_FOLDER = os.path.join(BASE_DIR, '2-爬蟲輸出')
OUTPUT_FILENAME = os.path.join(OUTPUT_FOLDER, '全台縣市餐飲資料.csv')

def merge_csv_clean():
    print(f"{Fore.CYAN}🚀 開始合併作業 (標準 CSV 版)...")
    
    csv_files = glob.glob(os.path.join(INPUT_FOLDER, "raw_*.csv"))
    
    if not csv_files:
        print(f"{Fore.RED}❌ 在 {INPUT_FOLDER} 資料夾中找不到 raw_*.csv 檔案！")
        return

    print(f"{Fore.YELLOW}📂 找到 {len(csv_files)} 個 CSV 檔案，準備讀取...")

    all_dfs = []
    total_raw_rows = 0

    for filename in csv_files:
        try:
            df = pd.read_csv(filename, encoding='utf-8-sig')
            
            df = df.astype(str)
            
            if not df.empty:
                all_dfs.append(df)
                total_raw_rows += len(df)
                print(f"   ✅ 讀取: {os.path.basename(filename)} ({len(df)} 筆)")
        except Exception as e:
            print(f"   ❌ 讀取錯誤 {os.path.basename(filename)}: {e}")

    if not all_dfs:
        print(f"{Fore.RED}❌ 沒有資料可合併。")
        return

    print(f"{Fore.CYAN}🔄 正在合併並去重...")
    master_df = pd.concat(all_dfs, ignore_index=True)

    master_df_unique = master_df.drop_duplicates(subset=['原始店名', '店家資訊_地址'], keep='first')
    
    print(f"{Fore.GREEN}💎 最終有效店家數: {len(master_df_unique)} (原始: {total_raw_rows})")

    try:
        master_df_unique.to_csv(OUTPUT_FILENAME, index=False, encoding='utf-8-sig')
        
        print(f"\n{Fore.GREEN}🎉 成功！檔案已輸出至: {os.path.abspath(OUTPUT_FILENAME)}")
        print(f"{Fore.YELLOW}💡 提示：若在 VS Code 看不到顏色，請確認右下角語言模式是否為 'CSV'，或檔案是否過大。")
        
    except PermissionError:
        print(f"\n{Fore.RED}❌ 存檔失敗！檔案可能正被開啟中。")

if __name__ == "__main__":
    merge_csv_clean()
