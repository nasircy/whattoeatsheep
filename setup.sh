#!/bin/bash

# ============================================================
# 🐑 請問小羊要吃啥？ - Linux/Mac 部署工具
# 自動檢查跟安裝依賴
# ============================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_success() {
    echo -e "${GREEN}✅${NC} $1"
}

print_error() {
    echo -e "${RED}❌ 錯誤:${NC} $1"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

# ============================================================
# 檢測操作系統
# ============================================================
detect_os() {
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        if [ -f /etc/os-release ]; then
            . /etc/os-release
            OS=$ID
        fi
    elif [[ "$OSTYPE" == "darwin"* ]]; then
        OS="macos"
    fi
    echo "$OS"
}

# ============================================================
# 自動安裝 Node.js
# ============================================================
install_nodejs() {
    local OS=$(detect_os)
    print_warning "正在安裝 Node.js..."
    
    case "$OS" in
        ubuntu|debian)
            print_info "使用 apt 安裝..."
            sudo apt-get update
            sudo apt-get install -y nodejs npm
            ;;
        centos|rhel|fedora)
            print_info "使用 yum 安裝..."
            sudo yum install -y nodejs
            ;;
        macos)
            if ! command -v brew &> /dev/null; then
                print_error "需要安裝 Homebrew"
                echo "訪問 https://brew.sh/ 安裝 Homebrew"
                return 1
            fi
            print_info "使用 Homebrew 安裝..."
            brew install node
            ;;
        *)
            print_error "無法自動為您的系統安裝 Node.js"
            echo "請訪問 https://nodejs.org/ 手動安裝"
            return 1
            ;;
    esac
    
    if [ $? -eq 0 ]; then
        print_success "Node.js 安裝完成"
        return 0
    else
        return 1
    fi
}

# ============================================================
# 自動安裝 Docker
# ============================================================
install_docker() {
    local OS=$(detect_os)
    print_warning "正在安裝 Docker..."
    
    case "$OS" in
        ubuntu|debian)
            print_info "使用 apt 安裝..."
            sudo apt-get update
            sudo apt-get install -y docker.io docker-compose
            sudo usermod -aG docker $USER
            print_warning "⚠️  您可能需要登出並重新登入才能不用 sudo 運行 Docker"
            ;;
        centos|rhel|fedora)
            print_info "使用 yum 安裝..."
            sudo yum install -y docker docker-compose
            sudo systemctl start docker
            sudo usermod -aG docker $USER
            print_warning "⚠️  您可能需要登出並重新登入才能不用 sudo 運行 Docker"
            ;;
        macos)
            if ! command -v brew &> /dev/null; then
                print_error "需要安裝 Homebrew"
                echo "訪問 https://brew.sh/ 安裝 Homebrew"
                return 1
            fi
            print_info "使用 Homebrew 安裝..."
            brew install --cask docker
            print_warning "⚠️  Docker Desktop 已安裝，請手動啟動"
            ;;
        *)
            print_error "無法自動為您的系統安裝 Docker"
            echo "請訪問 https://www.docker.com/ 手動安裝"
            return 1
            ;;
    esac
    
    if [ $? -eq 0 ]; then
        print_success "Docker 安裝完成"
        return 0
    else
        return 1
    fi
}

clear
echo "========================================================="
echo "  🐑 請問小羊要吃啥？ - Linux/Mac 部署工具"
echo "========================================================="
echo ""

echo "[步驟 1/5] 檢查開發環境..."
echo ""

# ============================================================
# 檢查和安裝 Node.js
# ============================================================
if ! command -v node &> /dev/null; then
    print_error "未找到 Node.js"
    echo ""
    read -p "是否自動安裝 Node.js? (y/n): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        if install_nodejs; then
            NODE_VERSION=$(node -v)
            print_success "已安裝: $NODE_VERSION"
        else
            print_error "自動安裝失敗"
            echo "請訪問 https://nodejs.org/ 手動安裝 Node.js >= 18.0.0"
            echo "安裝完成後，請重新運行此腳本"
            exit 1
        fi
    else
        echo "請安裝 Node.js >= 18.0.0"
        echo ""
        echo "• macOS:       brew install node"
        echo "• Ubuntu/Debian: sudo apt-get install nodejs npm"
        echo "• CentOS/RHEL:  sudo yum install nodejs"
        echo "• 其他系統:    https://nodejs.org/"
        echo ""
        exit 1
    fi
else
    NODE_VERSION=$(node -v)
    print_success "已安裝: $NODE_VERSION"
fi

# ============================================================
# 檢查 npm
# ============================================================
if ! command -v npm &> /dev/null; then
    print_error "未找到 npm"
    exit 1
fi
NPM_VERSION=$(npm -v)
print_success "已安裝: npm $NPM_VERSION"

# ============================================================
# 檢查和安裝 Docker
# ============================================================
echo ""
if ! command -v docker &> /dev/null; then
    print_warning "未找到 Docker"
    echo ""
    read -p "是否自動安裝 Docker? (y/n): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        if install_docker; then
            DOCKER_VERSION=$(docker --version)
            print_success "$DOCKER_VERSION"
        else
            print_warning "Docker 自動安裝失敗"
            echo "請訪問 https://www.docker.com/ 手動安裝"
        fi
    else
        print_info "跳過 Docker 安裝"
    fi
