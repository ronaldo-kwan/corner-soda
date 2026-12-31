import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { ShopStore } from '../shared/types'
import { App } from '../src/App'
import { createLocalStore } from '../src/store/local'

export function renderApp(path: string, store: ShopStore = createLocalStore(localStorage)) {
  return { store, ...render(<MemoryRouter initialEntries={[path]}><App store={store} /></MemoryRouter>) }
}
