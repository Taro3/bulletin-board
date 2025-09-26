#!/bin/bash

# 掲示板アプリ セットアップスクリプト
# WSL2 Ubuntu環境での実行を想定

set -e

echo "🚀 掲示板ウェブアプリケーションのセットアップを開始します..."

# Dockerのインストール確認
if ! command -v docker &> /dev/null; then
    echo "❌ Dockerがインストールされていません"
    echo "📦 Dockerをインストールしてください: https://docs.docker.com/engine/install/ubuntu/"
    exit 1
fi

if ! docker compose version &> /dev/null; then
    echo "❌ Docker Composeがインストールされていません"
    echo "📦 Docker Composeをインストールしてください"
    exit 1
fi

echo "✅ Docker環境を確認しました"

# Dockerサービスの起動確認
if ! docker info > /dev/null 2>&1; then
    echo "🔄 Dockerサービスを起動しています..."
    sudo systemctl start docker
    sudo systemctl enable docker
fi

echo "✅ Dockerサービスが起動しています"

# プロジェクトのビルドと起動
echo "🏗️ アプリケーションをビルドして起動しています..."
docker compose up --build -d

echo "⏳ サービスの起動を待機しています..."
sleep 30

# ヘルスチェック
echo "🔍 サービスの状態を確認しています..."

# バックエンドのヘルスチェック
if curl -f http://localhost:8000/health > /dev/null 2>&1; then
    echo "✅ バックエンド API が正常に起動しています"
else
    echo "❌ バックエンド API の起動に失敗しました"
    docker compose logs api
fi

# フロントエンドのチェック
if curl -f http://localhost:3000 > /dev/null 2>&1; then
    echo "✅ フロントエンドが正常に起動しています"
else
    echo "⚠️ フロントエンドの起動を確認できませんでした（起動中の可能性があります）"
fi

echo ""
echo "🎉 セットアップが完了しました！"
echo ""
echo "📱 アプリケーションへのアクセス："
echo "   フロントエンド: http://localhost:3000"
echo "   バックエンド API: http://localhost:8000"
echo "   API ドキュメント: http://localhost:8000/docs"
echo ""
echo "🛠️ 開発用コマンド："
echo "   ログ確認: docker compose logs"
echo "   サービス停止: docker compose down"
echo "   サービス再起動: docker compose restart"
echo ""
echo "📚 詳細は README.md をご確認ください"