interface CircularGaugeProps {
  percent: number // 0–100 (tỉ lệ phần trăm áp đảo)
  isFake: boolean // nhãn phân loại từ server
  size?: number
}

export default function CircularGauge({ percent, isFake, size = 140 }: CircularGaugeProps) {
  const radius = 52
  const cx = size / 2
  const cy = size / 2
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (percent / 100) * circumference

  // Color and text based on server result
  const getColor = () => {
    if (isFake) {
      if (percent >= 75) return { stroke: '#ef4444', text: '#ef4444', label: 'TIN GIẢ' }
      return { stroke: '#f97316', text: '#f97316', label: 'CÓ THỂ LÀ TIN GIẢ' }
    } else {
      if (percent >= 75) return { stroke: '#10b981', text: '#10b981', label: 'TIN THẬT' }
      return { stroke: '#3b82f6', text: '#3b82f6', label: 'CÓ THỂ LÀ TIN THẬT' }
    }
  }

  const color = getColor()

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          fill="none"
          aria-label={`Xác suất tin giả: ${percent}%`}
        >
          {/* Track */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke="#f1f5f9"
            strokeWidth="12"
            fill="none"
          />
          {/* Progress */}
          <circle
            className="gauge-ring"
            cx={cx}
            cy={cy}
            r={radius}
            stroke={color.stroke}
            strokeWidth="12"
            fill="none"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            style={{ transition: 'stroke-dashoffset 1s ease-in-out, stroke 0.5s ease' }}
          />
        </svg>
        {/* Center label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="text-3xl font-extrabold leading-none"
            style={{ color: color.text }}
          >
            {percent}%
          </span>
          <span
            className="text-[10px] font-bold tracking-widest mt-0.5"
            style={{ color: color.text }}
          >
            {color.label}
          </span>
        </div>
      </div>
    </div>
  )
}
