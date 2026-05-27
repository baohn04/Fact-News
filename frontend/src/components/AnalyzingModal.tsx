import { useEffect, useState } from 'react'
import { Progress } from 'antd'
import { RobotOutlined } from '@ant-design/icons'

interface AnalyzingModalProps {
  open: boolean
}

export default function AnalyzingModal({ open }: AnalyzingModalProps) {
  const [displayPercent, setDisplayPercent] = useState(0)
  const [internalOpen, setInternalOpen] = useState(false)

  // Xử lý hiệu ứng loading
  useEffect(() => {
    let progressInterval: ReturnType<typeof setInterval>;

    if (open) {
      setInternalOpen(true)
      setDisplayPercent(0)

      const totalDuration = 30000;
      const intervalTime = 100;
      const steps = totalDuration / intervalTime;
      const incrementPerStep = 90 / steps;

      progressInterval = setInterval(() => {
        setDisplayPercent(prev => {
          const next = prev + incrementPerStep;
          return next > 90 ? 90 : next;
        })
      }, intervalTime);
    } else {
      if (internalOpen) {
        setDisplayPercent(100)
        setTimeout(() => {
          setInternalOpen(false)
        }, 600)
      }
    }

    return () => {
      if (progressInterval) clearInterval(progressInterval);
    }
  }, [open, internalOpen])

  if (!internalOpen) return null

  // Màu thanh progress thay đổi theo tiến độ
  const progressColor =
    displayPercent < 40
      ? '#3b82f6'
      : displayPercent < 80
        ? '#8b5cf6'
        : '#10b981'

  return (
    <>
      {/* Overlay backdrop */}
      <div
        className="fixed inset-0 z-50 flex items-center justify-center"
        style={{ background: 'rgba(15, 23, 42, 0.55)', backdropFilter: 'blur(4px)' }}
      >
        {/* Modal card */}
        <div
          className="bg-white rounded-3xl shadow-2xl px-10 py-10 flex flex-col items-center gap-6"
          style={{
            width: 400,
            maxWidth: '90vw',
            boxShadow: '0 32px 64px -12px rgba(0,0,0,0.3)',
          }}
        >
          {/* Spinning AI icon */}
          <div className="relative flex items-center justify-center">
            {/* Outer rotating ring */}
            <div
              className="absolute w-24 h-24 rounded-full border-4 border-transparent"
              style={{
                borderTopColor: progressColor,
                borderRightColor: `${progressColor}55`,
                animation: 'spin 1.2s linear infinite',
                transition: 'border-color 0.6s ease',
              }}
            />
            {/* Inner circle */}
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center text-2xl transition-all duration-500"
              style={{ background: `${progressColor}18`, color: progressColor }}
            >
              <RobotOutlined />
            </div>
          </div>

          {/* Title */}
          <div className="text-center">
            <h3 className="text-lg font-bold text-slate-800 m-0 leading-tight">
              Đang phân tích bài báo
            </h3>
            <p className="text-xs text-slate-400 mt-1 m-0">
              Vui lòng chờ trong giây lát...
            </p>
          </div>

          {/* Progress bar */}
          <div className="w-full">
            <Progress
              percent={Math.round(displayPercent)}
              strokeColor={progressColor}
              trailColor="#f1f5f9"
              strokeLinecap="round"
              size={{ height: 10 }}
              format={(p) => (
                <span className="text-xs font-bold" style={{ color: progressColor }}>
                  {p}%
                </span>
              )}
            />
          </div>

          {/* Footer note */}
          <p className="text-[11px] text-slate-400 m-0 text-center">
            Thời gian xử lý: <strong>~15 - 30 giây</strong>
          </p>
        </div>
      </div>

      {/* Keyframes */}
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </>
  )
}
