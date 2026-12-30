'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts'

type Item = {
  id: string
  type: string
  title: string
  genre: string | null
  rating: number | null
  custom_date: string | null
  created_at: string
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6']

export default function StatsPage() {
  const [items, setItems] = useState<Item[]>([])
  const [currentType, setCurrentType] = useState<'movie' | 'book' | 'game'>('movie')

  // 时间下钻状态
  const [level, setLevel] = useState<'year' | 'month' | 'day'>('year')
  const [selectedYear, setSelectedYear] = useState<string | null>(null)
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null) // "01"~"12"

  useEffect(() => {
    async function fetchItems() {
      const { data, error } = await supabase.from('items').select('*')
      if (error) console.error(error)
      else setItems(data || [])
    }
    fetchItems()
  }, [])

  const typeItems = items.filter((i) => i.type === currentType)

  // 饼图：按 genre
  const genreCounts: Record<string, number> = {}
  typeItems.forEach((i) => {
    const g = i.genre?.trim() || '未分类'
    genreCounts[g] = (genreCounts[g] || 0) + 1
  })
  const genreData = Object.entries(genreCounts).map(([name, value]) => ({ name, value }))

  // 取日期字符串
  const getDate = (i: Item) => new Date(i.custom_date || i.created_at)

  // 根据层级计算柱状图数据
  let barData: { label: string; count: number; rawKey: string }[] = []

  if (level === 'year') {
    const counts: Record<string, number> = {}
    typeItems.forEach((i) => {
      const y = String(getDate(i).getFullYear())
      counts[y] = (counts[y] || 0) + 1
    })
    barData = Object.entries(counts)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([y, count]) => ({ label: y, count, rawKey: y }))
  } else if (level === 'month' && selectedYear) {
    const counts: Record<string, number> = {}
    typeItems.forEach((i) => {
      const d = getDate(i)
      if (String(d.getFullYear()) !== selectedYear) return
      const m = String(d.getMonth() + 1).padStart(2, '0')
      counts[m] = (counts[m] || 0) + 1
    })
    // 补齐 12 个月，没数据的显示 0，X 轴更规整
    for (let m = 1; m <= 12; m++) {
      const key = String(m).padStart(2, '0')
      if (!counts[key]) counts[key] = 0
    }
    barData = Object.entries(counts)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([m, count]) => ({ label: m, count, rawKey: m }))
  } else if (level === 'day' && selectedYear && selectedMonth) {
    const daysInMonth = new Date(Number(selectedYear), Number(selectedMonth), 0).getDate()
    const counts: Record<string, number> = {}
    typeItems.forEach((i) => {
      const d = getDate(i)
      const y = String(d.getFullYear())
      const m = String(d.getMonth() + 1).padStart(2, '0')
      if (y !== selectedYear || m !== selectedMonth) return
      const day = String(d.getDate()).padStart(2, '0')
      counts[day] = (counts[day] || 0) + 1
    })
    for (let d = 1; d <= daysInMonth; d++) {
      const key = String(d).padStart(2, '0')
      if (!counts[key]) counts[key] = 0
    }
    barData = Object.entries(counts)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, count]) => ({ label: day, count, rawKey: day }))
  }

  // 点击柱子进入下一层
  function handleBarClick(data: any) {
    const key = data?.rawKey
    if (!key) return
    if (level === 'year') {
      setSelectedYear(key)
      setLevel('month')
    } else if (level === 'month') {
      setSelectedMonth(key)
      setLevel('day')
    }
    // level === 'day' 时以后再做“当天条目列表”
  }

  // 面包屑返回
  function goToYear() {
    setLevel('year')
    setSelectedYear(null)
    setSelectedMonth(null)
  }
  function goToMonth() {
    setLevel('month')
    setSelectedMonth(null)
  }

  return (
    <main className="p-6">
      <div className="flex items-center gap-4 mb-6">
        <a href="/" className="border px-3 py-1 rounded">← 返回</a>
        <h1 className="text-3xl font-bold">统计</h1>
      </div>

      {/* 类型切换 */}
      <div className="flex gap-4 mb-6">
        {(['movie', 'book', 'game'] as const).map((t) => (
          <button
            key={t}
            onClick={() => {
              setCurrentType(t)
              goToYear()
            }}
            className={`px-3 py-1 rounded ${currentType === t ? 'bg-blue-500 text-white' : 'border'}`}
          >
            {t === 'movie' ? '🎬 电影' : t === 'book' ? '📚 书' : '🎮 游戏'}
          </button>
        ))}
      </div>

      {/* 总数 */}
      <div className="border rounded p-4 mb-6 inline-block">
        <div className="text-gray-500 text-sm">当前类型总数</div>
        <div className="text-3xl font-bold">{typeItems.length}</div>
      </div>

      {/* 饼图 */}
      <div className="border rounded p-4 mb-6">
        <h2 className="font-bold mb-3">分类占比</h2>
        {genreData.length === 0 ? (
          <p className="text-gray-400">暂无数据</p>
        ) : (
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={genreData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                  {genreData.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 时间下钻柱状图 */}
      <div className="border rounded p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold">时间轴统计（点击柱子可下钻）</h2>
          <div className="text-sm text-gray-500 flex gap-2">
            <button onClick={goToYear} className={level === 'year' ? 'font-bold' : ''}>全部年份</button>
            {selectedYear && (
              <>
                <span>/</span>
                <button onClick={goToMonth} className={level === 'month' ? 'font-bold' : ''}>{selectedYear}</button>
              </>
            )}
            {selectedMonth && (
              <>
                <span>/</span>
                <span className={level === 'day' ? 'font-bold' : ''}>{selectedYear}-{selectedMonth}</span>
              </>
            )}
          </div>
        </div>

        {barData.length === 0 ? (
          <p className="text-gray-400">暂无数据</p>
        ) : (
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  fill="#3b82f6"
                  maxBarSize={48}
                  onClick={handleBarClick}
                  cursor="pointer"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </main>
  )
}