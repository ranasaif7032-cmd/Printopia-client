import { useRef, useState, useEffect, useCallback } from 'react'
import { LeftOutlined, RightOutlined } from '@ant-design/icons'

/**
 * Shared single-row horizontal carousel supporting:
 * - Left / Right navigation buttons
 * - Mouse click-and-drag scrolling (suppressing accidental clicks while dragging)
 * - Native touch swipe on mobile devices
 */
const HorizontalCarousel = ({
  children,
  scrollStep = 340,
  ariaLabel = 'Horizontal item carousel',
  trackClassName = '',
}) => {
  const trackRef = useRef(null)
  const dragStateRef = useRef({ active: false, startX: 0, startScrollLeft: 0, moved: false })
  const [isDragging, setIsDragging] = useState(false)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const updateScrollButtons = useCallback(() => {
    const el = trackRef.current
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    setCanScrollLeft(scrollLeft > 4)
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4)
  }, [])

  useEffect(() => {
    const el = trackRef.current
    if (!el) return undefined

    updateScrollButtons()

    let resizeObserver = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => updateScrollButtons())
      resizeObserver.observe(el)
    }
    window.addEventListener('resize', updateScrollButtons)

    return () => {
      if (resizeObserver) resizeObserver.disconnect()
      window.removeEventListener('resize', updateScrollButtons)
    }
  }, [updateScrollButtons, children])

  const handleScrollBy = (direction) => {
    const el = trackRef.current
    if (!el) return
    el.scrollBy({
      left: direction * scrollStep,
      behavior: 'smooth',
    })
  }

  const handleMouseDown = (e) => {
    if (e.button !== 0) return
    const el = trackRef.current
    if (!el) return
    dragStateRef.current = {
      active: true,
      startX: e.pageX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    }
    setIsDragging(true)
  }

  const handleMouseMove = (e) => {
    const drag = dragStateRef.current
    if (!drag.active) return
    const el = trackRef.current
    if (!el) return

    const deltaX = e.pageX - drag.startX
    if (Math.abs(deltaX) > 6) {
      drag.moved = true
    }
    if (drag.moved) {
      e.preventDefault()
      el.scrollLeft = drag.startScrollLeft - deltaX
    }
  }

  const stopDragging = () => {
    if (!dragStateRef.current.active) return
    dragStateRef.current.active = false
    setIsDragging(false)
  }

  const handleClickCapture = (e) => {
    if (dragStateRef.current.moved) {
      e.preventDefault()
      e.stopPropagation()
      dragStateRef.current.moved = false
    }
  }

  return (
    <div className="hcarousel-wrapper" role="region" aria-label={ariaLabel}>
      <button
        type="button"
        aria-label="Scroll left"
        className={`hcarousel-arrow prev ${!canScrollLeft ? 'is-muted' : ''}`}
        onClick={() => handleScrollBy(-1)}
        disabled={!canScrollLeft}
      >
        <LeftOutlined />
      </button>

      <div
        ref={trackRef}
        className={`hcarousel-track ${isDragging ? 'is-dragging' : ''} ${trackClassName}`.trim()}
        onScroll={updateScrollButtons}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopDragging}
        onMouseLeave={stopDragging}
        onClickCapture={handleClickCapture}
      >
        {children}
      </div>

      <button
        type="button"
        aria-label="Scroll right"
        className={`hcarousel-arrow next ${!canScrollRight ? 'is-muted' : ''}`}
        onClick={() => handleScrollBy(1)}
        disabled={!canScrollRight}
      >
        <RightOutlined />
      </button>
    </div>
  )
}

export default HorizontalCarousel
