/**
 * How a "Book appointment" button books, decided once per request on the server:
 *  • online: online booking is open, so buttons go to /book
 *  • call:   online booking is closed (no Supabase / unverified hours), so buttons call the salon
 * null when neither is possible (no phone number either): booking buttons are hidden.
 */
export type BookAction = { kind: "online" } | { kind: "call"; href: string; phones: string[] };
