'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Home() {
  const [items, setItems] = useState<any[]>([])
  const [title, setTitle] = useState('')
  const [type, setType] = useState('book')

  async function fetchItems() {
    const { data, error } = await supabase.from('items').select('*')
    if (error) {
      console.error(error)
    } else {
      setItems(data || [])
    }
  }

  async function addItem() {
    if (!title.trim()) return
    const { error } = await supabase.from('items').insert({ title, type })
    if (error) {
      console.error(error)
    } else {
      setTitle('')
      fetchItems()
    }
  }

  useEffect(() => {
    fetchItems()
  }, [])

  return (
    <main className="p-10">
      <h1 className="text-3xl font-bold mb-6">我的书影记录</h1>

      <div className="border p-4 rounded-lg mb-6">
        <h2 className="text-xl mb-4">添加记录</h2>
        <div className="flex gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="书名或片名"
            className="border px-3 py-1 rounded"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="border px-3 py-1 rounded"
          >
            <option value="book">书</option>
            <option value="movie">电影</option>
          </select>
          <button
            onClick={addItem}
            className="bg-blue-500 text-white px-4 py-1 rounded"
          >
            添加
          </button>
        </div>
      </div>

      <div className="border p-4 rounded-lg">
        <h2 className="text-xl mb-4">数据列表</h2>
        {items.length === 0 ? (
          <p>暂无数据，去 Supabase 插入一条试试吧。</p>
        ) : (
          <ul className="list-disc pl-5">
            {items.map((item) => (
              <li key={item.id} className="mb-2">
                {item.title} ({item.type})
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}