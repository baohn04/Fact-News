import { Tag, Progress, Tooltip } from 'antd'
import {
  RobotOutlined,
  GlobalOutlined,
  ExclamationCircleOutlined,
  InfoCircleOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import CircularGauge from './CircularGauge'
import type { AnalyzeResponse } from '../hooks/useAnalyzeNews'

// ── Dummy data ──────────────────────────────────────────────────

const SUSPICIOUS_KEYWORDS = ['thần y', 'chữa bách bệnh', 'chữa khỏi hoàn toàn', 'trị ung thư']

const LIME_SCORES = [
  { keyword: 'thần y', score: 0.94 },
  { keyword: 'chữa bách bệnh', score: 0.88 },
  { keyword: 'chữa khỏi hoàn toàn', score: 0.76 },
  { keyword: 'trị ung thư', score: 0.71 },
]


// ── Helper: highlight keywords in text ──────────────────────────
function HighlightedText({ text, keywords }: { text: string; keywords: string[] }) {
  if (!text) return null
  const sorted = [...keywords].sort((a, b) => b.length - a.length)
  const regex = new RegExp(`(${sorted.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
  const parts = text.split(regex)

  return (
    <p className="text-sm text-slate-700 leading-relaxed m-0">
      {parts.map((part, i) => {
        const isKeyword = keywords.some((k) => k.toLowerCase() === part.toLowerCase())
        return isKeyword ? (
          <Tooltip
            key={i}
            title={`Từ khóa đáng ngờ: "${part}"`}
            placement="top"
          >
            <mark className="keyword-highlight not-italic">{part}</mark>
          </Tooltip>
        ) : (
          <span key={i}>{part}</span>
        )
      })}
    </p>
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
  const fakePercent = Math.round(data.fake_probability * 100)
  const isFake = data.label === 'FAKE'
  const isVietnamese = data.language === 'vi'
  const modelName = isVietnamese ? 'PhoBERT' : 'BERT'

  // Màu sắc theo nhãn
  const accentColor = isFake ? '#ef4444' : '#10b981' // red-500 or emerald-500
  const trailColor = isFake ? '#fee2e2' : '#d1fae5' // red-100 or emerald-100
  const isAccent = isFake

  return (
    <div className="flex flex-col gap-5">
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
                <span>Ngưỡng quyết định: 0.50</span>
              </div>
            </div>

            {/* Verdict badge */}
            <Tag
              icon={isFake ? <WarningOutlined /> : <InfoCircleOutlined />}
              color={isFake ? "error" : "success"}
              className="!self-start !px-3 !py-1 !text-sm !font-bold !rounded-full"
            >
              {isFake ? 'TIN GIẢ' : 'TIN THẬT'}
            </Tag>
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
                <p className="m-0 text-sm font-bold text-slate-800 font-mono">unknown-news.com</p>
                <p className="m-0 text-xs text-slate-400">Không tìm thấy trong danh sách nguồn đáng tin</p>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-2 items-end">
            <Tag color="warning" className="!px-3 !py-0.5 !font-semibold !text-xs !rounded-full">
              Nguồn không xác định
            </Tag>
            <Tag color="error" className="!px-3 !py-0.5 !font-semibold !text-xs !rounded-full">
              Độ uy tín thấp
            </Tag>
          </div>
        </div>

        {/* Trust score bar */}
        <div className="mt-4 pt-4 border-t border-slate-100">
          <div className="flex justify-between text-xs text-slate-500 mb-1.5">
            <span>Điểm uy tín nguồn tin</span>
            <span className="font-bold text-red-500">12 / 100</span>
          </div>
          <Progress
            percent={12}
            strokeColor={{ '0%': '#ef4444', '100%': '#fca5a5' }}
            trailColor="#fee2e2"
            size={{ height: 8 }}
            showInfo={false}
          />
          <div className="flex justify-between text-[10px] text-slate-300 mt-1">
            <span>Không đáng tin</span>
            <span>Đáng tin hoàn toàn</span>
          </div>
        </div>
      </ResultCard>

      {/* Card 3 — LIME Keywords */}
      <ResultCard title="Từ khóa đáng ngờ & Giải thích LIME" icon={<ExclamationCircleOutlined />}>
        {/* Highlighted text */}
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 mb-4">
          <HighlightedText
            text={data.crawled_text || data.crawled_title || 'Không có nội dung'}
            keywords={SUSPICIOUS_KEYWORDS}
          />
        </div>

        {/* LIME Scores */}
        <div className="mb-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Điểm ảnh hưởng LIME (tăng dần)
          </p>
          <div className="flex flex-col gap-2">
            {LIME_SCORES.map(({ keyword, score }) => (
              <div key={keyword} className="flex items-center gap-3">
                <span className="text-xs text-slate-600 w-40 shrink-0 font-medium">"{keyword}"</span>
                <Progress
                  percent={Math.round(score * 100)}
                  strokeColor="#ef4444"
                  trailColor="#fee2e2"
                  size="small"
                  showInfo={false}
                  className="flex-1"
                />
                <span className="text-xs font-bold text-red-500 w-8 text-right shrink-0">
                  {(score * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Keyword pills */}
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Từ khóa nổi bật
          </p>
          <div className="flex flex-wrap gap-2">
            {SUSPICIOUS_KEYWORDS.map((kw) => (
              <Tag
                key={kw}
                className="!px-3 !py-1 !rounded-full !text-xs !font-semibold !bg-red-50 !text-red-700 !border-red-200"
              >
                🚨 {kw}
              </Tag>
            ))}
          </div>
        </div>
      </ResultCard>
    </div>
  )
}
