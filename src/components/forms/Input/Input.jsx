import "./Input.css"

import React, { useMemo, useState, useEffect, useRef } from 'react'
import { criteria } from '../../../pages/Registration/BasicInfo/basicinfovalidations'
import { FaEye, FaEyeSlash } from "react-icons/fa"


// export const Input = ({ label, type, placeholder, name, value, error, handleChange, options, values, notes, validationRules = [], countryOptions = [] }) => {

//     const isRequired = validationRules.includes("REQUIRED")
//     const [showPassword, setShowPassword] = useState(false)

//     const inputElement = useMemo(() => {
//         switch (type) {
//             case "text":
//             case "email":
//             // case "password":
//             case "number":
//             case "date":
//                 return <input type={type} id={name} placeholder={placeholder} name={name} value={value} onChange={handleChange} />
//             case "password":

//                 return (
//                     <div className="password-container">

//                         <input
//                             type={
//                                 showPassword
//                                     ? "text"
//                                     : "password"
//                             }
//                             id={name}
//                             placeholder={placeholder}
//                             name={name}
//                             value={value}
//                             onChange={handleChange}
//                         />

//                         <span
//                             className="eye-icon"
//                             onClick={() =>
//                                 setShowPassword(!showPassword)
//                             }
//                         >
//                             {
//                                 showPassword
//                                     ? <FaEyeSlash />
//                                     : <FaEye />
//                             }
//                         </span>

//                     </div>
//                 )
//             // MOBILE WITH COUNTRY CODE
//             // case "tel":
//             //     return (
//             //         <div>

//             //             <select
//             //                 name="countryCode"
//             //                 onChange={handleChange}
//             //             >

//             //                 {
//             //                     countryOptions.map((country, index) => (
//             //                         <option
//             //                             key={index}
//             //                             value={country.value}
//             //                         >
//             //                             {country.label}
//             //                         </option>
//             //                     ))
//             //                 }

//             //             </select>

//             //             <input
//             //                 type="tel"
//             //                 id={name}
//             //                 placeholder={placeholder}
//             //                 name={name}
//             //                 value={value}
//             //                 onChange={handleChange}
//             //             />

//             //         </div>
//             //     )


//             case "file":
//                 return (
//                     <>
//                         <input
//                             type={type}
//                             id={name}
//                             name={name}
//                             accept=".png, .jpg, .jpeg, .pdf"
//                             onChange={handleChange}
//                         />

//                         {
//                             value && (
//                                 <div>

//                                     {/* File Name */}
//                                     <p>{value.name}</p>

//                                     {/* Image Preview */}
//                                     {
//                                         value?.type?.startsWith("image/") && !error && (
//                                             <img
//                                                 src={URL.createObjectURL(value)}
//                                                 alt="Cancelled cheque"
//                                                 width="120"
//                                                 height="120"
//                                             />
//                                         )
//                                     }

//                                     {/* PDF Message */}
//                                     {
//                                         value?.type === "application/pdf" && !error && (
//                                             <p>PDF Uploaded Successfully</p>
//                                         )
//                                     }

//                                 </div>
//                             )
//                         }
//                     </>
//                 )
//             default:
//                 return null
//         }
//     }, [type, options, values, placeholder, name, value, handleChange, showPassword])






//     return (
//         <div>
//             <label htmlFor={name}>
//                 {label}
//                 {isRequired && (
//                     <span style={{ color: "red" }}>*</span>
//                 )}

//             </label>
//             {inputElement}{error && <span style={{ color: "red" }}>{error}</span>}
//             {/* {
//                 notes && (
//                     <small className="notes">{notes}</small>
//                 )
//             } */}

//         </div>
//     )
// }

