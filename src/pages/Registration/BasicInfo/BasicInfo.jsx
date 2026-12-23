import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import basicInfoConfig from "./basicinfoconfigurations.json";
import addressInfoConfig from "../AddressInfo/addressinfoconfigurations.json";
import { validateForm } from "../../Registration/formvalidation.js";
import { validateField } from "../BasicInfo/basicinfoValidateField.js";
import { Input } from "../../../components/forms/Input/Input.jsx";
import { Select } from "../../../components/forms/Select/Select.jsx";
import TextArea from "../../../components/forms/TextArea/TextArea.jsx";
import { useCountries } from "../../../hooks/useCountries.js";
import { useStates } from "../../../hooks/useStates.js";
import { getStates } from "../../../api/statesApi.js";
import { checkUserEmail, createUser } from "../../../services/userService.js";
import OtpVerification from "../../../components/OtpVerification/OtpVerification";
import Header from "../../../components/header/Header";
import { ROUTES } from "../../../routes/routesPath.js";
import { resetRegistration } from "../../../store/slices/RegistartionSlice.js";
import styles from "./BasicInfo.module.css";

// Assigned ITU E.164 country and area calling codes. Shared codes such as +1
// and +7 appear once because the selector displays calling codes only.
const countryCodes = [
  "1", "7", "20", "27", "30", "31", "32", "33", "34", "36", "39", "40", "41", "43", "44", "45", "46", "47", "48", "49",
  "51", "52", "53", "54", "55", "56", "57", "58", "60", "61", "62", "63", "64", "65", "66", "81", "82", "84", "86",
  "90", "91", "92", "93", "94", "95", "98", "211", "212", "213", "216", "218", "220", "221", "222", "223", "224", "225",
  "226", "227", "228", "229", "230", "231", "232", "233", "234", "235", "236", "237", "238", "239", "240", "241", "242",
  "243", "244", "245", "246", "247", "248", "249", "250", "251", "252", "253", "254", "255", "256", "257", "258", "260",
  "261", "262", "263", "264", "265", "266", "267", "268", "269", "290", "291", "297", "298", "299", "350", "351", "352",
  "353", "354", "355", "356", "357", "358", "359", "370", "371", "372", "373", "374", "375", "376", "377", "378", "380",
  "381", "382", "383", "385", "386", "387", "389", "420", "421", "423", "500", "501", "502", "503", "504", "505", "506",
  "507", "508", "509", "590", "591", "592", "593", "594", "595", "596", "597", "598", "599", "670", "672", "673", "674",
  "675", "676", "677", "678", "679", "680", "681", "682", "683", "685", "686", "687", "688", "689", "690", "691", "692",
  "850", "852", "853", "855", "856", "880", "886", "960", "961", "962", "963", "964", "965", "966", "967", "968", "970",
  "971", "972", "973", "974", "975", "976", "977", "992", "993", "994", "995", "996", "998"
].sort((a, b) => Number(a) - Number(b));

