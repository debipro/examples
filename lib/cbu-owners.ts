/**
 * Rules for CBU identification: who owns the bank account a customer entered.
 *
 * With identification, Debi looks the CBU or alias up and returns the owners in
 * `cbu.identification.owners` when the payment method is read with the secret
 * key. The browser token never carries them. Pure, so it's easy to test.
 */

export type CbuOwner = {
  /** The owner's CUIT or CUIL, 11 digits. */
  id?: string | null;
  display_name?: string | null;
};

export type IdentifiedCbu = {
  cbu?: { identification?: { owners?: CbuOwner[] | null } | null } | null;
};

/**
 * What to tell a customer whose DNI or CUIT isn't an owner of the account.
 * It doesn't name the owners: anyone can type an alias in a public form.
 */
export const NOT_THE_OWNER = "La cuenta no está a nombre del DNI o CUIT que ingresaste. Usá una cuenta propia o mandanos un mail a miempresa@test.com con tu DNI para verificar tu caso.";

/** Owners Debi identified for a CBU payment method. Empty when identification isn't available. */
export function cbuOwners(method: IdentifiedCbu): CbuOwner[] {
  return method.cbu?.identification?.owners ?? [];
}

/**
 * Whether the DNI or CUIT the customer typed belongs to one of the owners.
 * A CUIT must match exactly; a DNI matches the 8 digits in the middle of the
 * owner's CUIT. With no owners there is nothing to compare, so it passes.
 */
export function isOwnedBy(owners: CbuOwner[], identificationNumber: string): boolean {
  if (owners.length === 0) {
    return true;
  }
  const digits = identificationNumber.replace(/\D/g, "");
  return owners.some((owner) => {
    const cuit = owner.id?.replace(/\D/g, "") ?? "";
    if (cuit.length !== 11) {
      return false;
    }
    if (digits.length === 11) {
      return digits === cuit;
    }
    return digits.length <= 8 && digits.padStart(8, "0") === cuit.slice(2, 10);
  });
}

/** Owners' names for display, for example "Ferretería del Norte S.A. y Juan Pérez". */
export function ownerNames(owners: CbuOwner[]): string | null {
  const names = owners.map((owner) => owner.display_name?.trim()).filter((name): name is string => Boolean(name));
  if (names.length === 0) {
    return null;
  }
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} y ${names.at(-1)}`;
}
