'use client'

import styled from 'styled-components'

const COLORS = [
  '#e11d48', '#f472b6', '#fb923c', '#facc15',
  '#84cc16', '#10b981', '#0ea5e9', '#3b82f6',
  '#8b5cf6', '#a78bfa',
]

export interface ColourPickerProps {
  onSelect?: (color: string) => void
}

export function ColourPicker({ onSelect }: ColourPickerProps) {
  return (
    <StyledWrapper>
      <div className="body">
        <div className="comic-panel">
          <div className="container-items">
            {COLORS.map((color) => (
              <button
                key={color}
                className="item-color"
                style={{ '--color': color } as React.CSSProperties}
                data-color={color}
                aria-label={`Renk seç: ${color}`}
                onClick={() => onSelect?.(color)}
              />
            ))}
          </div>
        </div>
      </div>
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div`
  .body {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    height: 100%;
    background-color: var(--color-bg-sunken);
    font-family: var(--font-display), sans-serif;
    overflow: hidden;
  }

  .comic-panel {
    background: #ffffff;
    border: 4px solid #000;
    padding: 1.2rem;
    border-radius: 8px;
    box-shadow: 4px 4px 0px rgba(0, 0, 0, 1);
  }

  .container-items {
    display: flex;
    transform-style: preserve-3d;
    transform: perspective(1000px);
  }

  .item-color {
    position: relative;
    flex-shrink: 0;
    width: 40px;
    height: 48px;
    border: none;
    outline: none;
    margin: -4px;
    background-color: transparent;
    transition: 300ms ease-out;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .item-color::after {
    position: absolute;
    content: "";
    inset: 0;
    width: 40px;
    height: 40px;
    background-color: var(--color);
    border-radius: 6px;
    border: 3px solid #000;
    box-shadow: 4px 4px 0 0 #000;
    pointer-events: none;
    transition: 300ms cubic-bezier(0.175, 0.885, 0.32, 1.275);
  }

  .item-color::before {
    position: absolute;
    content: attr(data-color);
    left: 50%;
    bottom: 60px;
    font-size: 16px;
    letter-spacing: 1px;
    line-height: 1;
    padding: 6px 10px;
    background-color: #fef3c7;
    color: #000;
    border: 3px solid #000;
    border-radius: 6px;
    pointer-events: none;
    opacity: 0;
    visibility: hidden;
    transform-origin: bottom center;
    transition:
      all 300ms cubic-bezier(0.175, 0.885, 0.32, 1.275),
      opacity 300ms ease-out,
      visibility 300ms ease-out;
    transform: translateX(-50%) scale(0.5) translateY(10px);
    white-space: nowrap;
  }

  .item-color:hover {
    transform: scale(1.5) translateY(-5px);
    z-index: 99999;
  }

  .item-color:hover::before {
    opacity: 1;
    visibility: visible;
    transform: translateX(-50%) scale(1) translateY(0);
  }

  .item-color:active::after {
    transform: translate(2px, 2px);
    box-shadow: 2px 2px 0 0 #000;
  }

  .item-color:focus::before {
    content: "COPIED!";
    opacity: 1;
    visibility: visible;
    background-color: #a7f3d0;
    transform: translateX(-50%) scale(1) translateY(0);
  }

  .item-color:hover + * {
    transform: scale(1.3) translateY(-3px);
    z-index: 9999;
  }

  .item-color:hover + * + * {
    transform: scale(1.15);
    z-index: 999;
  }

  .item-color:has(+ *:hover) {
    transform: scale(1.3) translateY(-3px);
    z-index: 9999;
  }

  .item-color:has(+ * + *:hover) {
    transform: scale(1.15);
    z-index: 999;
  }
`