const countryNamesByCallingCode = {
  "1": "United States / Canada and Caribbean",
  "7": "Russia / Kazakhstan",
  "20": "Egypt", "27": "South Africa", "30": "Greece", "31": "Netherlands", "32": "Belgium",
  "33": "France", "34": "Spain", "36": "Hungary", "39": "Italy / Vatican City", "40": "Romania",
  "41": "Switzerland", "43": "Austria", "44": "United Kingdom", "45": "Denmark", "46": "Sweden",
  "47": "Norway", "48": "Poland", "49": "Germany", "51": "Peru", "52": "Mexico", "53": "Cuba",
  "54": "Argentina", "55": "Brazil", "56": "Chile", "57": "Colombia", "58": "Venezuela",
  "60": "Malaysia", "61": "Australia", "62": "Indonesia", "63": "Philippines", "64": "New Zealand",
  "65": "Singapore", "66": "Thailand", "81": "Japan", "82": "South Korea", "84": "Vietnam",
  "86": "China", "90": "Türkiye", "91": "India", "92": "Pakistan", "93": "Afghanistan",
  "94": "Sri Lanka", "95": "Myanmar", "98": "Iran", "211": "South Sudan", "212": "Morocco",
  "213": "Algeria", "216": "Tunisia", "218": "Libya", "220": "Gambia", "221": "Senegal",
  "222": "Mauritania", "223": "Mali", "224": "Guinea", "225": "Côte d’Ivoire", "226": "Burkina Faso",
  "227": "Niger", "228": "Togo", "229": "Benin", "230": "Mauritius", "231": "Liberia",
  "232": "Sierra Leone", "233": "Ghana", "234": "Nigeria", "235": "Chad", "236": "Central African Republic",
  "237": "Cameroon", "238": "Cabo Verde", "239": "São Tomé and Príncipe", "240": "Equatorial Guinea",
  "241": "Gabon", "242": "Republic of the Congo", "243": "Democratic Republic of the Congo", "244": "Angola",
  "245": "Guinea-Bissau", "246": "British Indian Ocean Territory", "247": "Ascension Island", "248": "Seychelles",
  "249": "Sudan", "250": "Rwanda", "251": "Ethiopia", "252": "Somalia", "253": "Djibouti",
  "254": "Kenya", "255": "Tanzania", "256": "Uganda", "257": "Burundi", "258": "Mozambique",
  "260": "Zambia", "261": "Madagascar", "262": "Réunion / Mayotte", "263": "Zimbabwe", "264": "Namibia",
  "265": "Malawi", "266": "Lesotho", "267": "Botswana", "268": "Eswatini", "269": "Comoros",
  "290": "Saint Helena / Tristan da Cunha", "291": "Eritrea", "297": "Aruba", "298": "Faroe Islands",
  "299": "Greenland", "350": "Gibraltar", "351": "Portugal", "352": "Luxembourg", "353": "Ireland",
  "354": "Iceland", "355": "Albania", "356": "Malta", "357": "Cyprus", "358": "Finland",
  "359": "Bulgaria", "370": "Lithuania", "371": "Latvia", "372": "Estonia", "373": "Moldova",
  "374": "Armenia", "375": "Belarus", "376": "Andorra", "377": "Monaco", "378": "San Marino",
  "380": "Ukraine", "381": "Serbia", "382": "Montenegro", "383": "Kosovo", "385": "Croatia",
  "386": "Slovenia", "387": "Bosnia and Herzegovina", "389": "North Macedonia", "420": "Czechia",
  "421": "Slovakia", "423": "Liechtenstein", "500": "Falkland Islands", "501": "Belize", "502": "Guatemala",
  "503": "El Salvador", "504": "Honduras", "505": "Nicaragua", "506": "Costa Rica", "507": "Panama",
  "508": "Saint Pierre and Miquelon", "509": "Haiti", "590": "Guadeloupe / Saint Barthélemy / Saint Martin",
  "591": "Bolivia", "592": "Guyana", "593": "Ecuador", "594": "French Guiana", "595": "Paraguay",
  "596": "Martinique", "597": "Suriname", "598": "Uruguay", "599": "Caribbean Netherlands",
  "670": "Timor-Leste", "672": "Norfolk Island / Australian External Territories", "673": "Brunei",
  "674": "Nauru", "675": "Papua New Guinea", "676": "Tonga", "677": "Solomon Islands", "678": "Vanuatu",
  "679": "Fiji", "680": "Palau", "681": "Wallis and Futuna", "682": "Cook Islands", "683": "Niue",
  "685": "Samoa", "686": "Kiribati", "687": "New Caledonia", "688": "Tuvalu", "689": "French Polynesia",
  "690": "Tokelau", "691": "Micronesia", "692": "Marshall Islands", "850": "North Korea", "852": "Hong Kong",
  "853": "Macau", "855": "Cambodia", "856": "Laos", "880": "Bangladesh", "886": "Taiwan",
  "960": "Maldives", "961": "Lebanon", "962": "Jordan", "963": "Syria", "964": "Iraq", "965": "Kuwait",
  "966": "Saudi Arabia", "967": "Yemen", "968": "Oman", "970": "Palestine", "971": "United Arab Emirates",
  "972": "Israel", "973": "Bahrain", "974": "Qatar", "975": "Bhutan", "976": "Mongolia", "977": "Nepal",
  "992": "Tajikistan", "993": "Turkmenistan", "994": "Azerbaijan", "995": "Georgia", "996": "Kyrgyzstan",
  "998": "Uzbekistan"
};

