// Public-site settings shared by the landing page and the legal/contact pages.

// Before review, confirm address and complaint handling requirements, database
// hosting and retention, liability, jurisdiction and any separate pilot terms.
export const LEGAL_PAGES_REVIEWED = false;
export const LEGAL_PAGES_UPDATED = "31 December 2026";

export const OPERATOR_NAME = "Ankit Sharma";
export const OPERATOR_LOCATION = "Shimla, Himachal Pradesh, India";
export const CONTACT_EMAIL =
    process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "itsankit848@gmail.com";
