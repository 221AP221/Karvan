import path from "node:path";
import { Font } from "@react-pdf/renderer";

// Standart PDF şriftlərində ə, ğ, ı, ş hərfləri yoxdur.
const fonts = path.join(process.cwd(), "assets/fonts");
Font.register({
  family: "DejaVu Sans",
  fonts: [
    { src: path.join(fonts, "DejaVuSans.ttf") },
    { src: path.join(fonts, "DejaVuSans-Bold.ttf"), fontWeight: 700 },
  ],
});
Font.registerHyphenationCallback((word) => [word]);
