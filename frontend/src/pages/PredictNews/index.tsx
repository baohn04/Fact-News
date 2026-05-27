import { useAnalyzeNews } from '../../hooks/useAnalyzeNews'
import InputSection from '../../components/InputSection'
import { ResultsSummaryCards, ResultsExplainCard } from '../../components/ResultsSection'
import AnalyzingModal from '../../components/AnalyzingModal'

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

        <div className="flex flex-col gap-6">
          {/* Input + Card 1&2 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Left - Input */}
            <div className="[&>div]:h-full">
              <InputSection onAnalyze={handleAnalyze} loading={loading} />
            </div>

            {/* Right - Card 1 + Card 2 */}
            <div>
              {loading && (
                <div className="flex flex-col gap-5 pointer-events-none select-none">
                  {[160, 120].map((h, i) => (
                    <div
                      key={i}
                      className="shimmer rounded-2xl"
                      style={{ height: h }}
                    />
                  ))}
                </div>
              )}

              {!loading && hasResult && data && <ResultsSummaryCards data={data} />}

              {!loading && !hasResult && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 flex flex-col items-center text-center gap-3 h-full justify-center">
                  <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-3xl">
                    🔍
                  </div>
                  <p className="text-slate-800 font-semibold text-base m-0">
                    Chưa có kết quả phân tích
                  </p>
                  <p className="text-slate-400 text-sm m-0">
                    Nhập nội dung bài báo hoặc URL và nhấn <strong>"Phân Tích"</strong>
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Card 3 */}
          {!loading && hasResult && data && (
            <ResultsExplainCard data={data} />
          )}

          {loading && (
            <div className="pointer-events-none select-none">
              <div className="shimmer rounded-2xl" style={{ height: 200 }} />
            </div>
          )}
        </div>
      </main>

      {/* Modal loading */}
      <AnalyzingModal open={loading} />
    </>
  )
}

