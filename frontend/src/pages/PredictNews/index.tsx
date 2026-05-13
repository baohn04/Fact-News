import { useAnalyzeNews } from '../../hooks/useAnalyzeNews'
import InputSection from '../../components/InputSection'
import ResultsSection from '../../components/ResultsSection'
import AnalyzingModal from '../../components/AnalyzingModal'
import { InfoCircleOutlined } from '@ant-design/icons'

export default function PredictNews() {
  const { analyze, loading, data } = useAnalyzeNews()
  const hasResult = data !== null

  const handleAnalyze = async (payload: { title?: string; content?: string; url?: string }) => {
    try {
      await analyze(payload)
    } catch (e) {
      // Error handled in hook
    }
  }

  return (
    <>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full flex-grow">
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
                <strong>Mẹo:</strong> Để kết quả chính xác nhất, hãy nhập toàn bộ nội dung bài báo thay vì chỉ nhập tiêu đề.
              </p>
            </div>
          </div>

          {/* Right — Results */}
          <div>
            {/* Shimmer placeholders khi loading (ở phía sau modal) */}
            {loading && (
              <div className="flex flex-col gap-5 pointer-events-none select-none">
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

      {/* Modal loading — hiển thị overlay toàn màn hình khi phân tích */}
      <AnalyzingModal open={loading} />
    </>
  )
}
