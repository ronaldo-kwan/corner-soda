import '@fontsource-variable/inter-tight'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { App } from './App'
import { createStore } from './store'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><HashRouter><App store={createStore(window.SHOP_MODE)} /></HashRouter></StrictMode>
)
