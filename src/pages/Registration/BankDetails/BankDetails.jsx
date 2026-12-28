import React, { useState, useEffect } from 'react'
import config from './bankconfigurations.json'
import { Input } from "../../../components/forms/Input/Input"
import { validateField } from './bankfieldvalidate'
import { useNavigate } from 'react-router-dom'
import { validateForm } from '../../Registration/formvalidation'
import { uploadToCloudinary } from '../../../services/fileUploading/FileUpload'
import styles from './BankDetails.module.css'
import { useSelector, useDispatch } from 'react-redux'
import { saveBankInfo } from '../../../store/slices/RegistartionSlice'
import { updateUserRegistrationDetails } from '../../../services/userService'



const emptyBankInfo = {}

export const BankDetails = ({ staffCustomerEmail = "", onCancel, onStaffBankSubmitted }) => {
    const staffMode = Boolean(staffCustomerEmail)
    const navigate = useNavigate()
    const dispatch = useDispatch()

    const registrationBankInfo = useSelector(state => state.registration?.bankInfo)
    // Staff adding a customer must start with a blank form
    const savedData = (!staffMode && registrationBankInfo) || emptyBankInfo
    const basicInfo = useSelector(state => state.registration?.basicInfo || {})
    const nomineeInfo = useSelector(state => state.registration?.nomineeInfo || {})
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState("")

    const [formData, setFormData] = useState(() => {

        return config.map(field => ({
            ...field,

            value:
                field.type === "file"
                    ? null
                    : savedData[field.name]
                    || field.value
                    || "",

            preview:
                field.type === "file"
                    ? savedData[field.name] || ""
                    : ""
        }))
    })

    useEffect(() => {

        if (Object.keys(savedData).length > 0) {

            const updatedData =
                config.map(field => ({

                    ...field,

                    value:
                        field.type === "file"
                            ? null
                            : savedData[field.name]
                            || field.value
                            || "",

                    preview:
                        field.type === "file"
                            ? savedData[field.name]
                            || ""
                            : ""
                }))

            setFormData(updatedData)
        }

    }, [savedData])

    const handleChange = (event) => {
        validateField(event, formData, setFormData)

    }

    const handlePrev = () => {
        if (staffMode) return onCancel?.()
        navigate("/nominee_info");

    }
    const handleSubmit = async () => {
        const { isFormvalid, dataObj, updatedFormData } = validateForm(formData)

        if (!isFormvalid) {
            setFormData(updatedFormData)
            return
        }
        try {
            setIsSubmitting(true)
            setSubmitError("")

            // // Find Cancelled Cheque File
            // const cancelledChequeFile =
            //     formData.find(
            //         item =>
            //             item.name === "cancelledcheque"
            //     )?.value;

            // let chequeUrl = "";

            // // Upload File To Cloudinary
            // if (cancelledChequeFile) {

            //     chequeUrl =
            //         await uploadToCloudinary(
            //             cancelledChequeFile
            //         );
            // }
            // Find cheque field
            const chequeField =
                formData.find(
                    item =>
                        item.name ===
                        "cancelledcheque"
                );

            // Upload OR reuse existing URL
            const chequeUrl =
                chequeField?.value
                    ? await uploadToCloudinary(
                        chequeField.value
                    )
                    : chequeField?.preview || "";


            // Final Payload
            const finalData = {

                ...dataObj,

                cancelledcheque: chequeUrl
            };

            if (staffMode) {
                // Nominee is already saved, so send only bank details
                const updated = await updateUserRegistrationDetails(staffCustomerEmail, undefined, finalData)
                onStaffBankSubmitted?.(updated)
                return
            }

            await updateUserRegistrationDetails(basicInfo.email, nomineeInfo, finalData)
            dispatch(saveBankInfo(finalData))

            //Api CAll
            navigate("/earning_preferences");
        }
        catch (error) {
            setSubmitError(error.message || "Unable to save bank details")
        } finally {
            setIsSubmitting(false)
        }
    }
    
    return (
        <div className={styles.bankContainer}>

            <h2 className={styles.bankTitle}>
                Bank Details
            </h2>

            <p className={styles.bankSubtitle}>
                Enter your bank information
            </p>

            <div className={styles.bankSection}>

                <div className={styles.sectionHeader}>
                    Bank Information
                </div>

                <div className={styles.bankGrid}>
                    {
                        formData.map((item, index) => (
                            <div
                                key={index}
                                className={styles.fieldWrapper}
                            >
                                <Input
                                    {...item}
                                    handleChange={handleChange}
                                />
                            </div>
                        ))
                    }
                </div>
            </div>

            <div className={styles.buttonContainer}>
                <button
                    onClick={handlePrev}
                    className={styles.prevBtn}
                >
                    Previous
                </button>

                <button
                    onClick={handleSubmit}
                    className={styles.nextBtn}
                    disabled={isSubmitting}
                >
                    {isSubmitting ? "Saving..." : staffMode ? "Save & continue to payment" : "Next"}
                </button>
            </div>
            {submitError && <p role="alert">{submitError}</p>}

        </div>
    )
}
