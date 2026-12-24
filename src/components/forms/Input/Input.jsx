import "./Input.css"

import { useMemo, useState, useEffect, useRef, useCallback } from 'react'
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

    const [selectedFilePreview, setSelectedFilePreview] = useState(null);
    const fileInputRef = useRef(null);

    const previewUrl = selectedFilePreview?.file === value
        ? selectedFilePreview.url
        : preview;

    useEffect(() => () => {
        if (selectedFilePreview?.url) {
            URL.revokeObjectURL(selectedFilePreview.url);
        }
    }, [selectedFilePreview]);

    const handleInputChange = useCallback((event) => {
        const file = event.target.files?.[0];
        setSelectedFilePreview(
            file instanceof File
                ? { file, url: URL.createObjectURL(file) }
                : null
        );
        handleChange(event);
    }, [handleChange]);

    const handleRemoveFile = useCallback(() => {
        if (fileInputRef.current) fileInputRef.current.value = "";
        setSelectedFilePreview(null);
        onRemove?.();
    }, [onRemove]);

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
                                onChange={handleInputChange}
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
            handleInputChange,
            onBlur,
            onRemove,
            label,
            showPassword,
            previewUrl,
            error,
            autoComplete,
            handleRemoveFile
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
