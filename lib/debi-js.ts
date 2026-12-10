/**
 * Loader and types for the Debi browser SDK (debi-js).
 *
 * The SDK is served from https://js.debi.pro/v1/ and is evergreen: Debi ships
 * fixes and new payment methods there without you redeploying. It tokenizes
 * card and CBU data in the browser with your publishable key, so raw card
 * numbers never reach your server. The types below cover what these examples use.
 */

const SDK_URL = "https://js.debi.pro/v1/";

export type DebiPaymentMethodType = "card" | "cbu";

export type DebiError = {
  code: string;
  message: string;
};

export type DebiElementState = {
  type: DebiPaymentMethodType | null;
  complete: boolean;
  empty: boolean;
  error: DebiError | null;
};

export type DebiElement = {
  mount: (target: string | Element) => DebiElement;
  unmount: () => void;
  on: (event: "change", listener: (state: DebiElementState) => void) => () => void;
};

export type DebiElements = {
  create: (type: "payment-method", options?: Record<string, unknown>) => DebiElement;
};

export type DebiPaymentToken = {
  id: string;
  type: DebiPaymentMethodType;
  card?: { last_four_digits?: string; network?: string };
  cbu?: { last_four_digits?: string; bank?: string };
};

export type DebiClient = {
  elements: (options?: Record<string, unknown>) => DebiElements;
  confirmPaymentMethod: (
    element: DebiElement,
  ) => Promise<{ token: DebiPaymentToken; error?: undefined } | { token?: undefined; error: DebiError }>;
};

type DebiConstructor = new (publishableKey: string) => DebiClient;

declare global {
  interface Window {
    Debi?: DebiConstructor;
  }
}

let loading: Promise<DebiConstructor> | null = null;

/** Adds the SDK script once per page and resolves with `window.Debi`. */
export function loadDebiSdk(): Promise<DebiConstructor> {
  if (window.Debi) {
    return Promise.resolve(window.Debi);
  }
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SDK_URL;
    script.async = true;
    script.onload = () => (window.Debi ? resolve(window.Debi) : reject(new Error("El SDK de Debi no se inicializó.")));
    script.onerror = () => {
      loading = null;
      reject(new Error("No se pudo cargar el SDK de Debi."));
    };
    document.head.appendChild(script);
  });
  return loading;
}
