import { createBrowserRouter, Navigate } from 'react-router-dom'
import MainLayout from '../layouts/MainLayout'
import PredictNews from '../pages/PredictNews'
import ReportNews from '../pages/ReportNews'
import Home from '../pages/Home'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: 'phan_tich',
        element: <PredictNews />,
      },
      {
        path: 'bao_cao',
        element: <ReportNews />,
      },
      {
        path: '*',
        element: <Navigate to="/phan_tich" replace />,
      }
    ],
  },
])
