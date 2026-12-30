'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import ReactMarkdown from 'react-markdown'

type Status = {
  id: string
  type: string
  name: string
  icon: string | null
  sort_order: number
}

type Item = {
  id: string
  type: string
  title: string
  cover_url: string | null
  rating: number | null
  status_id: string | null
  note: string | null
  genre: string | null
  icon: string | null
  custom_date: string | null
  created_at: string
  director: string | null
  actors: string | null
}

function StarRating({
  value,
  onChange,
}: {
  value: number | null
  onChange: (v: number | null) => void
}) {
  const [hover, setHover] = useState<number | null>(null)
  const current = hover ?? value ?? 0
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(null)}
          onClick={() => onChange(value === n ? null : n)}
          className={`text-xl leading-none ${n <= current ? 'text-yellow-400' : 'text-gray-300'}`}
        >
          ★
        </button>
      ))}
    </div>
  )
}

export default function Home() {
  const [items, setItems] = useState<Item[]>([])
  const [statuses, setStatuses] = useState<Status[]>([])
  const [currentType, setCurrentType] = useState<'movie' | 'book' | 'game'>('movie')
  const [layout, setLayout] = useState<'horizontal' | 'vertical'>('horizontal')
  const [showStatusManager, setShowStatusManager] = useState(false)
  const [showAddForm, setShowAddForm] = useState(false)

  const [title, setTitle] = useState('')
  const [statusId, setStatusId] = useState('')
  const [rating, setRating] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [genre, setGenre] = useState('')
  const [customDate, setCustomDate] = useState('')

  const [editingItem, setEditingItem] = useState<Item | null>(null)
  const [newStatusName, setNewStatusName] = useState('')
  const [newStatusIcon, setNewStatusIcon] = useState('')

  async function fetchAll() {
    const [itemsRes, statusRes] = await Promise.all([
      supabase.from('items').select('*').order('created_at', { ascending: false }),
      supabase.from('statuses').select('*').order('sort_order', { ascending: true }),
    ])
    if (itemsRes.error) console.error(itemsRes.error)
    else setItems(itemsRes.data || [])
    if (statusRes.error) console.error(statusRes.error)
    else setStatuses(statusRes.data || [])
  }

  useEffect(() => {
    fetchAll()
  }, [])

  const typeStatuses = statuses.filter((s) => s.type === currentType)
  const typeItems = items.filter((i) => i.type === currentType)

  const columnBg: Record<string, string> = {
    want: 'bg-blue-50',
    watched: 'bg-green-50',
    playing: 'bg-amber-50',
    dropped: 'bg-red-50',
  }

  async function addItem() {
    if (!title.trim()) return
    const { error } = await supabase.from('items').insert({
      title,
      type: currentType,
      status_id: statusId || null,
      rating: rating ?? null,
      note: note || null,
      genre: genre || null,
      custom_date: customDate ? new Date(customDate).toISOString() : null,
    })
    if (error) console.error(error)
    else {
      setTitle('')
      setStatusId('')
      setRating(null)
      setNote('')
      setGenre('')
      setCustomDate('')
      setShowAddForm(false)
      fetchAll()
    }
  }

  async function updateItem() {
    if (!editingItem) return
    const { error } = await supabase
      .from('items')
      .update({
        title: editingItem.title,
        status_id: editingItem.status_id,
        rating: editingItem.rating,
        note: editingItem.note,
        genre: editingItem.genre,
        icon: editingItem.icon,
        custom_date: editingItem.custom_date,
        director: editingItem.director,
        actors: editingItem.actors,
      })
      .eq('id', editingItem.id)
    if (error) console.error(error)
    else {
      setEditingItem(null)
      fetchAll()
    }
  }

  async function deleteItem(id: string) {
    if (!confirm('确定删除？')) return
    const { error } = await supabase.from('items').delete().eq('id', id)
    if (error) console.error(error)
    else fetchAll()
  }

  async function addStatus() {
    if (!newStatusName.trim()) return
    const maxOrder = Math.max(0, ...typeStatuses.map((s) => s.sort_order))
    const { error } = await supabase.from('statuses').insert({
      type: currentType,
      name: newStatusName,
      icon: newStatusIcon || null,
      sort_order: maxOrder + 1,
    })
    if (error) console.error(error)
    else {
      setNewStatusName('')
      setNewStatusIcon('')
      fetchAll()
    }
  }

  async function updateStatus(st: Status, patch: Partial<Status>) {
    const { error } = await supabase.from('statuses').update(patch).eq('id', st.id)
    if (error) console.error(error)
    else fetchAll()
  }

  async function deleteStatus(id: string) {
    if (!confirm('删除状态？该状态下条目会变未分类。')) return
    const { error } = await supabase.from('statuses').delete().eq('id', id)
    if (error) console.error(error)
    else fetchAll()
  }

  return (
    <div className="flex min-h-screen bg-white">
      {/* 左侧导航 */}
      <aside className="w-56 border-r p-4 space-y-2 shrink-0">
        <div className="font-bold text-lg mb-4">📚 我的追踪</div>
        {(['movie', 'book', 'game'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setCurrentType(t)}
            className={`w-full text-left px-3 py-2 rounded-full transition ${
              currentType === t
                ? 'bg-gray-200 text-gray-900 font-medium'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {t === 'movie' ? '🎬 电影' : t === 'book' ? '📚 书' : '🎮 游戏'}
          </button>
        ))}
        <a
          href="/stats"
          className="block w-full text-left px-3 py-2 rounded-full text-gray-600 hover:bg-gray-100 transition"
        >
          📊 统计
        </a>
      </aside>

      {/* 主内容 */}
      <div className="flex-1 min-w-0">
        <div className="h-40 bg-gradient-to-r from-slate-900 via-blue-900 to-slate-800" />

        <main className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-4xl">
              {currentType === 'movie' ? '🎬' : currentType === 'book' ? '📚' : '🎮'}
            </span>
            <h1 className="text-3xl font-bold text-gray-900">
              {currentType === 'movie' ? '电影追踪器' : currentType === 'book' ? '图书管理' : '游戏进度'}
            </h1>
          </div>

          <div className="flex gap-3 mb-6 items-center flex-wrap">
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className={`px-3 py-1.5 rounded-full text-sm transition ${
                showAddForm ? 'bg-gray-200 text-gray-900' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              + 新建
            </button>
            <button
              onClick={() => setLayout(layout === 'horizontal' ? 'vertical' : 'horizontal')}
              className="px-3 py-1.5 rounded-full text-sm text-gray-600 hover:bg-gray-100 transition"
            >
              {layout === 'horizontal' ? '切换为纵向' : '切换为横向'}
            </button>
            <button
              onClick={() => setShowStatusManager(!showStatusManager)}
              className={`px-3 py-1.5 rounded-full text-sm transition ${
                showStatusManager ? 'bg-gray-200 text-gray-900' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              ⚙️ 管理状态
            </button>
          </div>

          {showStatusManager && (
            <div className="border p-4 rounded mb-6 bg-gray-50">
              <h2 className="font-bold mb-2">管理「{currentType}」的状态</h2>
              <div className="space-y-2 mb-3">
                {typeStatuses.map((st) => (
                  <div key={st.id} className="flex gap-2 items-center">
                    <input
                      value={st.icon || ''}
                      onChange={(e) => updateStatus(st, { icon: e.target.value })}
                      className="border px-2 py-1 rounded w-14 text-center"
                    />
                    <input
                      value={st.name}
                      onChange={(e) => updateStatus(st, { name: e.target.value })}
                      className="border px-2 py-1 rounded"
                    />
                    <button onClick={() => deleteStatus(st.id)} className="text-red-500 text-sm">
                      删除
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={newStatusIcon}
                  onChange={(e) => setNewStatusIcon(e.target.value)}
                  className="border px-2 py-1 rounded w-14 text-center"
                  placeholder="图标"
                />
                <input
                  value={newStatusName}
                  onChange={(e) => setNewStatusName(e.target.value)}
                  className="border px-2 py-1 rounded"
                  placeholder="新状态名称"
                />
                <button onClick={addStatus} className="bg-blue-500 text-white px-3 py-1 rounded">
                  添加状态
                </button>
              </div>
            </div>
          )}

          {showAddForm && (
            <div className="border p-4 rounded-xl mb-6 bg-white shadow-sm">
              <h2 className="mb-2 font-bold">添加 {currentType}</h2>
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="名称"
                  className="border px-2 py-1 rounded"
                />
                <select
                  value={statusId}
                  onChange={(e) => setStatusId(e.target.value)}
                  className="border px-2 py-1 rounded"
                >
                  <option value="">选择状态</option>
                  {typeStatuses.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.icon} {s.name}
                    </option>
                  ))}
                </select>
                <input
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  placeholder="类型"
                  className="border px-2 py-1 rounded"
                />
                <StarRating value={rating} onChange={setRating} />
                <input
                  type="datetime-local"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className="border px-2 py-1 rounded"
                />
                <button onClick={addItem} className="bg-blue-500 text-white px-3 py-1 rounded">
                  添加
                </button>
              </div>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="感受（支持 Markdown）"
                className="border px-2 py-1 rounded w-full mt-2"
                rows={3}
              />
            </div>
          )}

          <div className={`flex gap-5 ${layout === 'horizontal' ? 'flex-row overflow-x-auto pb-2' : 'flex-col'}`}>
            {typeStatuses.map((st, idx) => {
              const colItems = typeItems.filter((i) => i.status_id === st.id)
              const bg =
                columnBg[st.name] ||
                ['bg-blue-50', 'bg-amber-50', 'bg-purple-50', 'bg-green-50'][idx % 4]
              return (
                <div key={st.id} className={`${bg} rounded-xl p-3 min-w-[250px]`}>
                  <h3 className="font-bold mb-2 text-sm">
                    {st.icon} {st.name} ({colItems.length})
                  </h3>
                  <div className="space-y-2">
                    {colItems.map((item) => (
                      <div
                        key={item.id}
                        className="group bg-white rounded-xl border border-gray-200 shadow-sm p-3 hover:shadow-md transition"
                      >
                        <div className="flex justify-between items-start">
                          <div className="font-medium">{item.title}</div>
                          <div className="hidden group-hover:flex gap-1">
                            <button
                              onClick={() => setEditingItem(item)}
                              className="text-gray-500 hover:text-gray-800 text-xs"
                              title="编辑"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => deleteItem(item.id)}
                              className="text-gray-500 hover:text-red-600 text-xs"
                              title="删除"
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                        <div className="text-xs text-gray-500 flex items-center gap-2 mt-1">
                          {item.genre && <span>{item.genre}</span>}
                          <StarRating value={item.rating} onChange={() => {}} />
                        </div>
                        {item.note && (
                          <div className="text-xs mt-1 prose prose-sm max-w-none">
                            <ReactMarkdown>{item.note}</ReactMarkdown>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}

            {(() => {
              const unclassified = typeItems.filter((i) => !i.status_id)
              if (unclassified.length === 0) return null
              return (
                <div className="bg-gray-50 rounded-xl p-3 min-w-[250px]">
                  <h3 className="font-bold mb-2 text-sm">未分类 ({unclassified.length})</h3>
                  <div className="space-y-2">
                    {unclassified.map((item) => (
                      <div
                        key={item.id}
                        className="group bg-white rounded-lg border border-gray-200 shadow-sm p-3 hover:shadow transition"
                      >
                        <div className="flex justify-between items-start">
                          <div className="font-medium">{item.title}</div>
                          <div className="hidden group-hover:flex gap-1">
                            <button
                              onClick={() => setEditingItem(item)}
                              className="text-gray-500 hover:text-gray-800 text-xs"
                              title="编辑"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => deleteItem(item.id)}
                              className="text-gray-500 hover:text-red-600 text-xs"
                              title="删除"
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })()}
          </div>
        </main>
      </div>

      {/* 右侧滑出详情页 */}
{editingItem && (
  <div
    className="fixed inset-0 z-50 flex justify-end bg-black/20"
    onClick={() => setEditingItem(null)}
  >
    <div
      className="w-[480px] max-w-[92vw] h-full bg-white shadow-2xl px-8 py-8 overflow-y-auto"
      onClick={(e) => e.stopPropagation()}
    >
      <input
        value={editingItem.title}
        onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
        className="text-3xl font-bold w-full outline-none bg-transparent mb-6"
        placeholder="名称"
      />

      <div className="space-y-3 text-sm">
        <div className="flex items-center gap-4 py-1">
          <span className="text-gray-400 w-5">🎬</span>
          <span className="text-gray-400 w-16 shrink-0">导演</span>
          <input
            value={editingItem.director || ''}
            onChange={(e) => setEditingItem({ ...editingItem, director: e.target.value })}
            className="flex-1 outline-none bg-transparent text-gray-800 hover:bg-gray-50 focus:bg-gray-50 rounded px-1 -mx-1 transition"
            placeholder="空白"
          />
        </div>

        <div className="flex items-center gap-4 py-1">
          <span className="text-gray-400 w-5">👤</span>
          <span className="text-gray-400 w-16 shrink-0">演员</span>
          <input
            value={editingItem.actors || ''}
            onChange={(e) => setEditingItem({ ...editingItem, actors: e.target.value })}
            className="flex-1 outline-none bg-transparent text-gray-800 hover:bg-gray-50 focus:bg-gray-50 rounded px-1 -mx-1 transition"
            placeholder="空白"
          />
        </div>

        <div className="flex items-center gap-4 py-1">
          <span className="text-gray-400 w-5">🏷️</span>
          <span className="text-gray-400 w-16 shrink-0">状态</span>
          <select
            value={editingItem.status_id || ''}
            onChange={(e) => setEditingItem({ ...editingItem, status_id: e.target.value || null })}
            className="flex-1 outline-none bg-transparent text-gray-800 hover:bg-gray-50 focus:bg-gray-50 rounded px-1 -mx-1 transition"
          >
            <option value="">空白</option>
            {statuses
              .filter((s) => s.type === editingItem.type)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.icon} {s.name}
                </option>
              ))}
          </select>
        </div>

        <div className="flex items-center gap-4 py-1">
          <span className="text-gray-400 w-5">🎞️</span>
          <span className="text-gray-400 w-16 shrink-0">类型</span>
          <input
            value={editingItem.genre || ''}
            onChange={(e) => setEditingItem({ ...editingItem, genre: e.target.value })}
            className="flex-1 outline-none bg-transparent text-gray-800 hover:bg-gray-50 focus:bg-gray-50 rounded px-1 -mx-1 transition"
            placeholder="空白"
          />
        </div>

        <div className="flex items-center gap-4 py-1">
          <span className="text-gray-400 w-5">⭐</span>
          <span className="text-gray-400 w-16 shrink-0">评分</span>
          <StarRating
            value={editingItem.rating}
            onChange={(v) => setEditingItem({ ...editingItem, rating: v })}
          />
        </div>

        <div className="flex items-center gap-4 py-1">
          <span className="text-gray-400 w-5">📅</span>
          <span className="text-gray-400 w-16 shrink-0">日期</span>
          <input
            type="datetime-local"
            value={editingItem.custom_date ? editingItem.custom_date.slice(0, 16) : ''}
            onChange={(e) =>
              setEditingItem({
                ...editingItem,
                custom_date: e.target.value ? new Date(e.target.value).toISOString() : null,
              })
            }
            className="flex-1 outline-none bg-transparent text-gray-800 hover:bg-gray-50 focus:bg-gray-50 rounded px-1 -mx-1 transition"
          />
        </div>
      </div>

      <div className="mt-8">
        <div className="flex items-center gap-4 text-sm text-gray-400 mb-2">
          <span className="w-5">📝</span>
          <span>影评</span>
        </div>
        <textarea
          value={editingItem.note || ''}
          onChange={(e) => setEditingItem({ ...editingItem, note: e.target.value })}
          className="w-full outline-none bg-transparent text-gray-800 text-sm leading-relaxed resize-none"
          placeholder="写点什么……支持 Markdown"
          rows={10}
        />
      </div>

      <div className="flex justify-end gap-2 pt-6">
        <button
          onClick={() => setEditingItem(null)}
          className="px-4 py-1.5 rounded-full hover:bg-gray-100 text-gray-600"
        >
          取消
        </button>
        <button
          onClick={updateItem}
          className="bg-blue-500 text-white px-4 py-1.5 rounded-full hover:bg-blue-600"
        >
          保存
        </button>
      </div>
    </div>
  </div>
)}
    </div>
  )
}