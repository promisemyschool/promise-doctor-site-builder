/** Entry point for the API: validation only, nothing that needs React or CSS. */
export { validateSectionData, validateTheme, isSafeLink, isCssColor } from './validate';
export type { ValidationResult } from './validate';
export { normalizeSectionType } from './section-type';
export { findSectionPost, pathSlug } from './section-post';
