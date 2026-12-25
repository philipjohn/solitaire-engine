import type { ReactNode } from "react";

/** The marker where a pile has no cards. */
const EmptyPile = ({ children }: { children?: ReactNode }) => (
  <div className="card card--placeholder">
    <div className="card__placeholder-text">{children}</div>
  </div>
);

export default EmptyPile;
