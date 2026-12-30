import nomineeConfig from "../../Registration/NomineeInfo/NomineeInfoConfiguration.json";

const relationships = nomineeConfig.find((field) => field.name === "Relationship").options;
const mobile = { type: "tel", pattern: "\\+?[0-9]{10,15}", title: "10 to 15 digits" };

const missingDetailFields = [
  { name: "firstName", label: "First name" },
  { name: "lastName", label: "Last name" },
  { name: "relativeRelation", label: "Relation", options: ["S/O", "D/O", "W/O", "H/O", "C/O", "G/O", "F/O", "M/O"] },
  { name: "relativeName", label: "Related person name" },
  { name: "mobileNumber", label: "Mobile number", ...mobile },
  { name: "dateOfBirth", label: "Date of birth", type: "date" },
  { name: "gender", label: "Gender", options: ["Male", "Female", "Others"] },
  { name: "address", label: "Address" },
  { name: "address1", label: "Address line 2" },
  { name: "city", label: "City" },
  { name: "state", label: "State" },
  { name: "country", label: "Country" },
  { name: "pincode", label: "Pincode", pattern: "[0-9]{6}", title: "6 digits" },
  { name: "UserName", label: "Nominee name", nominee: true },
  { name: "UserNumber", label: "Nominee mobile number", nominee: true, ...mobile },
  { name: "Relationship", label: "Nominee relationship", nominee: true, options: relationships }
];

export const getMissingFields = (user) => missingDetailFields.filter((field) =>
  !(field.nominee ? user.nomineeDetails?.[field.name] : user[field.name]));
