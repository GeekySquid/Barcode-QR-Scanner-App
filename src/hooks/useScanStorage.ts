import { useState, useEffect, useCallback } from 'react';
import type { ScannedItem, ScanData } from '@/types';

const STORAGE_KEY = 'barcode_scanner_data';

export function useScanStorage() {
  const [scans, setScans] = useState<ScannedItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load data from localStorage on mount
  useEffect(() => {
    const loadData = () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const data: ScanData = JSON.parse(stored);
          setScans(data.items || []);
        }
      } catch (error) {
        console.error('Failed to load scan data:', error);
      }
      setIsLoaded(true);
    };
    loadData();
  }, []);

  // Save data to localStorage whenever scans change
  useEffect(() => {
    if (isLoaded) {
      const data: ScanData = {
        items: scans,
        lastUpdated: Date.now(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  }, [scans, isLoaded]);

  const addScan = useCallback((code: string, format: string, notes?: string) => {
    const newItem: ScannedItem = {
      id: crypto.randomUUID(),
      code,
      format,
      timestamp: Date.now(),
      notes,
    };
    setScans((prev) => [newItem, ...prev]);
    return newItem;
  }, []);

  const removeScan = useCallback((id: string) => {
    setScans((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    if (confirm('Are you sure you want to delete all scanned items?')) {
      setScans([]);
    }
  }, []);

  const updateNotes = useCallback((id: string, notes: string) => {
    setScans((prev) =>
      prev.map((item) => (item.id === id ? { ...item, notes } : item))
    );
  }, []);

  const exportToJSON = useCallback(() => {
    const data: ScanData = {
      items: scans,
      lastUpdated: Date.now(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `barcode-scans-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [scans]);

  const importFromJSON = useCallback((file: File): Promise<void> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data: ScanData = JSON.parse(e.target?.result as string);
          if (data.items && Array.isArray(data.items)) {
            setScans(data.items);
            resolve();
          } else {
            reject(new Error('Invalid JSON format'));
          }
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }, []);

  return {
    scans,
    isLoaded,
    addScan,
    removeScan,
    clearAll,
    updateNotes,
    exportToJSON,
    importFromJSON,
  };
}