export const Input = ({
    label,
    type,
    placeholder,
    name,
    value,
    error,
    preview,
    handleChange,
    onBlur,
    onCopy,
    onCut,
    onPaste,
    autoComplete,
    onRemove,
    validationRules = []
}) => {

    const isRequired =
        validationRules.includes(
            "REQUIRED"
        );

    const [showPassword,
        setShowPassword] =
        useState(false);

    const [previewUrl,
        setPreviewUrl] =
        useState(null);
    const fileInputRef = useRef(null);

    const handleRemoveFile = () => {
        if (fileInputRef.current) fileInputRef.current.value = "";
        onRemove?.();
    };

    // FILE PREVIEW URL
    useEffect(() => {

        if (
            type === "file" &&
            value instanceof File
        ) {

            const url =
                URL.createObjectURL(
                    value
                );

            setPreviewUrl(
                url
            );

            return () =>
                URL.revokeObjectURL(
                    url
                );

        }
        // Existing cloudinary url
        else if (preview) {

            setPreviewUrl(
                preview
            );
        }

        else {
            setPreviewUrl(
                null
            );
        }

    }, [value, type, preview]);

    const inputElement =
        useMemo(() => {

            switch (type) {

                case "text":
                case "email":
                case "number":
                case "date":

                    return (
                        <input
                            type={type}
                            id={name}
                            placeholder={
                                placeholder
                            }
                            name={name}
                            value={value}
                            autoComplete={autoComplete}
                            onChange={
                                handleChange
                            }
                            onBlur={onBlur}
                        />
                    );

                case "tel":
                    return (
                        <input
                            type="tel"
                            inputMode="numeric"
                            id={name}
                            placeholder={placeholder}
                            name={name}
                            value={value}
                            autoComplete={autoComplete}
                            onChange={handleChange}
                            onBlur={onBlur}
                        />
                    );

                case "password":

                    return (
                        <div className="password-container ">

                            <input
                                type={
                                    showPassword
                                        ? "text"
                                        : "password"
                                }
                                id={name}
                                placeholder={placeholder}
                                name={name}
                                value={value}
                                autoComplete={autoComplete}
                                onChange={handleChange}
                                onCopy={onCopy}
                                onCut={onCut}
                                onPaste={onPaste}
                            />

                            <span
                                className="eye-icon"
                                onClick={() =>
                                    setShowPassword(
                                        !showPassword
                                    )
                                }
                            >
                                {
                                    showPassword
                                        ? <FaEyeSlash />
                                        : <FaEye />
                                }
                            </span>

                        </div>
                    );

                case "file": {
                    const isPdf =
                        value?.type === "application/pdf" ||
                        previewUrl?.toLowerCase().includes(".pdf");
                    return (
                        < >
                            <input
                                ref={fileInputRef}
                                type="file"
                                id={name}
                                name={name}
                                accept=".png,.jpg,.jpeg,.pdf"
                                onChange={handleChange}
                            />
                            {
                                previewUrl &&
                                !error && (
                                    <div className="file-preview">
                                        {onRemove && (
                                            <button
                                                type="button"
                                                className="file-preview-remove"
                                                onClick={handleRemoveFile}
                                                aria-label={`Remove ${label || "uploaded file"}`}
                                                title="Remove file"
                                            >
                                                ×
                                            </button>
                                        )}

                                        {/* Image */}
                                        {
                                            isPdf
                                                ? (
                                                    <iframe
                                                        src={previewUrl}
                                                        title="pdf"
                                                        className="preview-pdf"
                                                    />
                                                )
                                                : (
                                                    <img
                                                        src={previewUrl}
                                                        alt="preview"
                                                        className="preview-image"
                                                    />
                                                )
                                        }

                                    </div>
                                )
                            }

                            {/* {
                                value &&
                                !error && (
                                    <div className="file-preview">

                                        <p>
                                            {value.name}
                                        </p> */}

                            {/* IMAGE */}
                            {/* {
                                            value.type?.startsWith(
                                                "image/"
                                            ) && (
                                                <img
                                                    src={previewUrl}
                                                    width="150"
                                                    height="150"
                                                    alt="preview"
                                                />
                                            )
                                        } */}

                            {/* PDF */}
                            {/* {
                                            value.type ===
                                            "application/pdf" && (
                                                <iframe
                                                    src={previewUrl}
                                                    title="pdf"
                                                    width="300"
                                                    height="250"
                                                />
                                            )
                                        }

                                    </div>
                                )
                            } */}
                        </>
                    );
                }

                default:
                    return null;
            }

        }, [
            type,
            value,
            placeholder,
            name,
            handleChange,
            onBlur,
            onCopy,
            onCut,
            onPaste,
            onRemove,
            label,
            showPassword,
            previewUrl,
            error
        ]);

    return (
        <div className="input-group">

            <label htmlFor={name}>
                {label}
                {
                    isRequired &&
                    <span
                        style={{
                            color: "red"
                        }}
                    >
                        *
                    </span>
                }
            </label>

            {inputElement}

            {
                error &&
                <span className="error-text"
                    style={{
                        color: "red"
                    }}
                >
                    {error}
                </span>
            }

        </div>
    );
};