const getBasicAutoComplete = (name) => ({
  firstname: "given-name",
  lastname: "family-name",
  relativeRelation: "off",
  relativeName: "name",
  mobileNumber: "tel-national",
  email: "email",
  password: "new-password",
  confirmPassword: "new-password",
  dateofbirth: "bday",
  gender: "sex"
}[name] || "off");

const getAddressAutoComplete = (name) => ({
  address: "address-line1",
  address1: "address-line2",
  country: "country-name",
  state: "address-level1",
  city: "address-level2",
  pincode: "postal-code",
  currentAddress: "address-line1",
  currentAddress1: "address-line2",
  currentCountry: "country-name",
  currentState: "address-level1",
  currentCity: "address-level2",
  currentPincode: "postal-code"
}[name] || "off");

const permanentAddressInfoConfig = addressInfoConfig.map((field) => ({
  ...field,
  label: field.name === "address"
    ? "House No / Door No / Flat No"
    : field.name === "address1"
      ? "Street / Road No / Landmark"
      : field.label,
  placeholder: field.name === "address"
    ? "Enter house, door, or flat number"
    : field.name === "address1"
      ? "Enter street, road number, or landmark"
      : field.placeholder
}));
const currentAddressFieldName = (name) => `current${name[0].toUpperCase()}${name.slice(1)}`;
const currentAddressInfoConfig = permanentAddressInfoConfig.map((field) => ({
  ...field,
  name: currentAddressFieldName(field.name)
}));

