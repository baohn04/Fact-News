import { Button } from 'antd'
import { useNavigate } from 'react-router-dom'
import {
  SafetyCertificateOutlined,
  ThunderboltOutlined,
  GlobalOutlined,
  FileSearchOutlined,
} from '@ant-design/icons'

export default function Home() {
  const navigate = useNavigate()

  const features = [
    {
      icon: <GlobalOutlined className="text-3xl text-blue-500" />,
      title: 'Hỗ trợ đa ngôn ngữ',
      description: 'Phân tích tin tức bằng cả tiếng Việt (PhoBERT) và tiếng Anh (BERT) với độ chính xác cao.',
    },
    {
      icon: <FileSearchOutlined className="text-3xl text-green-500" />,
      title: 'Giải thích AI minh bạch',
      description: 'Không chỉ đưa ra kết quả, hệ thống còn chỉ rõ những từ khóa nào khiến bài báo bị nghi ngờ là tin giả.',
    },
    {
      icon: <SafetyCertificateOutlined className="text-3xl text-purple-500" />,
      title: 'Đáng tin cậy & Nhanh chóng',
      description: 'Kết hợp nhiều mô hình học máy tiên tiến để đưa ra nhận định chỉ trong vài giây.',
    },
  ]

  return (
    <main className="w-full flex-grow flex flex-col bg-white">
      {/* Hero Section */}
      <section className="relative px-6 py-24 sm:py-32 lg:px-8 flex flex-col items-center text-center bg-gradient-to-b from-slate-50 to-white overflow-hidden">
        {/* Decorative background elements */}
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(45rem_50rem_at_top,theme(colors.blue.100),white)] opacity-50" />
        <div className="absolute inset-y-0 right-1/2 -z-10 mr-16 w-[200%] origin-bottom-left skew-x-[-30deg] bg-white shadow-xl shadow-blue-600/10 ring-1 ring-blue-50 sm:mr-28 lg:mr-0 xl:mr-16 xl:origin-center" />

        <h1 className="max-w-4xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl mb-6">
          Hệ thống phát hiện <span className="text-blue-600">tin giả</span> tự động sử dụng phương pháp xử lý ngôn ngữ tự nhiên (NLP)
        </h1>

        <p className="max-w-2xl text-lg leading-8 text-slate-600 mb-10">
          Công cụ hỗ trợ đánh giá độ tin cậy của thông tin trên Internet. Nhập nội dung hoặc đường dẫn bài báo phân tích và đưa ra cảnh báo ngay lập tức (Hệ thống hiện tại chỉ đưa ra kết quả tốt với các bài báo thuộc chủ đề chính trị, thế giới (tiếng Anh) và chủ đề y tế, sức khỏe (tiếng Việt)).
        </p>

        <div className="flex items-center gap-4">
          <Button
            type="primary"
            size="large"
            icon={<ThunderboltOutlined />}
            onClick={() => navigate('/phan_tich')}
            className="h-14 px-8 text-lg font-semibold rounded-2xl shadow-blue-500/30 shadow-lg"
          >
            Bắt đầu phân tích
          </Button>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-16">
            {features.map((feature, index) => (
              <div key={index} className="flex flex-col items-center text-center p-6 rounded-3xl hover:bg-slate-50 transition-colors duration-300">
                <div className="w-16 h-16 rounded-full bg-white shadow-sm border border-slate-100 flex items-center justify-center mb-6">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-3">{feature.title}</h3>
                <p className="text-slate-500 leading-relaxed m-0">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
