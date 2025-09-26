"""
掲示板アプリケーション - FastAPI バックエンド

このファイルは、Next.js フロントエンドと連携する掲示板アプリケーションの
バックエンドAPIサーバーを実装しています。

主な機能:
- 投稿の作成、読み取り、更新、削除（CRUD操作）
- PostgreSQL データベースとの連携
- CORS対応（フロントエンドからのアクセス許可）
- RESTful API の提供

技術スタック:
- FastAPI: 高性能なPython Webフレームワーク
- SQLAlchemy: ORM（オブジェクト関係マッピング）
- PostgreSQL: リレーショナルデータベース
- Pydantic: データバリデーション
"""

# === インポート部分 ===
# FastAPI関連
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware

# データバリデーション用
from pydantic import BaseModel
from typing import List, Optional

# 日時処理用
import datetime

# データベース関連（SQLAlchemy）
from sqlalchemy import create_engine, Column, Integer, String, DateTime, Text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session

# 環境変数とOS機能
import os
from dotenv import load_dotenv

# === 環境変数の読み込み ===
# .envファイルから環境変数を読み込む
load_dotenv()

# === データベース設定 ===
# データベース接続URL（環境変数から取得、デフォルト値も設定）
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:password@localhost/bulletin_board")

# データベースエンジンの作成（接続プールも自動管理）
engine = create_engine(DATABASE_URL)

# データベースセッションファクトリーの作成
# autocommit=False: トランザクション制御を手動で行う
# autoflush=False: セッションの自動フラッシュを無効化
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# SQLAlchemyのベースクラス（全てのモデルクラスの継承元）
Base = declarative_base()

# === データベースモデル定義 ===
class Post(Base):
    """
    投稿データを表すSQLAlchemyモデルクラス
    
    このクラスは、データベースの'posts'テーブルの構造を定義します。
    SQLAlchemyのORMを使用して、Pythonオブジェクトとデータベースレコードを
    自動的にマッピングします。
    """
    __tablename__ = "posts"  # データベースのテーブル名を指定
    
    # 各カラムの定義
    id = Column(Integer, primary_key=True, index=True)  # 主キー、自動採番
    content = Column(Text)                               # 投稿内容（長文対応）
    author = Column(String)                              # 投稿者名
    email = Column(String, nullable=True)                # 投稿者のメールアドレス（NULL許可）
    created_at = Column(DateTime, default=datetime.datetime.utcnow)  # 作成日時
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)  # 更新日時

# === テーブル作成 ===
# アプリケーション起動時に、定義されたモデルに基づいてテーブルを作成
# 既存のテーブルは変更されない（CREATE TABLE IF NOT EXISTSと同様の動作）
Base.metadata.create_all(bind=engine)

# === Pydantic モデル定義 ===
# APIのリクエスト・レスポンスデータの形式を定義
# Pydanticは自動的にデータバリデーションと型変換を行う

class PostBase(BaseModel):
    """
    投稿データの基本構造を定義するベースクラス
    
    リクエストとレスポンスで共通する項目を定義します。
    """
    content: str  # 投稿内容（必須）
    author: Optional[str] = None   # 投稿者名（オプション、空の場合は「名無しさん」）
    email: Optional[str] = None    # 投稿者のメールアドレス（オプション）

class PostCreate(PostBase):
    """
    新規投稿作成時のリクエストデータ形式
    
    PostBaseを継承し、投稿作成に必要な項目のみを含みます。
    idや作成日時は自動生成されるため、含まれません。
    """
    pass  # PostBaseの項目をそのまま使用

class PostResponse(PostBase):
    """
    API レスポンスでの投稿データ形式
    
    PostBaseの項目に加えて、データベースで自動生成される
    id と タイムスタンプ情報を含みます。
    """
    id: int                        # 投稿ID（データベースで自動採番）
    created_at: datetime.datetime  # 作成日時
    updated_at: datetime.datetime  # 更新日時
    
    class Config:
        """
        PydanticモデルのORM統合設定
        
        from_attributes = True により、SQLAlchemyオブジェクトから
        Pydanticモデルへの自動変換が可能になります。
        """
        from_attributes = True

