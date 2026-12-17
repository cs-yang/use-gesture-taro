import type { ReactNode } from 'react'
import { createContext, useContext, useMemo, useRef, useState } from 'react'

/**
 * Unified, use-gesture-style drag event passed to axis drag controllers.
 * `first` / `last` mark the start / end of a drag, `movement` is the offset
 * (px) along the locked axis.
 */
export interface DragState {
  first: boolean
  last: boolean
  movement: number
  direction: number
  velocity: number
  canceled: boolean
}

export type DragHandler = (state: DragState) => void

/** Full drag-handler contract returned by drag gesture hooks and accepted by controllers. */
export interface DragHandlers {
  /** Gate checked before an axis can be locked for this drag. */
  canDrag: (offset: number) => boolean
  onDrag: DragHandler
}

export interface DragController extends DragHandlers {
  isDragging: boolean
}

export type HorizontalDragHandlers = DragHandlers
export type VerticalDragHandlers = DragHandlers
export type HorizontalDragController = DragController
export type VerticalDragController = DragController

const HorizontalDragContext = createContext<DragController | null>(null)
const VerticalDragContext = createContext<DragController | null>(null)

function useDragController(handlers: Partial<DragHandlers>): DragController {
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers
  const [isDragging, setIsDragging] = useState(false)

  return useMemo<DragController>(
    () => ({
      isDragging,
      canDrag(offset) {
        return handlersRef.current.canDrag ? handlersRef.current.canDrag(offset) : true
      },
      onDrag(state) {
        if (state.first) setIsDragging(true)
        handlersRef.current.onDrag?.(state)
        if (state.last) setIsDragging(false)
      }
    }),
    [isDragging]
  )
}

/** Builds a horizontal drag controller and owns its dragging state. */
export function useHorizontalDragController(handlers: Partial<DragHandlers>) {
  return useDragController(handlers)
}

/** Builds a vertical drag controller and owns its dragging state. */
export function useVerticalDragController(handlers: Partial<DragHandlers>) {
  return useDragController(handlers)
}

export interface DragProviderProps extends Partial<DragHandlers> {
  children: ReactNode
}

export type HorizontalDragProviderProps = DragProviderProps
export type VerticalDragProviderProps = DragProviderProps

/** Provides a self-contained horizontal drag controller to descendants. */
export function HorizontalDragProvider({ canDrag, onDrag, children }: DragProviderProps) {
  const controller = useHorizontalDragController({ canDrag, onDrag })
  return (
    <HorizontalDragContext.Provider value={controller}>{children}</HorizontalDragContext.Provider>
  )
}

/** Provides a self-contained vertical drag controller to descendants. */
export function VerticalDragProvider({ canDrag, onDrag, children }: DragProviderProps) {
  const controller = useVerticalDragController({ canDrag, onDrag })
  return <VerticalDragContext.Provider value={controller}>{children}</VerticalDragContext.Provider>
}

/** Reads the nearest horizontal drag controller provided by an ancestor. */
export function useHorizontalDrag() {
  return useContext(HorizontalDragContext)
}

/** Reads the nearest vertical drag controller provided by an ancestor. */
export function useVerticalDrag() {
  return useContext(VerticalDragContext)
}
