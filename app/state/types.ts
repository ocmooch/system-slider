import type { Entry, SortOption } from '@/lib/spectrum/types'

// Entry extended with runtime image/facts state
export interface AppEntry extends Entry {
  imageUrl: string | null
  imageState: 'idle' | 'loading' | 'loaded' | 'error'
  factsState: 'idle' | 'loading' | 'loaded'
}

export interface InputState {
  phase: 'idle' | 'validating' | 'corrected' | 'ambiguous' | 'building'
  raw: string
  corrected: string
  suggestions: string[]
  error: string | null
}

export interface SpectrumState {
  system: string
  axis: string
  anchorPosition: number
  isExtreme: boolean
  framing: string | null
  reframeSuggestions: string[]
  sortOptions: SortOption[]
  activeSort: SortOption | null
}

export type UIState = {
  appPhase: 'input' | 'slider'
  activeIndex: number
  factsVisible: boolean
  menuOpen: boolean
  menuView: 'actions' | 'reframe' | 'history' | 'sort'
  transition: 'idle' | 'sorting' | 'fading-out' | 'skeleton' | 'fading-in'
}

export interface AppState {
  input: InputState
  spectrum: SpectrumState
  entries: AppEntry[]
  framingHistory: string[]
  ui: UIState
}

export type Action =
  | { type: 'SET_APP_PHASE'; phase: UIState['appPhase'] }
  | { type: 'SET_INPUT_STATE'; patch: Partial<InputState> }
  | { type: 'SET_SPECTRUM'; spectrum: SpectrumState; entries: AppEntry[] }
  | { type: 'SET_ACTIVE_INDEX'; index: number }
  | { type: 'SET_ENTRY_IMAGE'; id: string; url: string | null; state: AppEntry['imageState'] }
  | { type: 'SET_ENTRY_FACTS_LOADING'; id: string }
  | { type: 'SET_ENTRY_FACTS'; id: string; facts: string }
  | { type: 'SET_FACTS_VISIBLE'; visible: boolean }
  | { type: 'SET_MENU_OPEN'; open: boolean }
  | { type: 'SET_MENU_VIEW'; view: UIState['menuView'] }
  | { type: 'ADD_FRAMING'; framing: string }
  | { type: 'APPLY_SORT'; sortOption: SortOption }
  | { type: 'CLEAR_SORT' }
  | { type: 'SET_TRANSITION'; phase: UIState['transition'] }
  | { type: 'RESET' }
