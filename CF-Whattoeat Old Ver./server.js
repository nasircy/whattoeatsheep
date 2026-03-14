require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const session = require('express-session');
const rateLimit = require('express-rate-limit');
const path = require('path');

const app = express();
app.set('trust proxy', 1);

app.use('/image', express.static(path.join(__dirname, 'apps/whattoeat/data/image')));

const whitelist = [
  'http://127.0.0.1:5500',
  'http://localhost:5500',
  'https://nasirlin.net'
];

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: "Too many requests, please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || whitelist.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('CORS blocked'));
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

app.use(session({
  secret: process.env.SECRET_KEY || 'ny-unsafe-secret',
  resave: true,
  saveUninitialized: true,
  cookie: { secure: true, sameSite: 'none', maxAge: 24 * 60 * 60 * 1000 }
}));

const server = http.createServer(app);

try {
  require('./apps/whattoeat/index')(app);
} catch (error) {
  console.error("Module Error:", error.message);
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => { console.log(`🚀 Server running on ${PORT}`); });
