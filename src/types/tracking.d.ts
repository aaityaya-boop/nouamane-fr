export {};

declare global {
  interface Window {
    dataLayer: any[];
    ttq?: any;
  }
}
