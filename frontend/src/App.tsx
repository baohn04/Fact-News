import { ConfigProvider } from 'antd'
import viVN from 'antd/locale/vi_VN'
import Header from './components/Header'
import InputSection from './components/InputSection'
import ResultsSection from './components/ResultsSection'
import { useAnalyzeNews } from './hooks/useAnalyzeNews'
import {
  InfoCircleOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons'

const antTheme = {
  token: {
    colorPrimary: '#3b82f6',
    borderRadius: 10,
    fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
  },
}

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

function App() {
  const { analyze, loading, data } = useAnalyzeNews()
  const hasResult = data !== null // show actual results if data exists

  const handleAnalyze = async (payload: { title?: string; content?: string; url?: string }) => {
    try {
      await analyze(payload)
    } catch (e) {
      // error is handled in hook
    }
  }

  return (
    <ConfigProvider locale={viVN} theme={antTheme}>
      <div className="min-h-screen bg-slate-50">
        <Header />
        <StatsBar />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          {/* Page title */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-800 m-0">
              Phân tích bài báo
            </h2>
            <p className="text-slate-500 text-sm mt-1 m-0">
              Hệ thống sử dụng mô hình học máy để đánh giá độ tin cậy của tin tức
            </p>
          </div>

          {/* Responsive grid */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-6 items-start">
            {/* Left — Input */}
            <div className="lg:sticky lg:top-24">
              <InputSection onAnalyze={handleAnalyze} loading={loading} />

              {/* Tip box */}
              <div className="mt-4 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 flex gap-2">
                <InfoCircleOutlined className="text-blue-400 mt-0.5 shrink-0" />
                <p className="text-xs text-blue-700 m-0 leading-relaxed">
                  <strong>Mẹo:</strong> Để kết quả chính xác nhất, hãy nhập toàn bộ nội dung bài báo
                  (tối thiểu 100 từ) thay vì chỉ nhập tiêu đề.
                </p>
              </div>
            </div>

            {/* Right — Results */}
            <div>
              {loading && (
                <div className="flex flex-col gap-5">
                  {[160, 120, 200].map((h, i) => (
                    <div
                      key={i}
                      className="shimmer rounded-2xl"
                      style={{ height: h }}
                    />
                  ))}
                </div>
              )}

              {!loading && hasResult && data && <ResultsSection data={data} />}

              {!loading && !hasResult && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 flex flex-col items-center text-center gap-3">
                  <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-3xl">
                    🔍
                  </div>
                  <p className="text-slate-800 font-semibold text-base m-0">
                    Chưa có kết quả phân tích
                  </p>
                  <p className="text-slate-400 text-sm m-0">
                    Nhập nội dung bài báo hoặc URL và nhấn <strong>"Phân Tích Ngay"</strong>
                  </p>
                </div>
              )}
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="mt-16 border-t border-slate-200 bg-white">
          <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between flex-wrap gap-3">
            <p className="text-xs text-slate-400 m-0">
              © 2026 Hệ Thống Nhận Diện Tin Giả · Đồ án tốt nghiệp
            </p>
            <p className="text-xs text-slate-400 m-0">
              Powered by <span className="font-semibold text-slate-600">PhoBERT + BERT Ensemble</span>
            </p>
          </div>
        </footer>
      </div>
    </ConfigProvider>
  )
}

export default App
