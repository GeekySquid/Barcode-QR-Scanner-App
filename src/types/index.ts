export interface ScannedItem {
  id: string;
  code: string;
  format: string;
  timestamp: number;
  notes?: string;
}

export interface ScanData {
  items: ScannedItem[];
  lastUpdated: number;
}
