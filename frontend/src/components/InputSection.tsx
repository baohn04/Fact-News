import { useState } from 'react'
import { Button, Input, message } from 'antd'
import {
  FileTextOutlined,
  LinkOutlined,
  SearchOutlined,
  LoadingOutlined,
} from '@ant-design/icons'

const { TextArea } = Input

interface InputSectionProps {
  onAnalyze: (payload: { title?: string; content?: string; url?: string }) => void
  loading: boolean
}

export default function InputSection({ onAnalyze, loading }: InputSectionProps) {
  const [activeTab, setActiveTab] = useState<'text' | 'url'>('text')
  const [titleValue, setTitleValue] = useState('')
  const [textValue, setTextValue] = useState('')
  const [urlValue, setUrlValue] = useState('')

  const handleAnalyze = () => {
    if (activeTab === 'text') {
      if (!titleValue.trim()) {
        message.warning('Vui lòng nhập tiêu đề bài báo!')
        return
      }
      if (!textValue.trim()) {
        message.warning('Vui lòng nhập nội dung bài báo!')
        return
      }
      onAnalyze({ title: titleValue, content: textValue })
    } else {
      if (!urlValue.trim()) {
        message.warning('Vui lòng nhập URL bài báo!')
        return
      }
      onAnalyze({ url: urlValue })
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden h-full flex flex-col">
      {/* Card Header */}
      <div className="px-6 pt-6 pb-4 border-b border-slate-100">
        <h2 className="text-base font-semibold text-slate-800 m-0">
          Nhập dữ liệu phân tích
        </h2>
        <p className="text-sm text-slate-500 m-0 mt-0.5">
          Nhập văn bản hoặc URL để kiểm tra tính xác thực
        </p>
      </div>

      {/* Tabs */}
      <div className="px-6 pt-4 flex-1 flex flex-col">
        <div className="flex gap-1 border-b border-slate-200 mb-5">
          <button
            id="tab-text"
            onClick={() => setActiveTab('text')}
            className={`tab-btn flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${activeTab === 'text'
              ? 'active text-blue-600 bg-blue-50/60'
              : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}
          >
            <FileTextOutlined />
            Nhập văn bản
          </button>
          <button
            id="tab-url"
            onClick={() => setActiveTab('url')}
            className={`tab-btn flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${activeTab === 'url'
              ? 'active text-blue-600 bg-blue-50/60'
              : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}
          >
            <LinkOutlined />
            Dán URL
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'text' ? (
          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="input-title" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">
                Tiêu đề bài báo
              </label>
              <Input
                id="input-title"
                value={titleValue}
                onChange={(e) => setTitleValue(e.target.value)}
                placeholder="Nhập tiêu đề bài báo..."
                size="large"
                className="!rounded-xl !border-slate-200 hover:!border-blue-400 focus:!border-blue-500"
              />
            </div>
            <div>
              <label htmlFor="input-text" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">
                Nội dung bài báo
              </label>
              <TextArea
                id="input-text"
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder="Nhập nội dung bài báo vào đây..."
                rows={7}
                className="!rounded-xl !text-sm !text-slate-700 !border-slate-200 !resize-none hover:!border-blue-400 focus:!border-blue-500"
                showCount
                maxLength={3000}
              />
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col justify-center">
            <div>
              <label htmlFor="input-url" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">
                Đường dẫn bài báo
              </label>
              <Input
                id="input-url"
                value={urlValue}
                onChange={(e) => setUrlValue(e.target.value)}
                prefix={<LinkOutlined className="text-slate-400" />}
                placeholder="https://example.com/bai-bao"
                size="large"
                className="!rounded-xl !border-slate-200 hover:!border-blue-400"
              />
            </div>
          </div>
        )}
      </div>

      {/* Action */}
      <div className="px-6 pb-6 pt-4 flex items-center justify-center mt-auto">
        <Button
          id="btn-analyze"
          type="primary"
          size="large"
          icon={loading ? <LoadingOutlined /> : <SearchOutlined />}
          loading={loading}
          onClick={handleAnalyze}
          className="!rounded-xl !px-7 !font-semibold !text-sm transition-all duration-200"
        >
          {loading ? 'Đang phân tích...' : 'Phân Tích'}
        </Button>
      </div>
    </div>
  )
}