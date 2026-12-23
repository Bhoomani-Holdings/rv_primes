export const getEmployeeProfileSections = (employee) => [
  {
    title: "Personal details",
    fields: [
      { name: "fullName", label: "Full name", value: employee.fullName, editable: false, autoComplete: "name" },
      { name: "email", label: "Email address", value: employee.email, type: "email", editable: false, autoComplete: "email" },
      { name: "phone", label: "Phone number", value: employee.phone, type: "tel", editable: true, autoComplete: "tel" },
    ],
  },
  {
    title: "Employment details",
    fields: [
      { name: "userRole", label: "Role", value: employee.userRole, editable: false },
      { name: "department", label: "Department", value: employee.department, editable: true },
      { name: "designation", label: "Designation", value: employee.designation, editable: true },
      { name: "educationalQualifications", label: "Qualifications", value: employee.educationalQualifications, editable: true },
      { name: "joiningDate", label: "Joining date", value: employee.joiningDate, type: "date", editable: false },
    ],
  },
  {
    title: "Bank details",
    fields: [
      { name: "accountHolderName", label: "Account holder", value: employee.accountHolderName, editable: true },
      { name: "bankName", label: "Bank name", value: employee.bankName, editable: true },
      { name: "accountNumber", label: "Account number", value: employee.accountNumber, editable: true },
      { name: "ifscCode", label: "IFSC code", value: employee.ifscCode, editable: true },
      { name: "bankBranch", label: "Bank branch", value: employee.bankBranch, editable: true },
    ],
  },
];