# === FastAPI アプリケーション設定 ===
# FastAPIアプリケーションインスタンスの作成
app = FastAPI(
    title="Bulletin Board API",     # API のタイトル
    version="1.0.0",                # APIのバージョン
    description="掲示板アプリケーション用のREST API"  # API の説明
)

# === CORS ミドルウェアの設定 ===
# Cross-Origin Resource Sharing（CORS）を有効にして、
# 異なるドメイン（フロントエンド）からのAPIアクセスを許可
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Next.js開発サーバーのURL
    allow_credentials=True,                    # 認証情報（Cookie等）の送信を許可
    allow_methods=["*"],                       # 全てのHTTPメソッドを許可
    allow_headers=["*"],                       # 全てのヘッダーを許可
)

# === データベース依存性注入関数 ===
def get_db():
    """
    データベースセッションを提供する依存性注入関数
    
    FastAPIのDependsシステムで使用され、各APIエンドポイントに
    データベースセッションを自動的に注入します。
    with文と同様に、処理完了後は自動的にセッションを閉じます。
    
    Yields:
        Session: データベースセッション
    """
    db = SessionLocal()  # 新しいデータベースセッションを作成
    try:
        yield db         # セッションを呼び出し元に提供
    finally:
        db.close()       # 処理完了後、確実にセッションを閉じる

# === API エンドポイント定義 ===

@app.get("/")
def read_root():
    """
    ルートエンドポイント
    
    APIが正常に動作していることを確認するための基本エンドポイントです。
    
    Returns:
        dict: API名を含むメッセージ
    """
    return {"message": "Bulletin Board API"}

@app.get("/health")
def health_check():
    """
    ヘルスチェックエンドポイント
    
    アプリケーションの稼働状況を確認するためのエンドポイントです。
    ロードバランサーや監視システムから定期的に呼び出されることを想定しています。
    
    Returns:
        dict: アプリケーションの状態
    """
    return {"status": "healthy"}

@app.post("/posts", response_model=PostResponse)
def create_post(post: PostCreate, db: Session = Depends(get_db)):
    """
    新規投稿作成エンドポイント
    
    新しい投稿をデータベースに作成します。
    投稿データはリクエストボディで受け取り、作成された投稿情報を返します。
    投稿者名が空の場合は「名無しさん」を自動設定します。
    
    Args:
        post (PostCreate): 投稿作成用データ（内容、投稿者、メールアドレス）
        db (Session): データベースセッション（自動注入）
    
    Returns:
        PostResponse: 作成された投稿の詳細情報（IDと日時を含む）
    """
    # 投稿データを辞書に変換
    post_data = post.dict()
    
    # 投稿者名が空またはNoneの場合は「名無しさん」を設定
    if not post_data.get('author') or post_data['author'].strip() == '':
        post_data['author'] = '名無しさん'
    
    # SQLAlchemyモデルインスタンスを作成
    db_post = Post(**post_data)
    
    # データベースセッションに追加（まだコミットはされない）
    db.add(db_post)
    
    # データベースに変更をコミット（実際に保存）
    db.commit()
    
    # 作成されたレコードの最新情報を取得（自動採番されたIDなど）
    db.refresh(db_post)
    
    return db_post

