export const SLOTS = { 1: "Primary", 2: "Secondary", 3: "3rd account" };

const ROLE_LABELS = { admin: "Admin", manager: "Manager", employee: "Employee" };

// "Approved by Ravi (Manager) on 15 Dec 2026"; accounts approved with KYC at registration have no reviewer.
export const reviewedBy = ({ status, review }) => {
  if (!review) return status === "Approved" ? "Approved with KYC" : "";
  const role = ROLE_LABELS[review.role] || review.role || "";
  const who = review.name && review.name !== role ? `${review.name} (${role})` : role || review.name;
  const date = review.at ? new Date(review.at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
  return `${status} by ${who}${date ? ` on ${date}` : ""}`;
};
