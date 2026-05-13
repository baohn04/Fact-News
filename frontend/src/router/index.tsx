import { createBrowserRouter, Navigate } from 'react-router-dom'
import MainLayout from '../layouts/MainLayout'
import PredictNews from '../pages/PredictNews'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      {
        index: true,
        element: <Navigate to="/predict" replace />,
      },
      {
        path: 'predict',
        element: <PredictNews />,
      },
      {
        path: '*',
        element: <Navigate to="/predict" replace />,
      }
    ],
  },
])
