// Public-site settings shared by the landing page and the legal/contact pages.

// The owner approved the early-access wording. This flag controls the draft notice.
export const LEGAL_PAGES_REVIEWED = true;
export const LEGAL_PAGES_UPDATED = "31 December 2026";

export const OPERATOR_NAME = "Ankit Sharma";
export const OPERATOR_LOCATION = "Shimla, Himachal Pradesh, India";
export const CONTACT_EMAIL =
    process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "itsankit848@gmail.com";
