import { MAX_FRAMING_HISTORY } from '@/app/constants'
import type { AppState, Action, InputState, SpectrumState, UIState } from './types'

export const initialInputState: InputState = {
  phase: 'idle',
  raw: '',
  corrected: '',
  suggestions: [],
  error: null,
}

export const initialSpectrumState: SpectrumState = {
  system: '',
  axis: '',
  anchorPosition: 1,
  isExtreme: false,
  framing: null,
  reframeSuggestions: [],
  sortOptions: [],
  activeSort: null,
}

export const initialUIState: UIState = {
  appPhase: 'input',
  activeIndex: 0,
  factsVisible: false,
  menuOpen: false,
  menuView: 'actions',
  transition: 'idle',
}

export const initialState: AppState = {
  input: initialInputState,
  spectrum: initialSpectrumState,
  entries: [],
  framingHistory: [],
  ui: initialUIState,
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_APP_PHASE':
      return { ...state, ui: { ...state.ui, appPhase: action.phase } }

    case 'SET_INPUT_STATE':
      return { ...state, input: { ...state.input, ...action.patch } }

    case 'SET_SPECTRUM':
      return {
        ...state,
        spectrum: action.spectrum,
        entries: action.entries,
        ui: {
          ...state.ui,
          activeIndex: action.spectrum.anchorPosition - 1,
          factsVisible: false,
          menuOpen: false,
          menuView: 'actions',
        },
      }

    case 'SET_ACTIVE_INDEX':
      return { ...state, ui: { ...state.ui, activeIndex: action.index } }

    case 'SET_ENTRY_IMAGE':
      return {
        ...state,
        entries: state.entries.map(e =>
          e.id === action.id
            ? { ...e, imageUrl: action.url, imageState: action.state }
            : e
        ),
      }

    case 'SET_ENTRY_FACTS_LOADING':
      return {
        ...state,
        entries: state.entries.map(e =>
          e.id === action.id ? { ...e, factsState: 'loading' as const } : e
        ),
      }

    case 'SET_ENTRY_FACTS':
      return {
        ...state,
        entries: state.entries.map(e =>
          e.id === action.id
            ? { ...e, facts: action.facts, factsState: 'loaded' as const }
            : e
        ),
      }

    case 'SET_FACTS_VISIBLE':
      return { ...state, ui: { ...state.ui, factsVisible: action.visible } }

    case 'SET_MENU_OPEN':
      return {
        ...state,
        ui: {
          ...state.ui,
          menuOpen: action.open,
          menuView: action.open ? state.ui.menuView : 'actions',
        },
      }

    case 'SET_MENU_VIEW':
      return { ...state, ui: { ...state.ui, menuView: action.view } }

    case 'ADD_FRAMING': {
      const next = [action.framing, ...state.framingHistory].slice(0, MAX_FRAMING_HISTORY)
      return { ...state, framingHistory: next }
    }

    case 'APPLY_SORT': {
      const { sortOption } = action
      const currentEntry = state.entries[state.ui.activeIndex]
      const orderSet = new Set(sortOption.entry_order)
      const ordered = sortOption.entry_order
        .map(id => state.entries.find(e => e.id === id))
        .filter((e): e is typeof state.entries[0] => e !== undefined)
      const remainder = state.entries.filter(e => !orderSet.has(e.id))
      const reordered = [...ordered, ...remainder]
      const anchorIdx = reordered.findIndex(e => e.is_anchor)
      const activeIdx = currentEntry ? reordered.findIndex(e => e.id === currentEntry.id) : 0
      return {
        ...state,
        entries: reordered,
        spectrum: {
          ...state.spectrum,
          anchorPosition: anchorIdx >= 0 ? anchorIdx + 1 : state.spectrum.anchorPosition,
          activeSort: sortOption,
        },
        ui: {
          ...state.ui,
          activeIndex: Math.max(0, activeIdx),
          factsVisible: false,
          menuOpen: false,
          menuView: 'actions',
        },
      }
    }

    case 'CLEAR_SORT': {
      const currentEntry = state.entries[state.ui.activeIndex]
      const restored = [...state.entries].sort((a, b) => a.position - b.position)
      const anchor = restored.find(e => e.is_anchor)
      const activeIdx = currentEntry ? restored.findIndex(e => e.id === currentEntry.id) : 0
      return {
        ...state,
        entries: restored,
        spectrum: {
          ...state.spectrum,
          anchorPosition: anchor ? anchor.position : state.spectrum.anchorPosition,
          activeSort: null,
        },
        ui: {
          ...state.ui,
          activeIndex: Math.max(0, activeIdx),
          factsVisible: false,
        },
      }
    }

    case 'SET_TRANSITION':
      return { ...state, ui: { ...state.ui, transition: action.phase } }

    case 'RESET':
      return initialState

    default:
      return state
  }
}
