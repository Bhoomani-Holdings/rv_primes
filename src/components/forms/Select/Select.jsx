import React from 'react'
import './Select.css'

export const Select = ({
    label, name, value, error, handleChange, options=[], values, autoComplete, validationRules = []
}) => {
    const isRequired = validationRules.includes("REQUIRED")

    return (
        <div className='select-group'>
            <label htmlFor={name}>
                {label}
                {isRequired && <span className="select-required" aria-hidden="true">*</span>}
            </label>
            <select id={name} onChange={handleChange} name={name} value={value} required={isRequired} autoComplete={autoComplete}>
                <option value="">Select</option>
                {
                    options.map((opt, index) => {
                        return <option key={index} value={opt}>{opt}</option>
                    })
                }
            </select>
            {error && <span style={{ color: 'red' }} className='select-error'>{error}</span>}
        </div>
    )
}

