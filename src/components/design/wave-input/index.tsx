'use client'

import { useId } from 'react'
import styled from 'styled-components'

export interface WaveInputProps {
  value: string
  onChange: (value: string) => void
  label: string
  name?: string
  required?: boolean
  type?: string
}

export function WaveInput({
  value,
  onChange,
  label,
  name,
  required,
  type = 'text',
}: WaveInputProps) {
  const inputId = useId()
  const chars = label.split('').map((char, i) => (
    <span key={i} className="label-char" style={{ '--index': i } as React.CSSProperties}>
      {char}
    </span>
  ))

  return (
    <StyledWrapper>
      <div className="wave-group">
        <input
          id={inputId}
          required={required}
          type={type}
          name={name}
          className="input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <span className="bar" />
        <label className="label" htmlFor={inputId}>{chars}</label>
      </div>
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div`
  .wave-group {
    position: relative;
  }

  .wave-group .input {
    font-size: 16px;
    padding: 10px 10px 10px 5px;
    display: block;
    width: 100%;
    border: none;
    border-bottom: 1px solid var(--color-border);
    background: transparent;
    color: var(--color-text-primary);
  }

  .wave-group .input:focus {
    outline: none;
  }

  .wave-group .label {
    color: var(--color-text-tertiary);
    font-size: 18px;
    font-weight: normal;
    position: absolute;
    pointer-events: none;
    left: 5px;
    top: 10px;
    display: flex;
  }

  .wave-group .label-char {
    transition: 0.2s ease all;
    transition-delay: calc(var(--index) * .05s);
  }

  .wave-group .input:focus ~ label .label-char,
  .wave-group .input:valid ~ label .label-char {
    transform: translateY(-20px);
    font-size: 14px;
    color: var(--color-accent);
  }

  .wave-group .bar {
    position: relative;
    display: block;
    width: 100%;
  }

  .wave-group .bar:before,
  .wave-group .bar:after {
    content: '';
    height: 2px;
    width: 0;
    bottom: 1px;
    position: absolute;
    background: var(--color-accent);
    transition: 0.2s ease all;
    -moz-transition: 0.2s ease all;
    -webkit-transition: 0.2s ease all;
  }

  .wave-group .bar:before {
    left: 50%;
  }

  .wave-group .bar:after {
    right: 50%;
  }

  .wave-group .input:focus ~ .bar:before,
  .wave-group .input:focus ~ .bar:after {
    width: 50%;
  }
`
