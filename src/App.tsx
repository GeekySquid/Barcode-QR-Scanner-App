import { useCallback } from 'react';
import { useScanStorage } from '@/hooks/useScanStorage';
import { Scanner } from '@/sections/Scanner';
import { DataTable } from '@/sections/DataTable';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { ScanBarcode, Database, Github } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import './App.css';

function App() {
  const {
    scans,
    isLoaded,
    addScan,
    removeScan,
    clearAll,
    updateNotes,
    exportToJSON,
    importFromJSON,
  } = useScanStorage();

  const handleScan = useCallback(
    (code: string, format: string) => {
      // Check for duplicates
      const isDuplicate = scans.some((item) => item.code === code);
      if (isDuplicate) {
        toast.info('Duplicate code detected', {
          description: `"${code}" has already been scanned`,
        });
        return;
      }

      addScan(code, format);
      toast.success('Code scanned successfully!', {
        description: `${format}: "${code.substring(0, 30)}${code.length > 30 ? '...' : ''}"`,
      });
    },
    [scans, addScan]
  );

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-primary p-2 rounded-lg">
                <ScanBarcode className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold">Barcode & QR Scanner</h1>
                <p className="text-xs text-muted-foreground">
                  Scan, store, and manage your codes
                </p>
              </div>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="gap-2"
              >
                <Github className="h-4 w-4" />
                <span className="hidden sm:inline">GitHub</span>
              </a>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <Tabs defaultValue="scanner" className="space-y-6">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2">
            <TabsTrigger value="scanner" className="gap-2">
              <ScanBarcode className="h-4 w-4" />
              Scanner
            </TabsTrigger>
            <TabsTrigger value="data" className="gap-2">
              <Database className="h-4 w-4" />
              Data ({scans.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="scanner" className="space-y-6">
            <Scanner onScan={handleScan} />
          </TabsContent>

          <TabsContent value="data" className="space-y-6">
            <DataTable
              scans={scans}
              onRemove={removeScan}
              onClear={clearAll}
              onUpdateNotes={updateNotes}
              onExport={exportToJSON}
              onImport={importFromJSON}
            />
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t mt-auto">
        <div className="container mx-auto px-4 py-4">
          <p className="text-center text-sm text-muted-foreground">
            Data is stored locally in your browser. Export to JSON to backup.
          </p>
        </div>
      </footer>

      <Toaster position="bottom-right" richColors />
    </div>
  );
}

export default App;
