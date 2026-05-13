import { SafetyCertificateOutlined } from '@ant-design/icons'

export default function Header() {
  return (
    <header className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-md">
            <SafetyCertificateOutlined className="text-white text-lg" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 leading-tight m-0">
              Hệ Thống Phát Hiện Tin Giả
            </h1>
            <p className="text-xs text-slate-500 m-0 font-medium tracking-wide">
              Fake News Detection
            </p>
          </div>
        </div>
      </div>
    </header>
  )
}
