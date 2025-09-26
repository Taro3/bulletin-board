// 掲示板アプリケーションのルートレイアウトコンポーネント
// Next.js 13+ のApp Routerで使用されるレイアウトファイル

// グローバルスタイルの読み込み（Tailwind CSS、カスタムCSSを含む）
import './globals.css'
// Next.jsのメタデータAPI用の型定義
import type { Metadata } from 'next'
// Google Fontsから Inter フォントをインポート
import { Inter } from 'next/font/google'

// Interフォントの設定
// subsets: ['latin'] - ラテン文字セットのみを読み込みパフォーマンスを向上
const inter = Inter({ subsets: ['latin'] })

// アプリケーション全体のメタデータ設定
// SEOとブラウザタブでの表示内容を定義
export const metadata: Metadata = {
  title: '掲示板アプリ',
  description: 'Next.js + FastAPI で作った掲示板アプリ',
}

/**
 * ルートレイアウトコンポーネント
 * 
 * 役割:
 * - アプリケーション全体の基本的なHTML構造を定義
 * - 全ページで共有されるスタイルやフォントを適用
 * - 子コンポーネント（各ページ）をレンダリング
 * 
 * @param children - 各ページのコンポーネントが渡される
 */
export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ja">
      <head>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      </head>
      <body className={inter.className}>{children}</body>
    </html>
  )
}