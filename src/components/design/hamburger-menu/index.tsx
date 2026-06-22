'use client'

import { useId } from 'react'
import styled from 'styled-components'

export interface HamburgerMenuProps {
  isOpen: boolean
  onToggle: () => void
  'aria-label'?: string
}

export function HamburgerMenu({
  isOpen,
  onToggle,
  'aria-label': ariaLabel = 'Menüyü aç/kapat',
}: HamburgerMenuProps) {
  const checkboxId = useId()

  return (
    <StyledWrapper>
      <div>
        <input
          id={checkboxId}
          className="hamburger-checkbox"
          type="checkbox"
          checked={isOpen}
          onChange={onToggle}
          aria-label={ariaLabel}
        />
        <label className="toggle" htmlFor={checkboxId}>
          <div id="bar1" className="bars" />
          <div id="bar2" className="bars" />
          <div id="bar3" className="bars" />
        </label>
      </div>
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div`
  .hamburger-checkbox {
    display: none;
  }

  .toggle {
    position: relative;
    width: 40px;
    height: 40px;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    transition-duration: .3s;
  }

  .bars {
    width: 100%;
    height: 4px;
    background-color: var(--color-text-inverse);
    border-radius: 5px;
    transition-duration: .3s;
  }

  .hamburger-checkbox:checked + .toggle #bar2 {
    transform: translateY(14px) rotate(60deg);
    margin-left: 0;
    transform-origin: right;
    transition-duration: .3s;
    z-index: 2;
  }

  .hamburger-checkbox:checked + .toggle #bar1 {
    transform: translateY(28px) rotate(-60deg);
    transition-duration: .3s;
    transform-origin: left;
    z-index: 1;
  }

  .hamburger-checkbox:checked + .toggle {
    transform: rotate(-90deg);
  }
`
