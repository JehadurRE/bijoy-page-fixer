export type ExtensionRequest =
  | { type: "FIX" }
  | { type: "RESTORE" }
  | { type: "STATUS" }
  | { type: "CONVERT_SELECTION" };

export type PageStatus = {
  ok: true;
  fixed: number;
  hostname: string;
};

export const AUTO_FIX_KEY = "autoFixDomains";

export type AutoFixSettings = {
  [AUTO_FIX_KEY]: string[];
};
