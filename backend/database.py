"""
データベース接続とセッション管理用モジュール

このモジュールは掲示板アプリケーションのデータベース接続を管理し、
SQLAlchemyを使用したデータベースセッションの作成・管理を行います。
"""

# SQLAlchemy関連のインポート
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
# 環境変数とOS機能用のインポート
import os
from dotenv import load_dotenv

# .envファイルから環境変数を読み込み
load_dotenv()

# データベース接続URL（環境変数から取得、デフォルト値も設定）
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:password@localhost:5432/bulletin_board")

# データベースエンジンの作成（PostgreSQLへの接続）
engine = create_engine(DATABASE_URL)

# データベースセッションファクトリーの作成
# autocommit=False: 手動でコミットが必要
# autoflush=False: 手動でflushが必要
# bind=engine: 作成したエンジンにバインド
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# SQLAlchemyのベースクラス（全てのモデルクラスの親クラス）
Base = declarative_base()

def get_database():
    """
    データベースセッションを取得するジェネレータ関数
    
    FastAPIの依存性注入で使用されます。
    with文やFastAPIのDependsで安全にデータベースセッションを管理できます。
    
    Yields:
        Session: データベースセッション
    """
    # 新しいデータベースセッションを作成
    db = SessionLocal()
    try:
        # セッションを呼び出し元に提供
        yield db
    finally:
        # 処理完了後、確実にセッションを閉じる
        db.close()

def create_tables():
    """
    データベーステーブルを作成する関数
    
    Base.metadataに登録されたすべてのテーブル定義を基に
    実際のデータベースにテーブルを作成します。
    既存のテーブルは変更されません（CREATE TABLE IF NOT EXISTSと同様）。
    """
    # Baseクラスを継承した全モデルのテーブルを作成
    Base.metadata.create_all(bind=engine)