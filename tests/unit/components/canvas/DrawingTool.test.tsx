import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@/test/utils'
import { DrawingTool } from '@/components/canvas/DrawingTool'
import { Canvas } from 'fabric'

// Mock fabric.js
vi.mock('fabric', () => ({
  Canvas: vi.fn(),
  fabric: {
    PencilBrush: vi.fn().mockImplementation(() => ({})),
    CircleBrush: vi.fn().mockImplementation(() => ({})),
    SprayBrush: vi.fn().mockImplementation(() => ({})),
    PatternBrush: vi.fn().mockImplementation(() => ({})),
    Line: vi.fn().mockImplementation(() => ({})),
    Rect: vi.fn().mockImplementation(() => ({})),
    Circle: vi.fn().mockImplementation(() => ({})),
    Path: vi.fn().mockImplementation(() => ({}))
  }
}))

const mockCanvas = {
  isDrawingMode: false,
  freeDrawingBrush: {
    width: 5,
    color: '#000000',
    opacity: 1
  },
  on: vi.fn(),
  off: vi.fn(),
  add: vi.fn(),
  remove: vi.fn(),
  renderAll: vi.fn(),
  getPointer: vi.fn(() => ({ x: 100, y: 100 }))
} as unknown as Canvas

const mockProps = {
  canvas: mockCanvas,
  onPathCreate: vi.fn()
}

describe('DrawingTool', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders drawing tool controls', () => {
    render(<DrawingTool {...mockProps} />)

    expect(screen.getByText('Drawing Tools')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /free draw/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /line/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /rectangle/i })).toBeInTheDocument()
  })

  it('switches between drawing modes', () => {
    render(<DrawingTool {...mockProps} />)

    const lineButton = screen.getByRole('button', { name: /line/i })
    fireEvent.click(lineButton)

    expect(mockCanvas.isDrawingMode).toBe(false) // Line mode disables free drawing
  })

  it('adjusts brush settings', () => {
    render(<DrawingTool {...mockProps} />)

    const brushSizeSlider = screen.getByRole('slider', { name: /brush size/i })
    fireEvent.change(brushSizeSlider, { target: { value: '10' } })

    // Should update canvas brush width
    expect(mockCanvas.freeDrawingBrush?.width).toBe(10)
  })

  it('changes brush color', () => {
    render(<DrawingTool {...mockProps} />)

    const colorPicker = screen.getByRole('button', { name: /color/i })
    fireEvent.click(colorPicker)

    const redColor = screen.getByRole('button', { name: /red/i })
    fireEvent.click(redColor)

    expect(mockCanvas.freeDrawingBrush?.color).toBe('#ff0000')
  })

  it('handles canvas mouse events', () => {
    render(<DrawingTool {...mockProps} />)

    // Simulate mouse down event
    const mouseDownHandler = (mockCanvas.on as any).mock.calls
      .find((call: any[]) => call[0] === 'mouse:down')?.[1]

    if (mouseDownHandler) {
      mouseDownHandler({ e: { clientX: 100, clientY: 100 } })
    }

    expect(mockCanvas.getPointer).toHaveBeenCalled()
  })

  it('creates path objects correctly', async () => {
    render(<DrawingTool {...mockProps} />)

    // Switch to line mode
    const lineButton = screen.getByRole('button', { name: /line/i })
    fireEvent.click(lineButton)

    // Simulate drawing a line
    const mouseDownHandler = (mockCanvas.on as any).mock.calls
      .find((call: any[]) => call[0] === 'mouse:down')?.[1]
    const mouseUpHandler = (mockCanvas.on as any).mock.calls
      .find((call: any[]) => call[0] === 'mouse:up')?.[1]

    if (mouseDownHandler && mouseUpHandler) {
      mouseDownHandler({ e: { clientX: 100, clientY: 100 } })
      mouseUpHandler({ e: { clientX: 200, clientY: 200 } })
    }

    expect(mockCanvas.add).toHaveBeenCalled()
  })

  it('enables eraser mode', () => {
    render(<DrawingTool {...mockProps} />)

    const eraserButton = screen.getByRole('button', { name: /eraser/i })
    fireEvent.click(eraserButton)

    // Should switch to eraser mode
    expect(screen.getByText('Eraser Size')).toBeInTheDocument()
  })

  it('shows brush preview', () => {
    render(<DrawingTool {...mockProps} />)

    const previewToggle = screen.getByRole('checkbox', { name: /show preview/i })
    expect(previewToggle).toBeChecked()

    fireEvent.click(previewToggle)
    expect(previewToggle).not.toBeChecked()
  })

  it('handles undo/redo operations', () => {
    render(<DrawingTool {...mockProps} />)

    const undoButton = screen.getByRole('button', { name: /undo/i })
    const redoButton = screen.getByRole('button', { name: /redo/i })

    // Initially disabled
    expect(undoButton).toBeDisabled()
    expect(redoButton).toBeDisabled()

    // After creating a path, undo should be enabled
    // This would require simulating a complete drawing action
  })

  it('clears all drawings', () => {
    render(<DrawingTool {...mockProps} />)

    const clearButton = screen.getByRole('button', { name: /clear all/i })
    fireEvent.click(clearButton)

    // Should show confirmation dialog
    expect(screen.getByText(/are you sure/i)).toBeInTheDocument()

    const confirmButton = screen.getByRole('button', { name: /confirm/i })
    fireEvent.click(confirmButton)

    // Should clear canvas
    expect(mockCanvas.remove).toHaveBeenCalled()
  })

  it('exports drawing as image', async () => {
    // Mock canvas toDataURL
    mockCanvas.toDataURL = vi.fn(() => 'data:image/png;base64,mock-image-data')

    render(<DrawingTool {...mockProps} />)

    const exportButton = screen.getByRole('button', { name: /export/i })
    fireEvent.click(exportButton)

    await waitFor(() => {
      expect(mockCanvas.toDataURL).toHaveBeenCalled()
    })
  })

  it('handles touch events for mobile', () => {
    render(<DrawingTool {...mockProps} />)

    // Mock touch events
    const touchStart = new TouchEvent('touchstart', {
      touches: [{ clientX: 100, clientY: 100 } as Touch]
    })

    const drawingArea = screen.getByRole('region', { name: /drawing area/i })
    fireEvent(drawingArea, touchStart)

    // Should handle touch events without errors
    expect(drawingArea).toBeInTheDocument()
  })

  it('adjusts opacity settings', () => {
    render(<DrawingTool {...mockProps} />)

    const opacitySlider = screen.getByRole('slider', { name: /opacity/i })
    fireEvent.change(opacitySlider, { target: { value: '0.5' } })

    expect(mockCanvas.freeDrawingBrush?.opacity).toBe(0.5)
  })
})