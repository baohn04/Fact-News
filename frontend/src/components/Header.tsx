import { SafetyCertificateOutlined, ThunderboltOutlined, FileTextOutlined } from '@ant-design/icons'
import { useNavigate, useLocation } from 'react-router-dom'

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    {
      label: 'Phân tích',
      path: '/phan_tich',
      icon: <ThunderboltOutlined />,
    },
    {
      label: 'Báo cáo dự đoán',
      path: '/bao_cao',
      icon: <FileTextOutlined />,
    },
  ];

  return (
    <header className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-md">
              <SafetyCertificateOutlined className="text-white text-lg" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800 leading-tight m-0">
                Hệ thống phát hiện tin giả
              </h1>
              <p className="text-[10px] text-slate-500 m-0 font-bold uppercase tracking-wider">
                Fake News Detection
              </p>
            </div>
          </div>
        </div>
        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`
                    flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200
                    ${isActive
                    ? 'bg-blue-50 text-blue-600 shadow-sm border border-blue-100'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800 border border-transparent'
                  }
                  `}
              >
                <span className={isActive ? 'text-blue-500' : 'text-slate-400'}>
                  {item.icon}
                </span>
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  )
}
