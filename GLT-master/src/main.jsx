import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import './index.css'
import App from './App.jsx'
import MyHomepageRes from './pages/MyHomepageRes.jsx';
import ElencoCantieri from './pages/ElencoCantieri.jsx';
import ElencoInterventi from './pages/ElencoInterventi.jsx';
import MyHomepageCapo from './pages/MyHomepageCapo.jsx';
import MessaggioSviluppo from './pages/MessaggioSviluppo.jsx';

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
  },
  {
    path: '/MyHomepageRes',
    element: <MyHomepageRes />,
  },
  {
    path: '/ElencoCantieri',
    element: <ElencoCantieri />,
  },
  {
    path: '/ElencoInterventi',
    element: <ElencoInterventi />,
  },
  {
    path: '/MyHomepageCapo',
    element: <MyHomepageCapo />,
  },
  {
    path: '/MessaggioSviluppo',
    element: <MessaggioSviluppo />,
  },
])

createRoot(document.getElementById('root')).render(
  <StrictMode>
   
      <RouterProvider router = {router} />
 
  </StrictMode>,
)
