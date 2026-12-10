import { createContext, useContext, type ReactNode } from "react";

export type Pane = { focused: boolean; inset?: ReactNode };

export const PaneContext = createContext<Pane>({ focused: true });

export const usePane = () => useContext(PaneContext);