export default function BasicInfo({ staffMode = false, onCancel, onCustomerCreated }) {
  const navigate = useNavigate();
  const formContainerRef = useRef(null);
  const dispatch = useDispatch();
  const registrationBasicInfo = useSelector((state) => state.registration.basicInfo || {});
  const registrationAddressInfo = useSelector((state) => state.registration.addressInfo || {});
  const [emptyRegistrationInfo] = useState({});
  const savedBasicInfo = staffMode ? emptyRegistrationInfo : registrationBasicInfo;
  const savedAddressInfo = staffMode ? emptyRegistrationInfo : registrationAddressInfo;
  const hasSavedCurrentAddress = permanentAddressInfoConfig.some((field) =>
    savedAddressInfo[currentAddressFieldName(field.name)]
  );
  const initialSameAddress = savedAddressInfo.sameAsPermanent === true ||
    (savedAddressInfo.sameAsPermanent === undefined && !hasSavedCurrentAddress &&
      permanentAddressInfoConfig.some((field) => savedAddressInfo[field.name]));
  const savedCountryCode = countryCodes.find((code) =>
    savedBasicInfo.mobileNumber?.startsWith(`+${code}`)
  ) || "91";
  const [countryCode, setCountryCode] = useState(savedCountryCode);
  const [sameAddress, setSameAddress] = useState(initialSameAddress);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [otpStep, setOtpStep] = useState(false);
  const [pendingRegistration, setPendingRegistration] = useState(null);
  const emailCheckSequence = useRef(0);
  const countries = useCountries();

  useEffect(() => {
    if (!staffMode) window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [staffMode]);

  const [formData, setFormData] = useState(() => basicInfoConfig.map((field) => ({
    ...field,
    value: field.name === "mobileNumber" && savedBasicInfo.mobileNumber?.startsWith(`+${savedCountryCode}`)
      ? savedBasicInfo.mobileNumber.slice(savedCountryCode.length + 1)
      : savedBasicInfo[field.name] || field.value || ""
  })));
  const [addressData, setAddressData] = useState(() => {
    const permanentFields = permanentAddressInfoConfig.map((field) => ({
      ...field,
      value: savedAddressInfo[field.name] || field.value || ""
    }));
    const currentFields = currentAddressInfoConfig.map((field) => {
      const permanentName = field.name.replace(/^current/, "");
      const sourceName = permanentName.charAt(0).toLowerCase() + permanentName.slice(1);
      return {
        ...field,
        value: savedAddressInfo[field.name] || (initialSameAddress ? savedAddressInfo[sourceName] : "") || field.value || ""
      };
    });
    const initialData = [...permanentFields, ...currentFields];
    const initialCountry = initialData.find((field) => field.name === "country")?.value;
    const initialStates = getStates(initialCountry).map((state) => state.name);
    return initialData.map((field) =>
      field.name === "state" && field.value && !initialStates.includes(field.value)
        ? { ...field, value: "" }
        : field
    );
  });
  const country = addressData.find((field) => field.name === "country")?.value || "";
  const { states } = useStates(country);
  const currentCountry = addressData.find((field) => field.name === "currentCountry")?.value || "";
  const { states: currentStates } = useStates(currentCountry);

  useEffect(() => {
    const container = formContainerRef.current;
    const syncAutofilledValues = () => {
      if (!container) return;

      const countryCodeElement = container.querySelector("#mobile-country-code");
      if (countryCodeElement instanceof HTMLSelectElement && countryCodes.includes(countryCodeElement.value)) {
        setCountryCode(countryCodeElement.value);
      }

      setFormData((current) => {
        let changed = false;
        const updated = current.map((field) => {
          const element = container.querySelector(`[name="${field.name}"]`);
          if (!(element instanceof HTMLInputElement || element instanceof HTMLSelectElement)) return field;
          if (element === document.activeElement) return field;

          let domValue = element.value;
          if (field.name === "mobileNumber" && domValue) {
            const matchingCode = countryCodes
              .filter((code) => domValue.startsWith(`+${code}`))
              .sort((a, b) => b.length - a.length)[0];
            if (matchingCode) {
              domValue = domValue.slice(matchingCode.length + 1);
              setCountryCode(matchingCode);
            }
          }
          if (field.name === "firstname" || field.name === "lastname") {
            domValue = domValue
              .split(" ")
              .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
              .join(" ");
          }
          if (domValue === field.value) return field;
          changed = true;
          return { ...field, value: domValue, error: "" };
        });
        return changed ? updated : current;
      });

      setAddressData((current) => {
        let changed = false;
        const updated = current.map((field) => {
          const element = container.querySelector(`[name="${field.name}"]`);
          if (!(element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement)) return field;
          if (element.disabled || element === document.activeElement || element.value === field.value) return field;
          changed = true;
          return { ...field, value: element.value, error: "" };
        });
        return changed ? updated : current;
      });
    };

    syncAutofilledValues();
    const intervalId = window.setInterval(syncAutofilledValues, 500);
    const handleAutofillEvent = () => syncAutofilledValues();
    window.addEventListener("pageshow", handleAutofillEvent);
    document.addEventListener("animationstart", handleAutofillEvent);
    container?.addEventListener("input", handleAutofillEvent);
    container?.addEventListener("change", handleAutofillEvent);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("pageshow", handleAutofillEvent);
      document.removeEventListener("animationstart", handleAutofillEvent);
      container?.removeEventListener("input", handleAutofillEvent);
      container?.removeEventListener("change", handleAutofillEvent);
    };
  }, []);

  useEffect(() => {
    if (!showSuccessPopup) return undefined;
    const redirectTimer = window.setTimeout(() => navigate(ROUTES.HOME), 2500);
    return () => window.clearTimeout(redirectTimer);
  }, [showSuccessPopup, navigate]);

  const handlePrev = () => (staffMode ? onCancel?.() : navigate(ROUTES.HOME));
  const handleBasicChange = (event) => validateField(event, formData, setFormData);
  const handleDateOfBirthChange = (event) => {
    const { value } = event.target;
    setFormData((current) => current.map((field) => field.name === "dateofbirth"
      ? { ...field, value, error: "" }
      : field));
  };
  const handleAddressChange = (event) => {
    const { name } = event.target;
    const isCurrentField = name.startsWith("current");
    const countryField = isCurrentField ? "currentCountry" : "country";
    const stateField = isCurrentField ? "currentState" : "state";
    validateField(event, addressData, (updatedData) => {
      const countryUpdated = name === countryField;
      const permanentData = countryUpdated
        ? updatedData.map((field) => field.name === stateField ? { ...field, value: "", error: "" } : field)
        : updatedData;
      const synchronizedData = sameAddress && !isCurrentField
        ? permanentData.map((field) => {
          if (!field.name.startsWith("current")) return field;
          const permanentName = field.name.replace(/^current/, "");
          const sourceName = permanentName.charAt(0).toLowerCase() + permanentName.slice(1);
          const source = permanentData.find((item) => item.name === sourceName);
          return source ? { ...field, value: source.value, error: "" } : field;
        })
        : permanentData;
      setAddressData(synchronizedData);
    });
  };
  const handleSameAddressChange = (event) => {
    const checked = event.target.checked;
    setSameAddress(checked);
    if (!checked) return;
    setAddressData((current) => current.map((field) => {
      if (!field.name.startsWith("current")) return field;
      const permanentName = field.name.replace(/^current/, "");
      const sourceName = permanentName.charAt(0).toLowerCase() + permanentName.slice(1);
      const source = current.find((item) => item.name === sourceName);
      return source ? { ...field, value: source.value, error: "" } : field;
    }));
  };

  const focusRegistrationField = (fieldName) => {
    if (!fieldName) return;
    window.requestAnimationFrame(() => {
      const field = document.getElementById(fieldName);
      if (!field) return;
      field.scrollIntoView({ behavior: "smooth", block: "center" });
      field.focus({ preventScroll: true });
    });
  };

  const handleEmailBlur = async (event) => {
    const email = event.currentTarget.value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
    const sequence = ++emailCheckSequence.current;
    try {
      const available = await checkUserEmail(email);
      if (sequence !== emailCheckSequence.current) return;
      setFormData((current) => current.map((field) => field.name === "email"
        ? { ...field, error: available ? (field.error === "This email is already registered." ? "" : field.error) : "This email is already registered." }
        : field));
    } catch {
      if (sequence !== emailCheckSequence.current) return;
      setFormData((current) => current.map((field) => field.name === "email"
        ? { ...field, error: "Unable to verify this email right now. Please try again." }
        : field));
    }
  };

  const handleSave = async () => {
    const emailField = formData.find((field) => field.name === "email");
    if (emailField?.error === "This email is already registered.") {
      focusRegistrationField("email");
      return;
    }
    const { isFormvalid, dataObj, updatedFormData } = validateForm([...formData, ...addressData]);
    if (!isFormvalid) {
      setFormData(updatedFormData.slice(0, formData.length));
      setAddressData(updatedFormData.slice(formData.length));
      focusRegistrationField(updatedFormData.find((field) => field.error)?.name);
      return;
    }

    const credentials = {
      password: dataObj.password,
      confirmPassword: dataObj.confirmPassword
    };
    const basicInfo = {
      ...Object.fromEntries(
        basicInfoConfig
          .filter(({ name }) => name !== "password" && name !== "confirmPassword")
          .map(({ name }) => [name, dataObj[name]])
      ),
      mobileNumber: `+${countryCode}${dataObj.mobileNumber}`
    };
    const addressInfo = {
      ...Object.fromEntries(addressData.map(({ name }) => [name, dataObj[name]])),
      sameAsPermanent: sameAddress
    };

    // Validate 10-digit mobile before OTP
    const localMobile = String(dataObj.mobileNumber || "").replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(localMobile)) {
      setFormData((current) => current.map((field) => field.name === "mobileNumber"
        ? { ...field, error: "Enter a valid 10-digit Indian mobile number" }
        : field));
      focusRegistrationField("mobileNumber");
      return;
    }

    setPendingRegistration({ basicInfo, addressInfo, credentials });
    setOtpStep(true);
    setSubmitError("");
  };

  const finalizeRegistration = async (verificationToken) => {
    if (!pendingRegistration) return;
    setSaving(true);
    setSubmitError("");
    try {
      const createdUser = await createUser(
        pendingRegistration.basicInfo,
        pendingRegistration.addressInfo,
        pendingRegistration.credentials,
        verificationToken
      );
      if (staffMode) {
        onCustomerCreated?.(createdUser);
        return;
      }
      dispatch(resetRegistration());
      setFormData((current) => current.map((field) => ({ ...field, value: "", error: "" })));
      setAddressData((current) => current.map((field) => ({ ...field, value: "", error: "" })));
      setCountryCode("91");
      setPendingRegistration(null);
      setOtpStep(false);
      setSaved(true);
      setShowSuccessPopup(true);
    } catch (error) {
      if (error.message === "This email is already registered.") {
        setOtpStep(false);
        setFormData((current) => current.map((field) => field.name === "email"
          ? { ...field, error: "This email is already registered." }
          : field));
        focusRegistrationField("email");
      } else if (error.code === "OTP_REQUIRED") {
        setSubmitError(error.message || "Please verify OTP again.");
        setOtpStep(true);
      } else {
        setSubmitError(error.message || "Unable to save registration details");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {!staffMode && <Header />}
      <div ref={formContainerRef} className={styles.basicContainer}>
      {!staffMode && (
        <button
          className={styles.existingUsersLink}
          type="button"
          onClick={() => navigate(ROUTES.LOGIN)}
        >
          Existing Users
        </button>
      )}
      <h2 className={styles.basicTitle}>{staffMode ? "Customer Basic Details" : "Registration Form"}</h2>
      <p className={styles.basicSubtitle}>
        {staffMode ? "Fill in the customer’s details. KYC comes next." : "Please fill in the details below"}
      </p>

      <div className={styles.basicSection}>
        <div className={styles.sectionHeader}>Basic Details</div>
        <div className={styles.basicGrid}>
          {formData.map((item) => {
            if (item.name === "dateofbirth") {
              return (
                <div className="input-group" key={item.name}>
                  <label htmlFor={item.name}>
                    {item.label}<span>*</span>
                  </label>
                  <input
                    id={item.name}
                    name={item.name}
                    type="date"
                    value={item.value}
                    autoComplete={getBasicAutoComplete(item.name)}
                    onChange={handleDateOfBirthChange}
                    required
                  />
                  {item.error && <span className="error-text" role="alert">{item.error}</span>}
                </div>
              );
            }
            if (item.name === "mobileNumber") {
              return (
                <div className={styles.mobileField} key={item.name}>
                  <label className={styles.countryCodeLabel} htmlFor="mobile-country-code">
                    Country Code
                    <select
                      id="mobile-country-code"
                      aria-label="Country code"
                      autoComplete="tel-country-code"
                      value={countryCode}
                      onChange={(event) => setCountryCode(event.target.value)}
                    >
                      {countryCodes.map((code) => (
                        <option key={code} value={code}>
                          +{code} — {countryNamesByCallingCode[code] || "Other country or territory"}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Input {...item} autoComplete={getBasicAutoComplete(item.name)} handleChange={handleBasicChange} />
                </div>
              );
            }

            if (item.name === "relativeRelation") {
              const relativeName = formData.find((field) => field.name === "relativeName");
              const emailField = formData.find((field) => field.name === "email");
              return (
                <div className={styles.relationRow} key={item.name}>
                  <Select {...item} autoComplete={getBasicAutoComplete(item.name)} handleChange={handleBasicChange} />
                  {relativeName && <Input {...relativeName} autoComplete={getBasicAutoComplete(relativeName.name)} handleChange={handleBasicChange} />}
                  {emailField && (
                    <Input
                      {...emailField}
                      autoComplete={getBasicAutoComplete(emailField.name)}
                      handleChange={handleBasicChange}
                      onBlur={handleEmailBlur}
                    />
                  )}
                </div>
              );
            }

            if (item.name === "relativeName" || item.name === "email") return null;

            if (item.tag === "select") {
              return <Select key={item.name} {...item} autoComplete={getBasicAutoComplete(item.name)} handleChange={handleBasicChange} />;
            }
            return <Input key={item.name} {...item} autoComplete={getBasicAutoComplete(item.name)} handleChange={handleBasicChange} onBlur={item.name === "email" ? handleEmailBlur : undefined} />;
          })}
        </div>
      </div>

      <div className={styles.basicSection}>
        <div className={styles.sectionHeader}>Address Details</div>
        <div className={styles.addressColumns}>
          {[
            { title: "Permanent Address", fields: addressData.filter((field) => !field.name.startsWith("current")) },
            { title: "Current Address", fields: addressData.filter((field) => field.name.startsWith("current")), isCurrent: true }
          ].map(({ title, fields, isCurrent }) => (
            <section className={styles.addressPanel} key={title} aria-label={title}>
              <div className={styles.addressPanelHeader}>
                <h3>{title}</h3>
                {isCurrent && (
                  <label className={styles.sameAddressOption}>
                    <input
                      type="checkbox"
                      checked={sameAddress}
                      onChange={handleSameAddressChange}
                    />
                    Same as permanent address
                  </label>
                )}
              </div>
              <fieldset className={styles.addressPanelFields} disabled={Boolean(isCurrent && sameAddress)}>
                {fields.map((item) => {
                  const fieldCountry = isCurrent ? currentCountry : country;
                  const fieldStates = isCurrent ? currentStates : states;
                  const updatedItem = {
                    ...item,
                    options: item.name.endsWith("Country") || item.name === "country"
                      ? countries
                      : item.name.endsWith("State") || item.name === "state"
                        ? fieldStates
                        : item.options || []
                  };
                  if (item.type === "textarea") {
                    return <TextArea key={item.name} {...updatedItem} autoComplete={getAddressAutoComplete(item.name)} onChange={handleAddressChange} />;
                  }
                  if ((item.name === "state" || item.name === "currentState") && fieldCountry && fieldStates.length === 0) {
                    return (
                      <Input
                        key={item.name}
                        {...updatedItem}
                        type="text"
                        placeholder="Enter state, province, or region"
                        autoComplete={getAddressAutoComplete(updatedItem.name)}
                        handleChange={handleAddressChange}
                      />
                    );
                  }
                  if (item.type === "select") {
                    return <Select key={item.name} {...updatedItem} autoComplete={getAddressAutoComplete(updatedItem.name)} handleChange={handleAddressChange} />;
                  }
                  return (
                    <Input
                      key={item.name}
                      {...updatedItem}
                      type={item.inputType || "text"}
                      autoComplete={getAddressAutoComplete(updatedItem.name)}
                      handleChange={handleAddressChange}
                    />
                  );
                })}
              </fieldset>
            </section>
          ))}
        </div>
      </div>

      <div className={styles.buttonContainer}>
        {staffMode && (
          <button className={styles.prevBtn} type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button className={styles.prevBtn} type="button" onClick={handlePrev}>Previous</button>
        <button className={styles.nextBtn} type="button" onClick={handleSave} disabled={saving || saved}>
          {saving ? "Submitting..." : saved ? "Submitted" : staffMode ? "Save & continue to KYC" : "Submit"}
        </button>
      </div>
      {submitError && <p role="alert">{submitError}</p>}

      {otpStep && pendingRegistration && (
        <div className={styles.otpOverlay || ""} style={{
          position: "fixed", inset: 0, zIndex: 1000,
          background: "rgba(15, 23, 42, 0.45)",
          display: "flex", alignItems: "center", justifyContent: "center",
          padding: "1rem"
        }}>
          <OtpVerification
            mobileNumber={String(pendingRegistration.basicInfo.mobileNumber || "").replace(/\D/g, "").slice(-10)}
            purpose="register"
            email={pendingRegistration.basicInfo.email}
            title="Verify mobile number"
            subtitle="Confirm the OTP sent to your mobile to complete registration."
            onVerified={({ verificationToken }) => {
              finalizeRegistration(verificationToken);
            }}
            onCancel={() => {
              setOtpStep(false);
              setPendingRegistration(null);
            }}
          />
        </div>
      )}

      {showSuccessPopup && (
        <div className={styles.successBackdrop}>
          <section className={styles.successDialog} role="dialog" aria-modal="true" aria-labelledby="registration-success-title">
            <div className={styles.successIcon} aria-hidden="true">✓</div>
            <h3 id="registration-success-title">Details submitted</h3>
            <p role="status">Your details have been submitted and are waiting for approval.</p>
            <button className={styles.successButton} type="button" onClick={() => navigate(ROUTES.HOME)}>
              Go to Home
            </button>
          </section>
        </div>
      )}
      </div>
    </>
  );
}
