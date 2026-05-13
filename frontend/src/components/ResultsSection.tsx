import { Tag, Progress, Tooltip, Alert } from 'antd'
import {
  RobotOutlined,
  GlobalOutlined,
  ExclamationCircleOutlined,
  InfoCircleOutlined,
} from '@ant-design/icons'
import CircularGauge from './CircularGauge'
import type { AnalyzeResponse } from '../hooks/useAnalyzeNews'


// ── Helper: highlight keywords in text ──────────────────────────
function HighlightedText({ text, topWords, isFake }: { text: string; topWords: { word: string; score: number }[]; isFake: boolean }) {
  if (!text) return null;
  const keywords = topWords.map(w => w.word);
  const sorted = [...keywords].sort((a, b) => b.length - a.length)
  const regex = new RegExp(`(${sorted.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
  const parts = text.split(regex)

  const highlightClass = isFake ? 'keyword-highlight' : 'keyword-highlight-success';

  return (
    <div className="text-sm text-slate-700 leading-relaxed m-0 whitespace-pre-wrap">
      {parts.map((part, i) => {
        const matchedWord = topWords.find((w) => w.word.toLowerCase() === part.toLowerCase())

        // Style đặc biệt cho prefix [TIÊU ĐỀ]
        if (part === '[TIÊU ĐỀ]: ') {
          return <strong key={i} className="text-slate-900">{part}</strong>
        }

        return matchedWord ? (
          <Tooltip
            key={i}
            title={`Điểm ảnh hưởng: ${(matchedWord.score * 100).toFixed(1)}%`}
            placement="top"
          >
            <mark className={`${highlightClass} not-italic`}>{part}</mark>
          </Tooltip>
        ) : (
          <span key={i}>{part}</span>
        )
      })}
    </div>
  )
}

// ── Card shell ───────────────────────────────────────────────────
function ResultCard({
  title,
  icon,
  children,
  accent = false,
}: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
  accent?: boolean
}) {
  return (
    <div
      className={`result-card bg-white rounded-2xl border shadow-sm overflow-hidden ${accent ? 'border-red-200' : 'border-slate-200'
        }`}
    >
      <div
        className={`px-5 py-4 border-b flex items-center gap-2 ${accent ? 'border-red-100 bg-red-50/40' : 'border-slate-100'
          }`}
      >
        <span className={`text-base ${accent ? 'text-red-500' : 'text-blue-500'}`}>{icon}</span>
        <h3 className="m-0 text-sm font-semibold text-slate-800">{title}</h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

// ── Main component ───────────────────────────────────────────────
export default function ResultsSection({ data }: { data: AnalyzeResponse }) {
  const fakePercent = Math.round(data.fake_probability * 100);
  const isFake = data.label === 'FAKE';
  const isVietnamese = data.language === 'vi';
  const modelName = isVietnamese ? 'PhoBERT' : 'BERT';

  // Màu sắc theo nhãn
  const accentColor = isFake ? '#ef4444' : '#10b981'; // red-500 or emerald-500
  const trailColor = isFake ? '#fee2e2' : '#d1fae5'; // red-100 or emerald-100
  const isAccent = isFake;

  return (
    <div className="flex flex-col gap-5">
      {/* Alert if crawl failed */}
      {(!data.crawled_text || data.crawled_text.length < 10) && (
        <Alert
          message="Không thể trích xuất nội dung bài báo"
          description={
            <span>
              Trang web này có thể đã chặn quyền truy cập của hệ thống hoặc URL không hợp lệ.
              Bạn nên <strong>sử dụng chức năng "Nhập văn bản"</strong> để dán nội dung trực tiếp để có kết quả chính xác nhất.
            </span>
          }
          type="warning"
          showIcon
          closable
          className="rounded-xl border-amber-200 shadow-sm"
        />
      )}

      {/* Card 1 — Verdict */}
      <ResultCard
        title={isFake ? "Xác suất Tin Giả" : "Khả năng Tin Thật"}
        icon={isFake ? <ExclamationCircleOutlined /> : <InfoCircleOutlined />}
        accent={isAccent}
      >
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="flex-shrink-0">
            <CircularGauge percent={isFake ? fakePercent : 100 - fakePercent} isFake={isFake} size={148} />
          </div>

          <div className="flex-1 flex flex-col gap-3 w-full">
            {/* Sub-model scores */}
            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>{modelName} (Main Model)</span>
                <span className={`font-semibold ${isFake ? 'text-red-600' : 'text-emerald-600'}`}>
                  {isFake ? fakePercent : 100 - fakePercent}%
                </span>
              </div>
              <Progress percent={isFake ? fakePercent : 100 - fakePercent} strokeColor={accentColor} trailColor={trailColor} size="small" showInfo={false} />
            </div>

            {/* Model info */}
            <div className="mt-2 bg-slate-50 rounded-xl px-4 py-3 border border-slate-100">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <RobotOutlined className="text-blue-400" />
                <span>Mô hình dự đoán:</span>
                <span className="font-semibold text-slate-700 ml-0.5">{modelName}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-1">
                <InfoCircleOutlined />
                <span>Ngôn ngữ: {isVietnamese ? 'Tiếng Việt' : 'Tiếng Anh'}</span>
              </div>
            </div>
          </div>
        </div>
      </ResultCard>

      {/* Card 2 — Source Credibility */}
      <ResultCard title="Độ tin cậy nguồn tin" icon={<GlobalOutlined />}>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center">
                <GlobalOutlined className="text-slate-400 text-sm" />
              </div>
              <div>
                <p className="m-0 text-sm font-bold text-slate-800 font-mono">
                  {data.metadata_extracted?.domain || 'Nguồn không rõ'}
                </p>
                <p className="m-0 text-xs text-slate-400">
                  {data.metadata_extracted?.domain ? 'Nguồn được trích xuất từ URL' : 'Văn bản nhập trực tiếp'}
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-2 items-end">
            <Tag color={isFake ? "error" : "success"} className="!px-3 !py-0.5 !font-semibold !text-xs !rounded-full">
              {isFake ? 'Độ uy tín thấp' : 'Đáng tin cậy'}
            </Tag>
          </div>
        </div>
      </ResultCard>

      {/* Card 3 — Explainability (Gradient Saliency) */}
      <ResultCard
        title="Giải thích kết quả dự đoán"
        icon={<ExclamationCircleOutlined />}
      >
        {data.explainability && data.explainability.top_words.length > 0 ? (
          <>
            {/* Highlighted text */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 mb-4">
              <HighlightedText
                text={
                  (data.crawled_title ? `[TIÊU ĐỀ]: ${data.crawled_title}\n\n` : "") +
                  (data.crawled_text || "Không có nội dung bài báo để phân tích.")
                }
                topWords={data.explainability.top_words}
                isFake={isFake}
              />
            </div>

            {/* Top words bar chart */}
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
              Top từ ảnh hưởng ({data.explainability.method})
            </p>
            <div className="flex flex-col gap-2">
              {data.explainability.top_words.map(({ word, score }) => (
                <div key={word} className="flex items-center gap-3">
                  <span className="text-xs text-slate-600 w-36 shrink-0 font-medium truncate" title={word}>
                    "{word}"
                  </span>
                  <Progress
                    percent={Math.round(score * 100)}
                    strokeColor={isFake ? '#ef4444' : '#10b981'}
                    trailColor={isFake ? '#fee2e2' : '#d1fae5'}
                    size="small"
                    showInfo={false}
                    className="flex-1"
                  />
                  <span className={`text-xs font-bold w-8 text-right shrink-0 ${isFake ? 'text-red-500' : 'text-emerald-600'
                    }`}>
                    {(score * 100).toFixed(0)}%
                  </span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <Alert
            type="info"
            showIcon
            message="Dữ liệu explainability chưa sẵn sàng"
            description="Model không có thể tạo dữ liệu giải thích cho bài viết này."
          />
        )}
      </ResultCard>
    </div>
  )
}
