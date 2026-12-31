import '@fontsource-variable/inter-tight'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './App'
import { baseOf, keepIcon, modernAddress } from './address'
import { createStore } from './store'
import './styles.css'

const here: string = import.meta.url, base = import.meta.env.DEV ? '/' : baseOf(here), moved = modernAddress(location.hash, base)
keepIcon()
if (moved) history.replaceState(null, '', moved)

createRoot(document.getElementById('root')!).render(
  <StrictMode><BrowserRouter basename={base}><App store={createStore(window.SHOP_MODE)} /></BrowserRouter></StrictMode>
)
