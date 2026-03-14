require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const session = require('express-session');
const rateLimit = require('express-rate-limit');
const path = require('path');

const app = express();
app.set('trust proxy', 1);

app.use('/image', express.static(path.join(__dirname, 'data/images')));
app.use(express.static(path.join(__dirname, 'public')));

const defaultOrigins = ['http://127.0.0.1:3000', 'http://localhost:3000'];
const customOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').filter(o => o.trim());
const allowedOrigins = [...defaultOrigins, ...customOrigins];

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, true);
    }
  },
  credentials: true
};

app.use(cors(corsOptions));

app.use((req, res, next) => {
  if (req.path === '/callback' || req.path === '/webhook') {
    next();
  } else {
    express.json({ limit: '50mb' })(req, res, (err) => {
      if (err) return next(err);
      express.urlencoded({ extended: true, limit: '50mb' })(req, res, next);
    });
  }
});

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: "請求過於頻繁，請稍後再試" },
  skip: (req) => process.env.NODE_ENV !== 'production'
});
app.use('/api/', limiter);
app.use((req, res, next) => {
  if (req.path === '/callback' || req.path === '/webhook') {
    next();
  } else {
    express.json({ limit: '50mb' })(req, res, (err) => {
      if (err) return next(err);
      express.urlencoded({ extended: true, limit: '50mb' })(req, res, next);
    });
  }
});

app.use(session({
  secret: process.env.SECRET_KEY || 'development-secret-key-change-me',
  resave: true,
  saveUninitialized: true,
  cookie: { secure: false, sameSite: 'lax', maxAge: 24 * 60 * 60 * 1000 }
}));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/whattoeatadmin.html', (req, res) => {
  res.redirect(301, '/admin.html');
});

const server = http.createServer(app);

let botModule;
try {
  botModule = require('./whattoeat/index')(app);
  console.log("✅ LINE Bot 模組已加載");
} catch (error) {
  console.error("❌ 模組載入失敗:", error.message);
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 伺服器運行中... http://0.0.0.0:${PORT}`);
  console.log(`📝 環境: ${process.env.NODE_ENV || 'development'}`);
  
  if (process.env.CF_TUNNEL_TOKEN) {
    console.log(`✅ Cloudflare Tunnel Token 已設定`);
    console.log(`📌 Webhook URL: 配置您的 LINE Bot Webhook 為:`);
    console.log(`   https://yourproject.your.workers.dev/webhook`);
  } else if (process.env.WEBHOOK_URL) {
    console.log(`✅ Webhook URL: ${process.env.WEBHOOK_URL}`);
  }

  setTimeout(() => {
    if (botModule && botModule.sendWelcomeMessageToAllUsers) {
      console.log('📢 正在向所有使用者發送歡迎訊息...');
      botModule.sendWelcomeMessageToAllUsers();
    }
  }, 2000);
});