@app.get("/posts", response_model=List[PostResponse])
def get_posts(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    """
    投稿一覧取得エンドポイント
    
    データベースから投稿の一覧を取得します。
    ページネーション機能により、大量のデータでも効率的に取得できます。
    
    Args:
        skip (int, optional): スキップする件数（ページネーション用）. デフォルトは0
        limit (int, optional): 取得する最大件数. デフォルトは100
        db (Session): データベースセッション（自動注入）
    
    Returns:
        List[PostResponse]: 投稿のリスト
    """
    # データベースクエリを実行：指定された件数をスキップし、制限数まで取得
    posts = db.query(Post).offset(skip).limit(limit).all()
    return posts

@app.get("/posts/{post_id}", response_model=PostResponse)
def get_post(post_id: int, db: Session = Depends(get_db)):
    """
    特定投稿取得エンドポイント
    
    指定されたIDの投稿を取得します。
    該当する投稿が存在しない場合は404エラーを返します。
    
    Args:
        post_id (int): 取得したい投稿のID
        db (Session): データベースセッション（自動注入）
    
    Returns:
        PostResponse: 指定された投稿の詳細情報
    
    Raises:
        HTTPException: 投稿が見つからない場合（404）
    """
    # 指定されたIDの投稿をデータベースから検索
    post = db.query(Post).filter(Post.id == post_id).first()
    
    # 投稿が見つからない場合は404エラーを発生
    if post is None:
        raise HTTPException(status_code=404, detail="Post not found")
    
    return post

@app.put("/posts/{post_id}", response_model=PostResponse)
def update_post(post_id: int, post: PostCreate, db: Session = Depends(get_db)):
    """
    投稿更新エンドポイント
    
    指定されたIDの投稿を更新します。
    投稿が存在しない場合は404エラーを返します。
    
    Args:
        post_id (int): 更新したい投稿のID
        post (PostCreate): 更新するデータ（タイトル、内容、投稿者）
        db (Session): データベースセッション（自動注入）
    
    Returns:
        PostResponse: 更新された投稿の詳細情報
    
    Raises:
        HTTPException: 投稿が見つからない場合（404）
    """
    # 指定されたIDの投稿をデータベースから検索
    db_post = db.query(Post).filter(Post.id == post_id).first()
    
    # 投稿が見つからない場合は404エラーを発生
    if db_post is None:
        raise HTTPException(status_code=404, detail="Post not found")
    
    # リクエストデータの各項目で既存の投稿を更新
    for key, value in post.dict().items():
        setattr(db_post, key, value)  # 動的にオブジェクトの属性を更新
    
    # 更新日時を現在時刻に設定
    db_post.updated_at = datetime.datetime.utcnow()
    
    # データベースに変更をコミット
    db.commit()
    
    # 更新されたレコードの最新情報を取得
    db.refresh(db_post)
    
    return db_post

@app.delete("/posts/{post_id}")
def delete_post(post_id: int, db: Session = Depends(get_db)):
    """
    投稿削除エンドポイント
    
    指定されたIDの投稿を削除します。
    投稿が存在しない場合は404エラーを返します。
    
    Args:
        post_id (int): 削除したい投稿のID
        db (Session): データベースセッション（自動注入）
    
    Returns:
        dict: 削除完了メッセージ
    
    Raises:
        HTTPException: 投稿が見つからない場合（404）
    """
    # 指定されたIDの投稿をデータベースから検索
    db_post = db.query(Post).filter(Post.id == post_id).first()
    
    # 投稿が見つからない場合は404エラーを発生
    if db_post is None:
        raise HTTPException(status_code=404, detail="Post not found")
    
    # データベースから投稿を削除
    db.delete(db_post)
    
    # データベースに変更をコミット
    db.commit()
    
    return {"message": "Post deleted successfully"}

# === アプリケーション起動設定 ===
if __name__ == "__main__":
    """
    スクリプトが直接実行された場合のアプリケーション起動処理
    
    通常はDockerコンテナやuvicornコマンドから起動されるため、
    この部分は開発・テスト用途で使用されます。
    """
    import uvicorn
    
    # Uvicornサーバーでアプリケーションを起動
    # host="0.0.0.0": 全てのネットワークインターフェースでリッスン
    # port=8000: ポート番号8000で起動
    uvicorn.run(app, host="0.0.0.0", port=8000)