import pandas as pd
import os

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(CURRENT_DIR)))
INPUT_DIR = os.path.join(BASE_DIR, '4-最終資料(含座標)', 'Final_Data_With_Geo')
REPAIR_DIR = os.path.join(BASE_DIR, '4-最終資料(含座標)', '錯誤資料重新修復')
OUTPUT_DIR = os.path.join(BASE_DIR, '4-最終資料(含座標)')

MAIN_FILE = os.path.join(INPUT_DIR, 'geo_clean_全台縣市餐飲資料.csv')
FIXED_FILE = os.path.join(REPAIR_DIR, 'final_fixed_records.csv')
OUTPUT_FILE = os.path.join(OUTPUT_DIR, 'geo_clean_全台縣市餐飲資料_完整版.csv')

if not os.path.exists(OUTPUT_DIR):
    os.makedirs(OUTPUT_DIR)
if not os.path.exists(REPAIR_DIR):
    os.makedirs(REPAIR_DIR)

def load_csv_robust(filepath):
    if not os.path.exists(filepath):
        print(f"❌ 找不到檔案: {filepath}")
        return None
    try:
        return pd.read_csv(filepath, encoding='utf-8')
    except UnicodeDecodeError:
        try:
            return pd.read_csv(filepath, encoding='utf-8-sig')
        except UnicodeDecodeError:
            return pd.read_csv(filepath, encoding='cp950')

def main():
    print("🚀 啟動合併工具...")

    df_main = load_csv_robust(MAIN_FILE)
    if df_main is None: return
    print(f"📄 主資料庫讀取成功: {len(df_main)} 筆資料")
    
    standard_columns = list(df_main.columns)
    print(f"🎯 標準欄位結構 ({len(standard_columns)}欄): {standard_columns}")

    df_fixed = load_csv_robust(FIXED_FILE)
    if df_fixed is None: return
    print(f"🔧 修復檔讀取成功: {len(df_fixed)} 筆資料")

    print("⚡ 正在對齊欄位格式...")
    
    df_fixed_aligned = df_fixed.reindex(columns=standard_columns)
    
    print("🔗 正在將資料塞入主資料庫...")
    
    df_final = pd.concat([df_main, df_fixed_aligned], ignore_index=True)
    
    before_dedup = len(df_final)
    if '標準店名' in df_final.columns and '地址' in df_final.columns:
        df_final.drop_duplicates(subset=['標準店名', '地址'], keep='last', inplace=True)
    
    dedup_count = before_dedup - len(df_final)
    if dedup_count > 0:
        print(f"🧹 自動移除了 {dedup_count} 筆重複資料")

    df_final.to_csv(OUTPUT_FILE, index=False, encoding='utf-8-sig')
    
    print("-" * 30)
    print(f"🎉 合併完成！")
    print(f"📊 原始筆數: {len(df_main)}")
    print(f"➕ 新增筆數: {len(df_fixed)}")
    print(f"📈 最終筆數: {len(df_final)}")
    print(f"💾 檔案已儲存為: {OUTPUT_FILE}")

if __name__ == "__main__":
    main()
