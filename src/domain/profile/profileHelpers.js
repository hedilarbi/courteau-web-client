const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Retourne l'initiale sécurisée d'un utilisateur (compatible comptes sans courriel).
 * @param {{ email?: string|null, name?: string|null }|null|undefined} user
 * @returns {string}
 */
export function getUserInitial(user) {
  const emailInitial = String(user?.email || "")
    .trim()
    .charAt(0);
  if (emailInitial) return emailInitial.toUpperCase();

  const nameInitial = String(user?.name || "")
    .trim()
    .charAt(0);
  if (nameInitial) return nameInitial.toUpperCase();

  return "A";
}

/**
 * Formate une date de naissance pour un champ HTML <input type="date">.
 * @param {string|Date|null|undefined} value
 * @returns {string}
 */
export function formatDobForInput(value) {
  if (!value) return "";
  if (typeof value === "string") {
    const trimmed = value.trim();
    const prefixMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
    if (prefixMatch) return prefixMatch[1];
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().split("T")[0];
}

function validateDobValue(dob) {
  const trimmed = String(dob || "").trim();
  if (!trimmed) return "";
  if (!DATE_ONLY_REGEX.test(trimmed)) return "Format de date invalide.";
  const parsed = new Date(`${trimmed}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return "Date de naissance invalide.";
  if (parsed.getTime() > Date.now()) {
    return "La date de naissance ne peut pas être dans le futur.";
  }
  return "";
}

/**
 * Valide le formulaire d'édition de profil sans bloquer les champs optionnels ou en lecture seule.
 * @param {{ name?: string, email?: string, dob?: string }} values
 * @returns {Record<string, string>}
 */
export function validateProfileForm(values) {
  const errors = {};
  const name = String(values?.name || "").trim();
  const email = String(values?.email || "").trim();

  if (!name) errors.name = "Le nom est requis.";

  if (!email) {
    errors.email = "L'email est requis.";
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = "Format d'email invalide.";
  }

  const dobError = validateDobValue(values?.dob);
  if (dobError) errors.dob = dobError;

  return errors;
}

/**
 * Construit le payload API pour la mise à jour du profil utilisateur.
 * @param {{ name?: string, email?: string, dob?: string }} values
 * @returns {{ name: string, email: string, date_of_birth?: string }}
 */
export function buildUpdateProfilePayload(values) {
  const payload = {
    name: String(values?.name || "").trim(),
    email: String(values?.email || "").trim(),
  };
  const dob = String(values?.dob || "").trim();
  if (dob) {
    payload.date_of_birth = dob;
  }
  return payload;
}
