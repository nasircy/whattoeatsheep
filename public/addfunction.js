const API_ENDPOINT = (() => {
  const protocol = window.location.protocol;
  const host = window.location.host;
  return `${protocol}//${host}/api/whattoeat/upload`;
})();

const TAIWAN_DISTRICTS = {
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
    "嘉義縣": ["太保市", "朴子市", "布袋鎮", "大林鎮", "民雄鄉", "溪口鄉", "新港鄉", "六腳鄉", "東石鄉", "義竹鄉", "鹿草鄉", "水上鄉", "中埔鄉", "竹崎鄉", "梅山鄉", "番路鄉", "大埔鄉", "阿里山鄉"],
    "臺南市": ["中西區", "東區", "南區", "北區", "安平區", "安南區", "永康區", "歸仁區", "新化區", "左鎮區", "玉井區", "楠西區", "南化區", "仁德區", "關廟區", "龍崎區", "官田區", "麻豆區", "佳里區", "西港區", "七股區", "將軍區", "學甲區", "北門區", "新營區", "後壁區", "白河區", "東山區", "六甲區", "下營區", "柳營區", "鹽水區", "善化區", "大內區", "山上區", "新市區", "安定區"],
    "高雄市": ["楠梓區", "左營區", "鼓山區", "三民區", "鹽埕區", "前金區", "新興區", "苓雅區", "前鎮區", "旗津區", "小港區", "鳳山區", "林園區", "大寮區", "大樹區", "大社區", "仁武區", "鳥松區", "岡山區", "橋頭區", "燕巢區", "田寮區", "阿蓮區", "路竹區", "湖內區", "茄萣區", "永安區", "彌陀區", "梓官區", "旗山區", "美濃區", "六龜區", "甲仙區", "杉林區", "內門區", "茂林區", "桃源區", "那瑪夏區"],
    "屏東縣": ["屏東市", "潮州鎮", "東港鎮", "恆春鎮", "萬丹鄉", "長治鄉", "麟洛鄉", "九如鄉", "里港鄉", "鹽埔鄉", "高樹鄉", "萬巒鄉", "內埔鄉", "竹田鄉", "新埤鄉", "枋寮鄉", "新園鄉", "崁頂鄉", "林邊鄉", "南州鄉", "佳冬鄉", "琉球鄉", "車城鄉", "滿州鄉", "枋山鄉", "三地門鄉", "霧臺鄉", "瑪家鄉", "泰武鄉", "來義鄉", "春日鄉", "獅子鄉", "牡丹鄉"],
    "花蓮縣": ["花蓮市", "鳳林鎮", "玉里鎮", "新城鄉", "吉安鄉", "壽豐鄉", "光復鄉", "豐濱鄉", "瑞穗鄉", "富里鄉", "秀林鄉", "萬榮鄉", "卓溪鄉"],
    "臺東縣": ["臺東市", "成功鎮", "關山鎮", "卑南鄉", "大武鄉", "太麻里鄉", "東河鄉", "長濱鄉", "鹿野鄉", "池上鄉", "綠島鄉", "蘭嶼鄉", "延平鄉", "海端鄉", "達仁鄉", "金峰鄉"],
    "澎湖縣": ["馬公市", "湖西鄉", "白沙鄉", "西嶼鄉", "望安鄉", "七美鄉"],
    "金門縣": ["金城鎮", "金湖鎮", "金沙鎮", "金寧鄉", "烈嶼鄉", "烏坵鄉"],
    "連江縣": ["南竿鄉", "北竿鄉", "莒光鄉", "東引鄉"]
};

let currentMode = 'regional';

window.onload = function() {
    initCitySelect();
    initChainCheckboxes();
};

function toggleMode() {
    const btnRegional = document.getElementById('btnRegional');
    const btnChain = document.getElementById('btnChain');
    const toggleBg = document.getElementById('toggleBg');
    const regSection = document.getElementById('regionalSection');
    const chainSection = document.getElementById('chainSection');

    if (currentMode === 'regional') {
        currentMode = 'chain';
        toggleBg.style.transform = 'translateX(100%)';
        btnRegional.classList.remove('active');
        btnChain.classList.add('active');
        regSection.classList.add('hidden');
        chainSection.classList.remove('hidden');
    } else {
        currentMode = 'regional';
        toggleBg.style.transform = 'translateX(0)';
        btnChain.classList.remove('active');
        btnRegional.classList.add('active');
        chainSection.classList.add('hidden');
        regSection.classList.remove('hidden');
    }
}

