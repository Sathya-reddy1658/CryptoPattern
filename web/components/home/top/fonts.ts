import { Instrument_Serif, JetBrains_Mono } from "next/font/google";

// Both are under the SIL Open Font License and come from our own server. Only the top of the home page uses them.
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", display: "swap", variable: "--font-serif" });
const mono = JetBrains_Mono({ subsets: ["latin"], display: "swap", variable: "--font-mono" });

export const topFonts = `${serif.variable} ${mono.variable}`;
