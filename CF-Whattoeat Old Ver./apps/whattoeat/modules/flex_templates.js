
function generateShopFlex(shop, isBlindBox, radius, type) {
  const name = shop.n || shop.name || "未知店名";
  const addr = shop.a || "無地址";
  const rating = shop.r ? String(shop.r) : "-";
  const category = shop.c || "美食";
  
  let image = "https://via.placeholder.com/600x400?text=No+Image"; 
  let rawImg = null;
  if (shop.i && shop.i.length > 0) rawImg = shop.i[0];
  else if (shop.images && shop.images.length > 0) rawImg = shop.images[0];

  if (rawImg && typeof rawImg === 'string' && rawImg.startsWith('http')) {
      image = rawImg;
  }

  const mapQuery = name !== "未知店名" ? encodeURIComponent(name) : "";
  const mapLink = shop.m || ("http://googleusercontent.com/maps.google.com/?q=" + mapQuery);
  const distText = (shop.distance && shop.distance > -1) ? 
    "距離約 " + Math.round(shop.distance) + " 公尺" : "位於此行政區";

  const footerContents = [{ type: "button", style: "link", height: "sm", action: { type: "uri", label: "🌏 Google Map", uri: mapLink } }];
  
  if (isBlindBox) {
    footerContents.push({ 
      type: "button", 
      style: "secondary", 
      height: "sm", 
      margin: "sm", 
      action: { type: "postback", label: "😣 挑食，換一個", data: `action=blind_next&r=${radius}&type=${type||'food'}` } 
    });
  }

  return { 
    type: "flex", 
    altText: "推薦：" + name, 
    contents: { 
      type: "bubble", 
      hero: { type: "image", url: image, size: "full", aspectRatio: "20:13", aspectMode: "cover" }, 
      body: { 
        type: "box", layout: "vertical", contents: [ 
          { type: "text", text: name, weight: "bold", size: "xl", wrap: true }, 
          { type: "box", layout: "baseline", margin: "md", contents: [{ type: "text", text: rating, size: "sm", color: "#FFC107", flex: 0 }, { type: "text", text: category, size: "sm", color: "#999999", margin: "md", flex: 0 }] }, 
          { type: "box", layout: "vertical", margin: "lg", spacing: "sm", contents: [ { type: "box", layout: "baseline", spacing: "sm", contents: [{ type: "text", text: "📍", color: "#aaaaaa", size: "sm", flex: 1 }, { type: "text", text: addr, wrap: true, color: "#666666", size: "sm", flex: 5 }] }, { type: "box", layout: "baseline", spacing: "sm", contents: [{ type: "text", text: "📏", color: "#aaaaaa", size: "sm", flex: 1 }, { type: "text", text: distText, wrap: true, color: "#666666", size: "sm", flex: 5 }] } ] } 
        ] 
      }, 
      footer: { type: "box", layout: "vertical", spacing: "sm", contents: footerContents } 
    } 
  };
}

function generatePrettyListFlex(city, district, timeSlot, catName, listShops) {
  const rows = listShops.slice(0, 26).map((shop, i) => {
    const letter = String.fromCharCode(65 + i); 
    
    return {
      type: "box", layout: "horizontal", margin: "sm",
      contents: [
        { type: "text", text: letter + ".", size: "sm", color: "#4CAF50", flex: 1, weight: "bold" },
        { type: "text", text: shop.n || shop.name, size: "sm", color: "#555555", flex: 8, wrap: true }
      ]
    };
  });

  return {
    type: "flex",
    altText: "美食清單",
    contents: {
      type: "bubble",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#4CAF50",
        contents: [
          { type: "text", text: city + district, weight: "bold", size: "lg", color: "#FFFFFF" },
          { type: "text", text: timeSlot + " • " + catName, size: "sm", color: "#E8F5E9" }
        ]
      },
      body: { 
        type: "box", layout: "vertical", contents: [
          ...rows,
          { type: "separator", margin: "md" },
          { type: "text", text: "👇 請輸入 A~Z 查看店家圖片", size: "xs", color: "#aaaaaa", margin: "md", align: "center" }
        ] 
      }
    }
  };
}

