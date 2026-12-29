/** Server only. The public signals page stays off unless this is exactly "true". */
export const signalsArePublic = () => process.env.FEATURE_PUBLIC_SIGNALS === "true";
