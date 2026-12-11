import type { UpdateParkingLocationBody } from "./types";

/**
 * Whether an emptied address note is sent as `addressNote: null` to clear it.
 *
 * Contract (confirmed by Ode): omitted = unchanged, `null` = cleared, `""` would be
 * stored as an empty string, so the admin UI never sends `""`.
 *
 * TODO(Ode): set to `true` once the OpenAPI of PATCH /parking-locations/{id} allows
 * `null` for `addressNote` (today the request schema only says `type: string`).
 */
export const ADDRESS_NOTE_CLEAR_ENABLED: boolean = false;

/**
 * The `addressNote` value to put in a PATCH body, or `undefined` to leave the field out.
 * `input` is what the user typed or what a caller passed; `null` asks to clear.
 */
export function toAddressNotePatch(
  input: string | null, clearEnabled = ADDRESS_NOTE_CLEAR_ENABLED,
): string | null | undefined {
  const note = input?.trim() ?? "";
  if (note !== "") return note;
  return clearEnabled ? null : undefined;
}

/**
 * PATCH body as it may be sent to the server: `addressNote` is trimmed, never `""`,
 * and `null` only when clearing is enabled.
 */
export function toLocationPatch(
  body: UpdateParkingLocationBody, clearEnabled = ADDRESS_NOTE_CLEAR_ENABLED,
): UpdateParkingLocationBody {
  const patch: UpdateParkingLocationBody = {};
  if (body.name !== undefined) patch.name = body.name;
  if (body.status !== undefined) patch.status = body.status;
  if (body.addressNote !== undefined) {
    const note = toAddressNotePatch(body.addressNote, clearEnabled);
    if (note !== undefined) patch.addressNote = note;
  }
  return patch;
}
