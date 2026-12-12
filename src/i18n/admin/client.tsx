"use client";

import { createContext, useContext } from "react";
import { type Tr, makeTr } from "./words";

const Context = createContext<Tr>(makeTr("az"));

export function AdminI18n({ locale, children }: { locale: string; children: React.ReactNode }) {
  return <Context value={makeTr(locale)}>{children}</Context>;
}

export const useTr = () => useContext(Context);

/** Admin mətni: açar azərbaycanca sətrin özüdür, tərcüməsi yoxdursa olduğu kimi qalır. */
export function T({ children }: { children: string }) {
  return useTr()(children);
}
