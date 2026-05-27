import { useEffect, useState } from 'react'
import { Table, Tag, Button, Popconfirm, Empty, Tooltip, Modal } from 'antd'
import { DeleteOutlined, ClearOutlined, ReloadOutlined, EyeOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import type { AnalyzeResponse } from '../../hooks/useAnalyzeNews'

interface PredictionRecord extends AnalyzeResponse {
  id: number
  timestamp: string
}

const baseUrl = import.meta.env.VITE_API_URL;

export default function ReportNews() {
  const [records, setRecords] = useState<PredictionRecord[]>([])
  const [detailRecord, setDetailRecord] = useState<PredictionRecord | null>(null)
  const [loading, setLoading] = useState(false)

  // Đọc dữ liệu từ database ảo qua API backend
  const loadRecords = async () => {
    setLoading(true)
    try {
      const response = await fetch(`${baseUrl}/history`)
      if (response.ok) {
        const data = await response.json()
        setRecords(data)
      } else {
        setRecords([])
      }
    } catch (error) {
      console.error('Lỗi khi tải lịch sử:', error)
      setRecords([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRecords()
  }, [])

  // Xóa 1 bản ghi qua API backend
  const handleDelete = async (id: number) => {
    try {
      const response = await fetch(`${baseUrl}/history/${id}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        setRecords(records.filter(r => r.id !== id))
      } else {
        console.error('Không thể xóa bản ghi')
      }
    } catch (error) {
      console.error('Lỗi khi xóa bản ghi:', error)
    }
  }

  // Xóa toàn bộ qua API backend
  const handleClearAll = async () => {
    try {
      const response = await fetch(`${baseUrl}/history`, {
        method: 'DELETE',
      })
      if (response.ok) {
        setRecords([])
      } else {
        console.error('Không thể xóa toàn bộ lịch sử')
      }
    } catch (error) {
      console.error('Lỗi khi xóa lịch sử:', error)
    }
  }

  // Cấu trúc bảng
  const columns: ColumnsType<PredictionRecord> = [
    {
      title: 'STT',
      key: 'index',
      width: 60,
      align: 'center',
      render: (_, __, index) => (
        <span className="text-xs font-semibold text-slate-400">{index + 1}</span>
      ),
    },
    {
      title: 'Thời gian',
      dataIndex: 'timestamp',
      key: 'timestamp',
      width: 160,
      sorter: (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
      defaultSortOrder: 'descend',
      render: (ts: string) => {
        const d = new Date(ts)
        return (
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-slate-700">
              {d.toLocaleDateString('vi-VN')}
            </span>
            <span className="text-[10px] text-slate-400">
              {d.toLocaleTimeString('vi-VN')}
            </span>
          </div>
        )
      },
    },
    {
      title: 'Tin tức',
      dataIndex: 'crawled_title',
      key: 'crawled_title',
      width: 280,
      ellipsis: true,
      render: (title: string) => (
        <Tooltip title={title} placement="topLeft">
          <span className="text-sm font-medium text-slate-800 leading-snug">
            {title || '—'}
          </span>
        </Tooltip>
      ),
    },
    {
      title: 'Ngôn ngữ',
      dataIndex: 'language',
      key: 'language',
      width: 100,
      align: 'center',
      filters: [
        { text: 'Tiếng Việt', value: 'vi' },
        { text: 'English', value: 'en' },
      ],
      onFilter: (value, record) => record.language === value,
      render: (lang: string) => (
        <Tag color={lang === 'vi' ? 'blue' : 'purple'} className="!text-[10px] !font-bold !uppercase">
          {lang === 'vi' ? 'VI' : 'EN'}
        </Tag>
      ),
    },
    {
      title: 'Xác suất',
      key: 'probability',
      width: 120,
      align: 'center',
      sorter: (a, b) => a.fake_probability - b.fake_probability,
      render: (_, record) => {
        const isFake = record.label === 'FAKE'
        const prob = isFake ? record.fake_probability : record.real_probability
        return (
          <span className={`text-sm font-bold ${isFake ? 'text-red-500' : 'text-green-600'}`}>
            {(prob * 100).toFixed(1)}%
          </span>
        )
      },
    },
    {
      title: 'Kết quả',
      dataIndex: 'label',
      key: 'label',
      width: 130,
      align: 'center',
      filters: [
        { text: 'Tin giả', value: 'FAKE' },
        { text: 'Tin thật', value: 'REAL' },
      ],
      onFilter: (value, record) => record.label === value,
      render: (label: 'FAKE' | 'REAL') => {
        const isFake = label === 'FAKE'
        return (
          <Tag
            color={isFake ? 'error' : 'success'}
            className="!px-3 !py-0.5 !font-bold !text-xs !rounded-full"
          >
            {isFake ? '⚠ Tin giả' : '✓ Tin thật'}
          </Tag>
        )
      },
    },
    {
      title: '',
      key: 'action',
      width: 50,
      align: 'center',
      render: (_, record) => (
        <div className="flex items-center justify-center gap-2">
          <Tooltip title="Xem chi tiết">
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined />}
              onClick={() => setDetailRecord(record)}
              className="!text-blue-500 hover:!text-blue-600 bg-blue-50 hover:bg-blue-100"
            />
          </Tooltip>
          <Popconfirm
            title="Xóa bản ghi này?"
            onConfirm={() => handleDelete(record.id)}
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
          >
            <Button
              type="text"
              danger
              size="small"
              icon={<DeleteOutlined />}
              className="!text-red-400 hover:!text-red-500 bg-red-50 hover:bg-red-100"
            />
          </Popconfirm>
        </div>
      ),
    },
  ]

  // Thống kê
  const totalRecords = records.length
  const fakeCount = records.filter(r => r.label === 'FAKE').length
  const realCount = records.filter(r => r.label === 'REAL').length

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full flex-grow">
      {/* Page header */}
      <div className="mb-6 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 m-0">
            Báo cáo dự đoán
          </h2>
          <p className="text-slate-500 text-sm mt-1 m-0">
            Lịch sử các bài báo đã được phân tích bởi hệ thống AI
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            icon={<ReloadOutlined />}
            onClick={loadRecords}
            size="middle"
          >
            Làm mới
          </Button>
          {totalRecords > 0 && (
            <Popconfirm
              title="Xóa toàn bộ lịch sử?"
              description="Hành động này không thể hoàn tác."
              onConfirm={handleClearAll}
              okText="Xóa hết"
              cancelText="Hủy"
              okButtonProps={{ danger: true }}
            >
              <Button danger icon={<ClearOutlined />} size="middle">
                Xóa tất cả
              </Button>
            </Popconfirm>
          )}
        </div>
      </div>

      {/* Stats cards */}
      {totalRecords > 0 && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col items-center">
            <span className="text-2xl font-bold text-slate-800">{totalRecords}</span>
            <span className="text-xs text-slate-500 mt-1">Tổng bài phân tích</span>
          </div>
          <div className="bg-white rounded-2xl border border-red-100 shadow-sm p-4 flex flex-col items-center">
            <span className="text-2xl font-bold text-red-500">{fakeCount}</span>
            <span className="text-xs text-slate-500 mt-1">Tin giả phát hiện</span>
          </div>
          <div className="bg-white rounded-2xl border border-green-100 shadow-sm p-4 flex flex-col items-center">
            <span className="text-2xl font-bold text-green-600">{realCount}</span>
            <span className="text-xs text-slate-500 mt-1">Tin thật xác nhận</span>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <Table
          loading={loading}
          columns={columns}
          dataSource={records}
          rowKey="id"
          pagination={{
            pageSize: 5,
            showTotal: (total) => <span className="text-xs text-slate-500">Tổng {total} bản ghi</span>,
          }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  <div className="flex flex-col items-center gap-2 py-8">
                    <EyeOutlined className="text-3xl text-slate-300" />
                    <p className="text-slate-500 text-sm m-0 font-medium">
                      Chưa có dữ liệu phân tích
                    </p>
                    <p className="text-slate-400 text-xs m-0">
                      Hãy phân tích bài báo để xem kết quả tại đây
                    </p>
                  </div>
                }
              />
            ),
          }}
          scroll={{ x: 900 }}
          size="middle"
          className="report-table"
        />
      </div>

      {/* Modal Detail */}
      <Modal
        title={
          <div className="flex items-center gap-2 text-lg">
            <EyeOutlined className="text-blue-500" />
            <span>Chi tiết phân tích</span>
          </div>
        }
        open={!!detailRecord}
        onCancel={() => setDetailRecord(null)}
        footer={
          <Button onClick={() => setDetailRecord(null)}>Đóng</Button>
        }
        width={750}
        centered
        destroyOnClose
      >
        {detailRecord && (
          <div className="flex flex-col gap-6 mt-4">
            {/* Header info */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex flex-col">
                <span className="text-xs text-slate-500 mb-1">Thời gian phân tích</span>
                <span className="text-sm font-semibold text-slate-800">
                  {new Date(detailRecord.timestamp).toLocaleString('vi-VN')}
                </span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-xs text-slate-500 mb-1">Kết quả</span>
                <Tag
                  color={detailRecord.label === 'FAKE' ? 'error' : 'success'}
                  className="m-0 !px-4 !py-1 !font-bold !text-sm !rounded-full"
                >
                  {detailRecord.label === 'FAKE' ? '⚠ Tin giả' : '✓ Tin thật'}
                  <span className="ml-1 opacity-80">
                    ({((detailRecord.label === 'FAKE' ? detailRecord.fake_probability : detailRecord.real_probability) * 100).toFixed(1)}%)
                  </span>
                </Tag>
              </div>
            </div>

            {/* Title */}
            <div>
              <h4 className="font-bold text-slate-800 m-0 mb-2">Tiêu đề:</h4>
              <p className="text-base text-slate-700 m-0 font-medium">
                {detailRecord.crawled_title || '—'}
              </p>
            </div>

            {/* Content */}
            <div>
              <h4 className="font-bold text-slate-800 m-0 mb-2">Nội dung bài báo:</h4>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 max-h-64 overflow-y-auto">
                <p className="text-sm text-slate-700 m-0 leading-relaxed whitespace-pre-wrap">
                  {detailRecord.crawled_text || '—'}
                </p>
              </div>
            </div>

            {/* Explainability Words */}
            <div>
              <h4 className="font-bold text-slate-800 m-0 mb-2">
                Từ khóa ảnh hưởng (Explainability):
              </h4>
              {detailRecord.explainability?.top_words?.length ? (
                <div className="flex flex-wrap gap-2 p-4 bg-slate-50 rounded-xl border border-slate-200">
                  {detailRecord.explainability.top_words.map((w, idx) => {
                    // Logic màu sắc phụ thuộc vào điểm âm/dương
                    const isPositive = w.score > 0;
                    // Với tin giả: Positive (đỏ - push FAKE), Negative (xanh - push REAL)
                    // Với tin thật: Positive (xanh - push REAL), Negative (đỏ - push FAKE)
                    const isFakeLabel = detailRecord.label === 'FAKE';

                    let tagColor = 'default';
                    if (isFakeLabel) {
                      tagColor = isPositive ? 'error' : 'success';
                    } else {
                      tagColor = isPositive ? 'success' : 'error';
                    }

                    return (
                      <Tag
                        key={idx}
                        color={tagColor}
                        className="m-0 px-3 py-1 text-sm rounded-full"
                      >
                        {w.word} <span className="opacity-70 ml-1">({(w.score * 100).toFixed(1)}%)</span>
                      </Tag>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-slate-500 m-0 italic bg-slate-50 p-4 rounded-xl border border-slate-100">
                  Không có dữ liệu giải thích từ khóa. Hãy đảm bảo tính năng Explainability đang hoạt động.
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </main>
  )
}