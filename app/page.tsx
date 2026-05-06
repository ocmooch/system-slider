'use client'

import { AppStateProvider, useAppState } from './state/AppStateProvider'
import InputFlow from './components/InputFlow'
import SliderView from './components/SliderView'

function App() {
  const { ui } = useAppState()
  return ui.appPhase === 'slider' ? <SliderView /> : <InputFlow />
}

export default function Home() {
  return (
    <AppStateProvider>
      <App />
    </AppStateProvider>
  )
}