function renderOldMenuList(city, district, shops, page, hasMore) {
  const rows = shops.map((shop, i) => ({
    type: "box", layout: "horizontal", margin: "md",
    contents: [
      { type: "text", text: String((page * 30) + i + 1) + ".", size: "md", color: "#555555", flex: 2, weight: "bold" },
      { type: "text", text: shop.name, size: "md", color: "#111111", flex: 8, wrap: true }
    ]
  }));

  const footerContents = [];
  if (hasMore) {
    footerContents.push({ type: "button", style: "primary", color: "#1DB446", height: "sm", action: { type: "message", label: "顯示更多", text: "顯示更多" } });
  } else {
    footerContents.push({ type: "text", text: "--- 已經到底囉 ---", size: "xs", color: "#aaaaaa", align: "center", margin: "sm" });
  }
  footerContents.push({ type: "button", style: "secondary", height: "sm", action: { type: "message", label: "離開", text: "離開" } });

  return {
    type: "flex",
    altText: city + district + "菜單列表",
    contents: {
      type: "bubble",
      body: {
        type: "box", layout: "vertical",
        contents: [
          { type: "text", text: "🐑 " + city + district + " 菜單列表", weight: "bold", size: "xl", color: "#1DB446" },
          { type: "separator", margin: "md" },
          ...rows,
          { type: "separator", margin: "md" },
          { type: "text", text: "👇 請在下方鍵盤，輸入上方「數字」來查看菜單", size: "xs", color: "#aaaaaa", margin: "md", align: "center" },
          { type: "box", layout: "vertical", margin: "lg", spacing: "sm", contents: footerContents }
        ]
      }
    }
  };
}

function generateCitySelectionFlex(cities) {
  const contents = [];
  for (let i = 0; i < cities.length; i += 3) {
    const rowCities = cities.slice(i, i + 3);
    const rowButtons = rowCities.map(c => ({
      type: "button", style: "secondary", margin: "xs", color: "#81C784",
      action: { type: "postback", label: c, data: `action=select_city&city=${c}` }
    }));
    contents.push({ type: "box", layout: "horizontal", margin: "md", contents: rowButtons });
  }
  return { type: "flex", altText: "選擇縣市", contents: { type: "bubble", header: { type: "box", layout: "vertical", backgroundColor: "#4CAF50", contents: [{ type: "text", text: "請告訴小羊你的縣市在哪？", weight: "bold", size: "lg", color: "#FFFFFF" }] }, body: { type: "box", layout: "vertical", contents: contents } } };
}

function generateDistrictSelectionFlex(city, districts) {
  const contents = [];
  for (let i = 0; i < districts.length; i += 3) {
    const rowDists = districts.slice(i, i + 3);
    const rowButtons = rowDists.map(d => ({
      type: "button", style: "secondary", margin: "xs", color: "#81C784",
      action: { type: "postback", label: d, data: `action=select_dist&city=${city}&dist=${d}` }
    }));
    contents.push({ type: "box", layout: "horizontal", margin: "md", contents: rowButtons });
  }
  return { type: "flex", altText: city + "行政區", contents: { type: "bubble", header: { type: "box", layout: "vertical", backgroundColor: "#4CAF50", contents: [{ type: "text", text: `是 ${city} 的哪裡呢？`, weight: "bold", size: "lg", color: "#FFFFFF" }] }, body: { type: "box", layout: "vertical", contents: contents } } };
}

module.exports = { 
  generateShopFlex, 
  generatePrettyListFlex, 
  renderOldMenuList, 
  generateCitySelectionFlex, 
  generateDistrictSelectionFlex 
};
