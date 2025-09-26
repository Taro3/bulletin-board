"use client";
import React, { useState, useEffect } from "react";
import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

interface Post {
  id: number;
  content: string;
  author?: string;
  email?: string;
  created_at: string;
}

export default function Home() {
  // ...useState群...
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPost, setNewPost] = useState<{ content: string; author?: string; email?: string }>({ content: "", author: "", email: "" });
  const [loading, setLoading] = useState(true);
  const [replyModalOpen, setReplyModalOpen] = useState(false);
  const [replyContent, setReplyContent] = useState("");
  const [replyAuthor, setReplyAuthor] = useState("");
  const [replyEmail, setReplyEmail] = useState("");
  const [popupMessages, setPopupMessages] = useState<Array<{ post: Post; number: string; position: { x: number; y: number } }>>([]);
  const [popupPosition, setPopupPosition] = useState<{ x: number; y: number } | null>(null);
  const [popupImage, setPopupImage] = useState<string | null>(null);
  const [popupHovered, setPopupHovered] = useState(false);

  // replyModalOpen宣言後にuseEffectを移動
  const replyContentRef = React.useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (replyModalOpen && replyContentRef.current) {
      const el = replyContentRef.current;
      el.focus();
      el.selectionStart = el.selectionEnd = el.value.length;
    }
  }, [replyModalOpen]);

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const response = await axios.get(`${API_URL}/posts`);
      setPosts(response.data);
    } catch (error) {
      console.error("Error fetching posts:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/posts`, newPost);
      setNewPost({ content: "", author: "", email: "" });
      fetchPosts();
    } catch (error) {
      alert("投稿に失敗しました");
    }
  };

  // メッセージ本文のレンダリング（>>参照、URL、画像、改行対応、hoverポップアップ、画像クリック）
  const renderMessageContent = (
    content: string,
    posts: Post[],
    setPopupMessage: any,
    setPopupPosition: any,
    appendPopup: boolean = false
  ) => {
    const regex = /(>>\s*\d{4}|https?:\/\/\S+|\S+\.(?:png|jpg|jpeg|gif))/g;
    const matches = Array.from(content.matchAll(regex));
    let lastIndex = 0;
  const result: React.ReactNode[] = [];
  const imageThumbs: React.ReactNode[] = [];
  const imageUrls: string[] = [];
    matches.forEach((match, i) => {
      // 前のテキスト部分
      if (match.index! > lastIndex) {
        const text = content.slice(lastIndex, match.index);
        text.split(/\r?\n/).forEach((line, idx, arr) => {
          result.push(<React.Fragment key={i+"line"+idx}>{line}{idx < arr.length-1 ? <br /> : null}</React.Fragment>);
        });
      }
      const value = match[0];
      if (/^https?:\/+/.test(value) && /\.(png|jpg|jpeg|gif)$/.test(value)) {
        // 画像URLは本文内にaタグで表示し、サムネイルは下部に格納
        result.push(
          <a key={i+"imgurl"} href={value} target="_blank" rel="noopener noreferrer" style={{ color: "#2563eb", textDecoration: "underline", wordBreak: "break-all", marginRight: "8px" }}>{value}</a>
        );
        imageThumbs.push(
          <span key={i+"img"} style={{ display: "inline-block", margin: "4px 0" }}>
            <img
              src={value}
              alt="画像"
              style={{
                maxWidth: "96px",
                maxHeight: "96px",
                objectFit: "contain",
                borderRadius: "6px",
                cursor: "pointer",
                boxShadow: "0 1px 6px rgba(0,0,0,0.12)",
                border: "2px solid #2563eb"
              }}
              onClick={() => setPopupImage(value)}
            />
          </span>
        );
      } else if (/^https?:\/+/.test(value)) {
        // 通常URLはリンクのみ
        result.push(
          <a key={i+"url"} href={value} target="_blank" rel="noopener noreferrer" style={{ color: "#2563eb", textDecoration: "underline" }}>{value}</a>
        );
      } else if (/^>>\s*\d{4}$/.test(value)) {
        const refNum = value.replace(/>>\s*/, "");
        const refIdx = posts.findIndex((p, idx) => String(idx+1).padStart(4, "0") === refNum);
        result.push(
          <span
            key={i+"ref"}
            style={{ color: "#e11d48", background: "#f3f4f6", borderRadius: "4px", padding: "0 4px", cursor: "pointer" }}
            onMouseEnter={e => {
              setPopupHovered(true);
              if (refIdx !== -1) {
                const rect = (e.target as HTMLElement).getBoundingClientRect();
                if (appendPopup) {
                  setPopupMessages((prev: any) => [
                    ...prev,
                    { post: posts[refIdx], number: refNum, position: { x: rect.right, y: rect.top } }
                  ]);
                } else {
                  setPopupMessages([
                    { post: posts[refIdx], number: refNum, position: { x: rect.right, y: rect.top } }
                  ]);
                }
              }
            }}
          >{`>> ${refNum}`}</span>
        );
      }
      lastIndex = match.index! + value.length;
    });
    // 最後のテキスト部分
    if (lastIndex < content.length) {
      const text = content.slice(lastIndex);
      text.split(/\r?\n/).forEach((line, idx, arr) => {
        result.push(<React.Fragment key={"endline"+idx}>{line}{idx < arr.length-1 ? <br /> : null}</React.Fragment>);
      });
    }
    // 本文（画像URL含む）→サムネイルの順で表示
    return [
      <div key="message-body">{result}</div>,
      imageThumbs.length > 0 && (
        <div key="thumbs-row" style={{ display: "flex", gap: "12px", marginTop: "8px", flexWrap: "wrap" }}>
          {imageThumbs}
        </div>
      )
    ];
    return result;
  };

  useEffect(() => {
    if (popupMessages.length > 0 && !popupHovered) {
      // どのポップアップにもマウスが乗っていない場合のみ全て閉じる
      setPopupMessages([]);
    }
  }, [popupMessages, popupHovered]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl">読み込み中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8 flex flex-col min-h-screen">
        <h1 className="text-4xl font-bold text-center mb-8 text-gray-800">掲示板アプリ</h1>
        {/* 投稿一覧 */}
        <div className="space-y-6 flex-1">
          {posts.length === 0 ? (
            <div className="text-center text-gray-500 py-8">まだ投稿がありません</div>
          ) : (
            posts.slice(-10).map((post, index) => {
              const messageNumber = posts.findIndex(p => p.id === post.id) + 1;
              const date = new Date(post.created_at);
              const dateStr = date.toLocaleDateString('ja-JP');
              const timeStr = date.toLocaleTimeString('ja-JP');
              const dayOfWeek = date.toLocaleDateString('ja-JP', { weekday: 'short' });
              return (
                <div key={post.id} className="bg-white rounded-lg shadow-md post-card p-6">
                  {/* メタ情報（メッセージ番号、投稿者、メール、日時） */}
                  <div className="flex mb-4" style={{ display: 'flex', fontSize: '11px', gap: '0.5em', color: '#1e3a8a' }}>
                    <div>{String(messageNumber).padStart(4, '0')}</div>
                    <div>{post.author || '名無しさん'}</div>
                    <div>{post.email || ''}</div>
                    <div>{`${dateStr}(${dayOfWeek}) ${timeStr}`}</div>
                  </div>
                  {/* 本文（URL・画像・>>参照変換） */}
                  <div className="text-gray-800 leading-relaxed" style={{ fontSize: '14px', position: 'relative' }}>
                    {renderMessageContent(post.content, posts, setPopupMessages, setPopupPosition, false)}
                  </div>
                  {/* 画像ポップアップダイアログ */}
                  {popupImage && (
                    <div style={{ position: 'fixed', left: 0, top: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.35)', zIndex: 5000, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setPopupImage(null)}>
                      <div style={{ position: 'relative', background: '#fff', borderRadius: '14px', boxShadow: '0 4px 32px rgba(0,0,0,0.22)', padding: '24px', maxWidth: '90vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column', alignItems: 'center' }} onClick={e => e.stopPropagation()}>
                        <img src={popupImage} alt="画像" style={{ borderRadius: '8px', maxWidth: '80vw', maxHeight: '70vh', boxShadow: '0 2px 16px rgba(0,0,0,0.18)', background: '#fff' }} />
                      </div>
                    </div>
                  )}
                  {/* リプライアイコン */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', marginTop: '8px', minHeight: '24px' }}>
                    <button type="button" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', height: '20px', marginLeft: '0px' }} title="リプライ"
                      onClick={() => {
                        setReplyContent(`>> ${String(messageNumber).padStart(4, '0')}` + '\n');
                        setReplyAuthor('');
                        setReplyEmail('');
                        setReplyModalOpen(true);
                      }}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" style={{ display: 'block' }}>
                        <path d="M14 10H6M6 10l3-3M6 10l3 3" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
        {/* 投稿フォーム（投稿者・メールアドレス・内容） 1つだけ表示：画面の一番下 */}
        <div className="bg-white rounded-lg shadow-md p-6 mt-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <input type="text" id="author" value={newPost.author || ""} onChange={e => setNewPost({ ...newPost, author: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-md" placeholder="投稿者" />
            </div>
            <div>
              <input type="text" id="email" value={newPost.email || ""} onChange={e => setNewPost({ ...newPost, email: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-md" placeholder="メールアドレス" />
            </div>
            <div>
              <textarea id="content" rows={4} value={newPost.content || ""} onChange={e => setNewPost({ ...newPost, content: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-md" required placeholder="内容" />
            </div>
            <button type="submit" className="bg-blue-500 text-white px-6 py-2 rounded-md hover:bg-blue-600 transition duration-200">書き込む</button>
          </form>
        </div>
        {/* リプライモーダル */}
        {replyModalOpen && (
          <div style={{ position: 'fixed', left: 0, top: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.2)', zIndex: 6000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ background: '#fff', borderRadius: '10px', padding: '32px', minWidth: '320px', boxShadow: '0 2px 16px rgba(0,0,0,0.18)' }}>
              <div style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '12px', color: '#2563eb' }}>返信</div>
              <input type="text" value={replyAuthor} onChange={e => setReplyAuthor(e.target.value)} placeholder="投稿者（未入力可）" style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '14px', marginBottom: '8px' }} />
              <input type="text" value={replyEmail} onChange={e => setReplyEmail(e.target.value)} placeholder="メールアドレス（未入力可）" style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '14px', marginBottom: '16px' }} />
              <textarea
                ref={replyContentRef}
                value={replyContent}
                onChange={e => setReplyContent(e.target.value)}
                style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '14px', marginBottom: '16px' }}
                autoFocus
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" onClick={() => setReplyModalOpen(false)} style={{ padding: '6px 16px', borderRadius: '4px', border: 'none', background: '#eee', color: '#333', cursor: 'pointer' }}>キャンセル</button>
                <button type="button" onClick={async () => {
                  try {
                    await axios.post(`${API_URL}/posts`, {
                      content: replyContent,
                      author: replyAuthor,
                      email: replyEmail
                    });
                    setReplyModalOpen(false);
                    setReplyContent("");
                    setReplyAuthor("");
                    setReplyEmail("");
                    fetchPosts();
                  } catch (error) {
                    alert("投稿に失敗しました");
                  }
                }} style={{ padding: '6px 16px', borderRadius: '4px', border: 'none', background: '#2563eb', color: '#fff', cursor: 'pointer' }}>書き込む</button>
              </div>
            </div>
          </div>
        )}
        {/* >>参照ポップアップ（画面全体で一箇所だけ） */}
        {popupMessages.map((msg, idx) => (
          ((msg, idx) => {
            const popupWidth = 260;
            const popupHeight = 120;
            let left = msg.position.x + 12;
            let top = msg.position.y + 12;
            if (typeof window !== 'undefined') {
              left = Math.min(left, window.innerWidth - popupWidth - 8);
              top = Math.min(top, window.innerHeight - popupHeight - 8);
            }
            return (
              <div
                key={"popup-"+idx}
                style={{
                  position: 'fixed',
                  left,
                  top,
                  background: '#fff',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                  padding: '12px',
                  minWidth: '220px',
                  maxWidth: '90vw',
                  zIndex: 3000 + idx,
                  pointerEvents: 'auto'
                }}
                onMouseEnter={() => setPopupHovered(true)}
                onMouseLeave={() => setPopupHovered(false)}
              >
                <div style={{ fontSize: '13px', color: '#2563eb', marginBottom: '6px', display: 'flex', gap: '0.7em', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span>No.{msg.number}</span>
                  <span>{msg.post.author || '名無しさん'}</span>
                  <span>{msg.post.email || ''}</span>
                  <span>{new Date(msg.post.created_at).toLocaleString('ja-JP')}</span>
                </div>
                <div style={{ fontSize: '14px', color: '#222' }}>{renderMessageContent(msg.post.content, posts, setPopupMessages, setPopupPosition, true)}</div>
              </div>
            );
          })(msg, idx)
        ))}
      </div>
    </div>
  );
}