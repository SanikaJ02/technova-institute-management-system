// The backend uses MongoDB ObjectId for every id. This module converts whatever
// the API sends into a plain 24-character hex string that the UI can use in
// URLs, <select> values and request bodies.
//
//   "665f1c2e9b1e8a3d4c5b6a70"                -> used as is
//   { "$oid": "665f1c2e9b1e8a3d4c5b6a70" }    -> unwrapped
//   { "timestamp": 1717..., "date": "..." }   -> CANNOT be converted (flagged)

import { useSyncExternalStore } from "react";

const HEX_24 = /^[0-9a-fA-F]{24}$/;

export const isObjectId = (value) =>
    typeof value === "string" && HEX_24.test(value);

// ---- tiny external store so the layout can warn about unusable ids ----
let idProblem = false;
const listeners = new Set();

function flagIdProblem() {
    if (idProblem) return;
    idProblem = true;
    listeners.forEach((l) => l());
}

export function useIdProblem() {
    return useSyncExternalStore(
        (cb) => {
            listeners.add(cb);
            return () => listeners.delete(cb);
        },
        () => idProblem
    );
}

export function toId(value) {
    if (value === null || value === undefined) return null;

    if (typeof value === "string") return value;

    if (typeof value === "object") {
        if (typeof value.$oid === "string") return value.$oid;
        if (typeof value.hexString === "string") return value.hexString;
        if (typeof value.id === "string") return value.id;

        // e.g. { timestamp, date } - the hex value is not recoverable
        flagIdProblem();
        return null;
    }

    return String(value);
}

// The first 4 bytes of an ObjectId are its creation time (seconds since epoch)
export function idToDate(id) {
    if (!isObjectId(id)) return null;
    return new Date(parseInt(id.slice(0, 8), 16) * 1000);
}

export const indexById = (list) =>
    Object.fromEntries((list || []).map((item) => [item.id, item]));
