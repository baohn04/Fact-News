import { ConfigProvider } from 'antd'
import viVN from 'antd/locale/vi_VN'
import { RouterProvider } from 'react-router-dom'
import { router } from './router'

const antTheme = {
  token: {
    colorPrimary: '#3b82f6',
    borderRadius: 10,
    fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
  },
}

function App() {
  return (
    <ConfigProvider locale={viVN} theme={antTheme}>
      <RouterProvider router={router} />
    </ConfigProvider>
  )
}

export default App
