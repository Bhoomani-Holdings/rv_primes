export const criteria = {
    "REQUIRED": {
        "regex": /.+/,
        "error": "this feild is required"
    },
    "MOBILE": {
        "regex": /^[6-9]\d{9}$/,
        "error": "Enter a valid 10-digit Indian mobile number"
    },
    "PINCODE": {
        "regex": /^[0-9]{6}$/,
        "error": "Pincode must be 6 digits"
    },
    "EMAIL": {
        "regex": /^\w+(?:[.-]?\w+)*@\w+(?:[.-]?\w+)*(?:\.[A-Za-z]{2,3})+$/,
        "error": "please enter a valid email address"

    },
    "PASSWORD": {
        "regex": /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/,
        "error": "Password must be at least 8 characters with an uppercase letter, lowercase letter, number, and symbol"
    },
    "MATCH_PASSWORD": {
        validate: (value, formData) => {

            if (!value) return true;

            return value === formData.password;
        },

        error: "Passwords do not match"

    },
    "AGE_18_TO_60": {
        validate: (value) => {

            if (!value) return false;

            const today = new Date();
            const birthDate = new Date(value);

            let age = today.getFullYear() - birthDate.getFullYear();
            const monthDifference = today.getMonth() - birthDate.getMonth();

            // Adjust age if birthday not yet occurred this year
            if (
                monthDifference < 0 ||
                (monthDifference === 0 &&
                    today.getDate() < birthDate.getDate())
            ) {
                age--;
            }

            return age >= 18 && age <= 60;
        },

        error: "Age must be between 18 and 60 years"
    }
}
