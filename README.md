# 掲示板ウェブアプリケーション

Next.js（TypeScript）+ FastAPI（Python）+ PostgreSQL で構築された掲示板アプリケーションです。

## 技術スタック

- **フロントエンド**: Next.js 14 + TypeScript + Tailwind CSS
- **バックエンド**: FastAPI + Python 3.11 + SQLAlchemy
- **データベース**: PostgreSQL 15
- **コンテナ化**: Docker + Docker Compose

## プロジェクト構造

```
bulletin-board/
├── frontend/                # Next.js フロントエンド
│   ├── src/
│   │   └── app/
│   │       ├── layout.tsx
│   │       ├── page.tsx
│   │       └── globals.css
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.js
│   └── Dockerfile
├── backend/                 # FastAPI バックエンド
│   ├── main.py             # メイン API ファイル
│   ├── database.py         # データベース設定
│   ├── requirements.txt    # Python依存関係
│   ├── .env               # 環境変数
│   └── Dockerfile
├── database/               # データベース設定
│   └── init.sql           # 初期化スクリプト
└── docker-compose.yml     # Docker Compose設定
```

## 機能

- 📝 投稿の作成・表示・削除
- 👤 投稿者名の記録
- 📅 投稿日時の表示
- 🎨 レスポンシブデザイン
- 🚀 REST API による通信

## 環境構築

### 前提条件

- Docker Desktop または Docker Engine + Docker Compose
- WSL2 (Windowsの場合)

### セットアップ手順

1. **リポジトリのクローン**
   ```bash
   git clone <repository-url>
   cd bulletin-board
   ```

2. **Docker Composeでのアプリ起動**
   ```bash
   docker-compose up --build
   ```

3. **アプリケーションへのアクセス**
   - フロントエンド: http://localhost:3000
   - バックエンドAPI: http://localhost:8000
   - API ドキュメント: http://localhost:8000/docs

### 開発環境での実行

#### バックエンド（FastAPI）

```bash
cd backend

# 仮想環境の作成と有効化
python -m venv venv
source venv/bin/activate  # Windowsの場合: venv\Scripts\activate

# 依存関係のインストール
pip install -r requirements.txt

# PostgreSQLが起動している状態で実行
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

#### フロントエンド（Next.js）

```bash
cd frontend

# 依存関係のインストール
npm install

# 開発サーバーの起動
npm run dev
```

#### データベース（PostgreSQL）

```bash
# Docker でのPostgreSQL起動
docker run --name bulletin_board_db \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=bulletin_board \
  -p 5432:5432 \
  -d postgres:15
```

## API エンドポイント

| メソッド | エンドポイント | 説明 |
|---------|-------------|------|
| GET | `/` | ルートエンドポイント |
| GET | `/health` | ヘルスチェック |
| POST | `/posts` | 新しい投稿を作成 |
| GET | `/posts` | すべての投稿を取得 |
| GET | `/posts/{post_id}` | 特定の投稿を取得 |
| PUT | `/posts/{post_id}` | 投稿を更新 |
| DELETE | `/posts/{post_id}` | 投稿を削除 |

## 環境変数

### バックエンド (.env)

```env
DATABASE_URL=postgresql://postgres:password@db:5432/bulletin_board
POSTGRES_USER=postgres
POSTGRES_PASSWORD=password
POSTGRES_DB=bulletin_board
```

### フロントエンド

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## データベーススキーマ

### posts テーブル

| カラム名 | 型 | 説明 |
|----------|-----|-----|
| id | INTEGER | 主キー（自動採番） |
| title | VARCHAR | 投稿タイトル |
| content | TEXT | 投稿内容 |
| author | VARCHAR | 投稿者名 |
| created_at | DATETIME | 作成日時 |
| updated_at | DATETIME | 更新日時 |

## 開発時の注意点

1. **CORS設定**: バックエンドでフロントエンドのURLを許可済み
2. **ポート設定**: フロントエンド(3000), バックエンド(8000), DB(5432)
3. **データベース接続**: Docker Composeではサービス名でアクセス
4. **ホットリロード**: 開発時は両方のサービスでファイル変更を監視

## トラブルシューティング

### よくある問題

1. **データベース接続エラー**
   - PostgreSQLコンテナが起動しているか確認
   - DATABASE_URLが正しいか確認

2. **CORS エラー**
   - バックエンドのCORS設定を確認
   - フロントエンドのAPI URLが正しいか確認

3. **ポート競合**
   - 使用ポート（3000, 8000, 5432）が空いているか確認

### ログの確認

```bash
# すべてのサービスのログ
docker-compose logs

# 特定のサービスのログ
docker-compose logs api
docker-compose logs frontend
docker-compose logs db
```

## ライセンス

このプロジェクトはMITライセンスの下で公開されています。# SSH Test