function initCitySelect() {
    const citySelect = document.getElementById('city');
    Object.keys(TAIWAN_DISTRICTS).forEach(city => {
        const option = document.createElement('option');
        option.value = city;
        option.textContent = city;
        citySelect.appendChild(option);
    });
}

function initChainCheckboxes() {
    const container = document.getElementById('chainCityList');
    Object.keys(TAIWAN_DISTRICTS).forEach(city => {
        const label = document.createElement('label');
        label.className = "cursor-pointer select-none";
        label.innerHTML = `
            <input type="checkbox" name="chainCity" value="${city}" class="hidden city-checkbox">
            <div class="border border-zinc-200 rounded-md py-2 px-1 text-center text-sm text-zinc-600 transition-colors hover:bg-zinc-50">
                ${city}
            </div>
        `;
        container.appendChild(label);
    });
}

window.updateDistricts = function() {
    const citySelect = document.getElementById('city');
    const districtSelect = document.getElementById('shopTag');
    const selectedCity = citySelect.value;

    districtSelect.innerHTML = '<option value="" disabled selected>請選擇行政區</option>';

    if (selectedCity && TAIWAN_DISTRICTS[selectedCity]) {
        districtSelect.disabled = false;
        districtSelect.classList.remove('bg-zinc-100', 'text-zinc-500', 'disabled:cursor-not-allowed');
        districtSelect.classList.add('bg-white', 'text-zinc-900');

        TAIWAN_DISTRICTS[selectedCity].forEach(district => {
            const option = document.createElement('option');
            option.value = district;
            option.textContent = district;
            districtSelect.appendChild(option);
        });
    } else {
        districtSelect.disabled = true;
        districtSelect.innerHTML = '<option value="" disabled selected>請先選擇縣市</option>';
        districtSelect.classList.add('bg-zinc-100', 'text-zinc-500', 'disabled:cursor-not-allowed');
    }
};

const imageInput = document.getElementById('imageInput');
const previewArea = document.getElementById('previewArea');
let selectedFiles = [];

imageInput.addEventListener('change', function(e) {
    const files = Array.from(e.target.files);
    if (files.length > 5) {
        Swal.fire({
            title: '圖片數量過多',
            text: '最多只能上傳 5 張圖片',
            icon: 'warning',
            confirmButtonText: '好的',
            customClass: { confirmButton: 'custom-confirm-button' }
        });
        imageInput.value = "";
        previewArea.innerHTML = '';
        selectedFiles = [];
        return;
    }
    selectedFiles = files;
    previewArea.innerHTML = '';
    selectedFiles.forEach(file => {
        const reader = new FileReader();
        reader.onload = function(e) {
            const imgWrapper = document.createElement('div');
            imgWrapper.className = 'aspect-square relative rounded-md overflow-hidden border border-zinc-200 bg-zinc-100';
            const img = document.createElement('img');
            img.src = e.target.result;
            img.className = 'w-full h-full object-cover';
            imgWrapper.appendChild(img);
            previewArea.appendChild(imgWrapper);
        };
        reader.readAsDataURL(file);
    });
});

