import { Outlet } from 'react-router-dom'
import Header from '../components/Header'
import {
  InfoCircleOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons'

function StatsBar() {
  return (
    <div className="bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-6 py-2.5 flex items-center gap-6 flex-wrap">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <CheckCircleOutlined className="text-green-500" />
          <span><strong className="text-slate-700">12,483</strong> bài đã phân tích</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <InfoCircleOutlined className="text-blue-400" />
          <span>Độ chính xác trung bình: <strong className="text-slate-700">93.2%</strong></span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <ClockCircleOutlined className="text-slate-400" />
          <span>Thời gian xử lý trung bình: <strong className="text-slate-700">~1.4s</strong></span>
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
            © 2026 Hệ Thống Phát Hiện Tin Giả · Đồ án tốt nghiệp
          </p>
        </div>
      </footer>
    </div>
  )
}
