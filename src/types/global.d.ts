// Global type declarations

declare global {
  interface Window {
    __USER_ID__?: string;
  }
  
  interface PerformanceEntry {
    type?: string;
    redirectCount?: number;
    transferSize?: number;
  }
}

export {};