async function processForm() {
    const shopName = document.getElementById('shopName').value.trim();
    const submitBtn = document.getElementById('submitBtn');
    const btnText = document.getElementById('btnText');
    const btnLoader = document.getElementById('btnLoader');
    
    if (!shopName) {
        Swal.fire('欄位未填', '請填寫店家名稱', 'warning');
        return;
    }

    if (selectedFiles.length === 0) {
        Swal.fire('未選擇圖片', '請務必上傳至少一張圖片', 'warning');
        return;
    }

    let shopsToUpload = [];
    let successMessage = "";

    if (currentMode === 'regional') {
        const city = document.getElementById('city').value;
        const shopTag = document.getElementById('shopTag').value;
        if (!city || !shopTag) {
            Swal.fire('欄位未填', '請選擇縣市與行政區', 'warning');
            return;
        }
        
        shopsToUpload.push({
            city: city,
            district: shopTag,
            name: shopName
        });
        
        successMessage = `已新增至【${city} - ${shopTag}】`;

    } else {
        const checkboxes = document.querySelectorAll('input[name="chainCity"]:checked');
        if (checkboxes.length === 0) {
            Swal.fire('未選擇縣市', '請至少勾選一個縣市', 'warning');
            return;
        }

        let totalDistricts = 0;

        checkboxes.forEach(cb => {
            const city = cb.value;
            const districts = TAIWAN_DISTRICTS[city];
            if (districts) {
                districts.forEach(dist => {
                    shopsToUpload.push({
                        city: city,
                        district: dist,
                        name: shopName
                    });
                    totalDistricts++;
                });
            }
        });
        successMessage = `連鎖設定成功！\n已寫入 ${checkboxes.length} 個縣市 (共 ${totalDistricts} 個行政區)`;
    }

    submitBtn.disabled = true;
    btnLoader.style.display = 'block';

    try {
        btnText.innerText = '圖片處理中...';
        const compressPromises = selectedFiles.map(file => compressImage(file));
        const compressedBase64s = await Promise.all(compressPromises);

        btnText.innerText = '上傳與寫入...';

        const payload = {
            shops: shopsToUpload, 
            images: compressedBase64s 
        };

        const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (response.ok && result.status === 'success') {
            Swal.fire({
                title: '新增成功',
                text: successMessage,
                icon: 'success',
                confirmButtonText: '確定',
                customClass: { confirmButton: 'custom-confirm-button' }
            });
            resetForm();
        } else {
            throw new Error(result.message || '伺服器發生錯誤');
        }

    } catch (error) {
        console.error(error);
        Swal.fire('發生錯誤', error.message || '無法連線伺服器', 'error');
    } finally {
        submitBtn.disabled = false;
        btnText.innerText = '確認新增';
        btnLoader.style.display = 'none';
    }
}

function resetForm() {
    document.getElementById('shopName').value = '';
    document.getElementById('imageInput').value = '';
    previewArea.innerHTML = '';
    selectedFiles = [];
    
    if (currentMode === 'regional') {
        document.getElementById('city').value = '';
        updateDistricts();
    } else {
        document.querySelectorAll('input[name="chainCity"]').forEach(cb => cb.checked = false);
    }
}

function compressImage(file) {
    return new Promise((resolve, reject) => {
        const maxWidth = 1200; 
        const maxHeight = 1200;
        
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = function(event) {
            const img = new Image();
            img.src = event.target.result;
            
            img.onload = function() {
                let width = img.width;
                let height = img.height;
                
                if (width > height) {
                    if (width > maxWidth) {
                        height = Math.round(height * (maxWidth / width));
                        width = maxWidth;
                    }
                } else {
                    if (height > maxHeight) {
                        width = Math.round(width * (maxHeight / height));
                        height = maxHeight;
                    }
                }

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                const MAX_SIZE_CHARS = 700000; 
                let quality = 0.8; 
                let dataUrl = canvas.toDataURL('image/jpeg', quality);
                while (dataUrl.length > MAX_SIZE_CHARS && quality > 0.1) {
                    quality -= 0.1;
                    dataUrl = canvas.toDataURL('image/jpeg', quality);
                    console.log(`圖片仍太大 (${Math.round(dataUrl.length/1024)}K chars)，降質重壓... Quality: ${quality.toFixed(1)}`);
                }

                console.log(`最終壓縮品質: ${quality.toFixed(1)}, 大小約: ${Math.round(dataUrl.length / 1024)} KB (Base64)`);
                resolve(dataUrl);
            };
            
            img.onerror = function(err) {
                console.error("圖片載入失敗", err);
                reject(err);
            };
        };
        reader.onerror = function(err) {
            console.error("檔案讀取失敗", err);
            reject(err);
        };
    });
}