else
    DOCKER_VERSION=$(docker --version)
    print_success "$DOCKER_VERSION"
fi

# ============================================================
# 檢查 Docker Compose
# ============================================================
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    print_warning "未找到 Docker Compose"
fi
    *)
        print_error "無效選擇"
        exit 1
        ;;
esac

echo ""

echo "[步驟 4/6] 配置 LINE Bot 參數"
echo ""

if [ -z "$SECRET_KEY" ]; then
    SECRET_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
    print_info "已自動生成: $SECRET_KEY"
fi

read -p "$(echo -e '請輸入 LINE Channel Access Token: ')" CHANNEL_ACCESS_TOKEN
if [ -z "$CHANNEL_ACCESS_TOKEN" ]; then
    print_error "必須填寫 CHANNEL_ACCESS_TOKEN"
    echo ""
    echo "您可以從以下位置獲取:"
    echo "  1. 訪問 https://developers.line.biz/"
    echo "  2. 選擇您的 Channel"
    echo "  3. 在 Messaging API 標籤中找到 Channel Access Token"
    echo ""
    exit 1
fi
print_success "已設定 CHANNEL_ACCESS_TOKEN"

read -p "$(echo -e '請輸入 LINE Channel Secret: ')" CHANNEL_SECRET
if [ -z "$CHANNEL_SECRET" ]; then
    print_error "必須填寫 CHANNEL_SECRET"
    echo ""
    echo "您可以從以下位置獲取:"
    echo "  1. 訪問 https://developers.line.biz/"
    echo "  2. 選擇您的 Channel"
    echo "  3. 在 Basic Settings 標籤中找到 Channel Secret"
    echo ""
    exit 1
fi
print_success "已設定 CHANNEL_SECRET"

echo ""

echo "[步驟 5/6] 設置管理員"
echo ""

echo ""
if [ -z "$ADMIN_PASSWORD" ]; then
    print_error "必須設定管理密碼"
    exit 1
fi
print_success "已設定 ADMIN_PASSWORD"

read -p "$(echo -e '請輸入管理員 LINE ID（多個逗號分隔，可選，按 Enter 跳過）: ')" ADMIN_UIDS
if [ -n "$ADMIN_UIDS" ]; then
    print_success "已設定管理員清單"
else
    print_info "跳過設定管理員 ID"
fi

echo ""

echo "[步驟 6/6] 寫入配置文件..."
echo ""

cat > .env << EOF
NODE_ENV=production
SECRET_KEY=$SECRET_KEY
CHANNEL_ACCESS_TOKEN=$CHANNEL_ACCESS_TOKEN
CHANNEL_SECRET=$CHANNEL_SECRET
ADMIN_PASSWORD=$ADMIN_PASSWORD
WEBHOOK_URL=$WEBHOOK_URL
EOF

if [ -n "$ADMIN_UIDS" ]; then
    echo "ADMIN_UIDS=$ADMIN_UIDS" >> .env
fi

print_success "配置已儲存到 .env"
print_info "Webhook URL: $WEBHOOK_URL"

echo ""

echo "[步驟 7/7] 準備數據庫..."
echo ""

if [ -f "data/database/foodmap.db.zip" ]; then
        echo "正在解壓 foodmap.db.zip..."
        if command -v unzip &> /dev/null; then
            unzip -q "data/database/foodmap.db.zip" -d "data/database/" && print_success "foodmap.db 已解壓" || {
                print_error "unzip 解壓失敗"
                exit 1
            }
        elif command -v jar &> /dev/null; then
            cd data/database && jar -xf foodmap.db.zip && cd ../.. && print_success "foodmap.db 已解壓" || {
                print_error "jar 解壓失敗"
                exit 1
            }
        else
            print_error "未找到解壓工具 (unzip 或 jar)"
            exit 1
        fi
    else
        print_info "foodmap.db 已存在"
    fi
else
    print_error "找不到 data/database/foodmap.db.zip"
    exit 1
fi

echo ""
echo "[最後步驟] 安裝依賴套件..."
echo ""

npm install
if [ $? -ne 0 ]; then
    print_error "npm 安裝失敗"
    exit 1
fi
print_success "依賴套件安裝完成"

echo ""
echo "========================================================="
echo "  ✅ 配置完成！應用程序即將啟動..."
echo "========================================================="
echo ""
echo "📍 應用地址: http://localhost:3000"
echo "🔗 Webhook URL: $WEBHOOK_URL"
echo "🔐 使用管理密碼: $ADMIN_PASSWORD"
echo ""
echo "📌 設置 LINE Bot:"
echo "  1. 進入 LINE Developers Console"
echo "  2. 找到您的 Channel"
echo "  3. 進入 Messaging API 設定"
echo "  4. 將以下 URL 設置為 Webhook URL:"
echo "     $WEBHOOK_URL"
echo "  5. 啟用 Webhook"
echo ""
echo "提示: 按 Ctrl+C 可停止應用"
echo "應用會自動在:"
echo "  • 您的瀏覽器中開啟"
echo "  • LINE Bot 將準備好接收訊息"
echo ""

sleep 3

if [ "$1" == "--dev" ]; then
    npm run dev
else
    npm start
fi
