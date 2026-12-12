import { getLocale } from "@/i18n/server";
import { makeTr } from "./words";

export const getTr = async () => makeTr(await getLocale());
