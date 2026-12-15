/** What every card of one timeline needs from its page. */
export interface TimelineView {
  projectId: string;
  /** What the rikma's amounts are stored in. */
  currency: string | null;
  /** A person's name in the reader's script; the neutral word when they are not known. */
  name: (id: string | null | undefined) => string;
  /** An hour of the day. */
  time: (iso: string) => string;
  /** A whole date. */
  date: (iso: string) => string;
  number: (n: number) => string;
}
