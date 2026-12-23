// Public-site settings shared by the landing page and the legal/contact pages.

/**
 * The privacy and terms pages are DRAFTS written without legal review. While
 * this is false they show a visible "draft" banner and a list of what still
 * needs checking. Flip it only after the owner (ideally with a lawyer) has
 * reviewed and filled in every [bracketed] placeholder.
 */
export const LEGAL_PAGES_REVIEWED = false;

/** Date shown as "Last updated" on the legal pages. Update with each change. */
export const LEGAL_PAGES_UPDATED = "23 December 2026";

/**
 * The public contact address. Set NEXT_PUBLIC_CONTACT_EMAIL in the Vercel
 * project; the contact page says it isn't set yet rather than invent one.
 */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null;

/** Placeholder for the legal name of the business that runs AssetLane. */
export const OPERATOR_NAME = "[registered business name]";
