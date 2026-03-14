const fs = require('fs');
const path = require('path');
const oldmenu = require('./oldmenu');

async function handleUpload(req, res) {
    try {
        const { shops, images } = req.body;

        if (!shops || !Array.isArray(shops) || shops.length === 0) {
            return res.status(400).json({ status: 'error', message: '無店家資料' });
        }

        console.log(`[New Upload] 收到 ${shops.length} 筆資料 (直接上架/待閱)...`);

        let finalImageUrls = [];
        const imageDir = path.join(process.cwd(), 'apps', 'whattoeat', 'data', 'image');
        if (!fs.existsSync(imageDir)) {
            fs.mkdirSync(imageDir, { recursive: true });
        }

        if (images && Array.isArray(images) && images.length > 0) {
            const uploadPromises = images.map(async (base64Str) => {
                try {
                    let cleanBase64 = base64Str.includes('base64,') ? base64Str.split('base64,')[1] : base64Str;
                    const buffer = Buffer.from(cleanBase64, 'base64');
                    const filename = `menu_${Date.now()}_${Math.floor(Math.random() * 10000)}.jpg`;
                    const filepath = path.join(imageDir, filename);

                    fs.writeFileSync(filepath, buffer);

                    return `https://nytools.nasirlin.net/image/${filename}`;
                } catch (err) {
                    console.error('圖片儲存失敗:', err.message);
                    return null;
                }
            });
            const results = await Promise.all(uploadPromises);
            finalImageUrls = results.filter(url => url !== null);
        }

        const insertStmt = oldmenu.db.prepare(`
            INSERT INTO shops (id, city, district, name, json_data)
            VALUES (?, ?, ?, ?, ?)
        `);

        const transaction = oldmenu.db.transaction((shopList) => {
            for (const shop of shopList) {
                const uniqueId = Date.now().toString() + Math.floor(Math.random() * 1000);

                const fullShopData = {
                    name: shop.name,
                    images: finalImageUrls,
                    createdAt: new Date().toISOString(),
                    source: 'public_upload',
                    status: 'approved',
                    reviewed: false
                };

                insertStmt.run(
                    uniqueId,
                    shop.city,
                    shop.district,
                    shop.name,
                    JSON.stringify(fullShopData)
                );
            }
        });

        transaction(shops);
        return res.json({ status: 'success', message: '已成功上架！' });

    } catch (error) {
        console.error('Upload Error:', error);
        return res.status(500).json({ status: 'error', message: error.toString() });
    }
}

function getAllShops(req, res) {
    try {
        const rows = oldmenu.db.prepare('SELECT * FROM shops').all();
        const tree = {};
        const pendingList = [];

        rows.forEach(row => {
            try {
                const data = JSON.parse(row.json_data);
                data.id = row.id;
                data.city = row.city;
                data.district = row.district;

                if (!tree[row.city]) tree[row.city] = {};
                if (!tree[row.city][row.district]) tree[row.city][row.district] = {};
                tree[row.city][row.district][row.id] = data;

                if (data.status === 'pending' || data.reviewed === false) {
                    pendingList.push(data);
                }

            } catch (e) { }
        });

        res.json({ tree, pending: pendingList });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.toString() });
    }
}

async function updateShop(req, res) {
    try {
        const { id, city, district, name, images, status } = req.body;

        const oldRow = oldmenu.db.prepare('SELECT json_data FROM shops WHERE id = ?').get(id);
        let oldJson = {};
        if (oldRow) oldJson = JSON.parse(oldRow.json_data);

        const newJson = {
            ...oldJson,
            name: name || oldJson.name,
            images: images || oldJson.images,
            status: status || oldJson.status || 'approved',
            updatedAt: new Date().toISOString()
        };

        const stmt = oldmenu.db.prepare(`
            UPDATE shops 
            SET city = ?, district = ?, name = ?, json_data = ?
            WHERE id = ?
        `);

        stmt.run(city, district, name, JSON.stringify(newJson), id);
        res.json({ status: 'success' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.toString() });
    }
}

function approveShop(req, res) {
    try {
        const { id } = req.body;
        const row = oldmenu.db.prepare('SELECT * FROM shops WHERE id = ?').get(id);
        if (!row) return res.status(404).json({ status: 'error', message: '找不到店家' });

        const data = JSON.parse(row.json_data);
        data.status = 'approved';
        data.reviewed = true;

        oldmenu.db.prepare('UPDATE shops SET json_data = ? WHERE id = ?')
            .run(JSON.stringify(data), id);

        res.json({ status: 'success', message: '已標記為已審閱' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.toString() });
    }
}

function deleteShop(req, res) {
    try {
        const { id } = req.body;
        oldmenu.db.prepare('DELETE FROM shops WHERE id = ?').run(id);
        res.json({ status: 'success' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.toString() });
    }
}

module.exports = {
    handleUpload,
    getAllShops,
    updateShop,
    approveShop,
    deleteShop
};
