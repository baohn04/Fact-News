import { useState, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Header from '../components/Header'
import {
  InfoCircleOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons'

function StatsBar() {
  const [stats, setStats] = useState({
    total_analyzed: 0,
    accuracy: 0,
    average_time: 0,
  })
  const location = useLocation()

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const baseUrl = import.meta.env.VITE_API_URL
        const response = await fetch(`${baseUrl}/history/stats`)
        if (response.ok) {
          const data = await response.json()
          setStats(data)
        }
      } catch (err) {
        console.error('Lỗi khi lấy số liệu thống kê:', err)
      }
    }
    fetchStats()
  }, [location.pathname])

  return (
    <div className="bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-6 py-2.5 flex items-center gap-6 flex-wrap">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <CheckCircleOutlined className="text-green-500" />
          <span>
            <strong className="text-slate-700">
              {stats.total_analyzed.toLocaleString('vi-VN')}
            </strong>{' '}
            bài đã phân tích
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <InfoCircleOutlined className="text-blue-400" />
          <span>
            Độ chính xác trung bình:{' '}
            <strong className="text-slate-700">{stats.accuracy}%</strong>
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <ClockCircleOutlined className="text-slate-400" />
          <span>
            Thời gian xử lý trung bình:{' '}
            <strong className="text-slate-700">~{stats.average_time}s</strong>
          </span>
        </div>
      </div>
    </div>
  )
}

export default function MainLayout() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header />
      <StatsBar />

      {/* Nội dung của các page sẽ được render tại đây (Outlet) */}
      <div className="flex-grow flex flex-col">
        <Outlet />
      </div>

      {/* Footer */}
      <footer className="mt-16 border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between flex-wrap gap-3">
          <p className="text-xs text-slate-400 m-0">
            © 2026 Hệ Thống Phát Hiện Tin Giả · Đồ án tốt nghiệp · Hà Nhất Bảo - MSSV: 64130109
          </p>
        </div>
      </footer>
    </div>
  )
}
