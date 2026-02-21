import { useState, useRef } from 'react';
import type { ScannedItem } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Search,
  Trash2,
  FileDown,
  FileUp,
  MoreVertical,
  Edit2,
  Database,
  Barcode,
  QrCode,
  Calendar,
  Hash,
} from 'lucide-react';

interface DataTableProps {
  scans: ScannedItem[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onUpdateNotes: (id: string, notes: string) => void;
  onExport: () => void;
  onImport: (file: File) => Promise<void>;
}

export function DataTable({
  scans,
  onRemove,
  onClear,
  onUpdateNotes,
  onExport,
  onImport,
}: DataTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNotes, setEditNotes] = useState('');
  const [, setViewingItem] = useState<ScannedItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredScans = scans.filter(
    (item) =>
      item.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.format.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.notes?.toLowerCase() || '').includes(searchQuery.toLowerCase())
  );

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        await onImport(file);
        alert('Data imported successfully!');
      } catch (error) {
        alert('Failed to import data. Please check the file format.');
      }
      e.target.value = '';
    }
  };

  const startEditing = (item: ScannedItem) => {
    setEditingId(item.id);
    setEditNotes(item.notes || '');
  };

  const saveNotes = () => {
    if (editingId) {
      onUpdateNotes(editingId, editNotes);
      setEditingId(null);
      setEditNotes('');
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  const getFormatIcon = (format: string) => {
    const lowerFormat = format.toLowerCase();
    if (lowerFormat.includes('qr')) {
      return <QrCode className="h-4 w-4" />;
    }
    return <Barcode className="h-4 w-4" />;
  };

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Database className="h-5 w-5" />
            Scanned Data ({scans.length})
          </CardTitle>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onExport}
              disabled={scans.length === 0}
              className="gap-1"
            >
              <FileDown className="h-4 w-4" />
              Export JSON
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleImportClick}
              className="gap-1"
            >
              <FileUp className="h-4 w-4" />
              Import
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={onClear}
              disabled={scans.length === 0}
              className="gap-1"
            >
              <Trash2 className="h-4 w-4" />
              Clear All
            </Button>
          </div>
        </div>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".json"
          className="hidden"
        />
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by code, format, or notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Table */}
        {filteredScans.length > 0 ? (
          <div className="rounded-md border overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">
                      <Hash className="h-4 w-4" />
                    </TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead className="w-[120px]">Format</TableHead>
                    <TableHead className="w-[160px]">
                      <Calendar className="h-4 w-4 inline mr-1" />
                      Time
                    </TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredScans.map((item, index) => (
                    <TableRow key={item.id}>
                      <TableCell className="text-muted-foreground text-sm">
                        {filteredScans.length - index}
                      </TableCell>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                            <button
                              onClick={() => setViewingItem(item)}
                              className="text-left font-mono text-sm hover:text-primary hover:underline cursor-pointer max-w-[200px] truncate"
                            >
                              {item.code}
                            </button>
                          </DialogTrigger>
                          <DialogContent className="max-w-md">
                            <DialogHeader>
                              <DialogTitle className="flex items-center gap-2">
                                {getFormatIcon(item.format)}
                                Scanned Code Details
                              </DialogTitle>
                              <DialogDescription>
                                Full information about the scanned item
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 pt-4">
                              <div>
                                <label className="text-xs text-muted-foreground">Code</label>
                                <code className="block mt-1 p-3 bg-muted rounded-lg font-mono text-sm break-all">
                                  {item.code}
                                </code>
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="text-xs text-muted-foreground">Format</label>
                                  <Badge className="mt-1 block w-fit">{item.format}</Badge>
                                </div>
                                <div>
                                  <label className="text-xs text-muted-foreground">Scanned At</label>
                                  <p className="mt-1 text-sm">{formatDate(item.timestamp)}</p>
                                </div>
                              </div>
                              {item.notes && (
                                <div>
                                  <label className="text-xs text-muted-foreground">Notes</label>
                                  <p className="mt-1 text-sm">{item.notes}</p>
                                </div>
                              )}
                            </div>
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="gap-1">
                          {getFormatIcon(item.format)}
                          {item.format}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(item.timestamp)}
                      </TableCell>
                      <TableCell>
                        {editingId === item.id ? (
                          <div className="flex gap-2">
                            <Input
                              value={editNotes}
                              onChange={(e) => setEditNotes(e.target.value)}
                              placeholder="Add notes..."
                              className="h-8 text-sm"
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveNotes();
                                if (e.key === 'Escape') {
                                  setEditingId(null);
                                  setEditNotes('');
                                }
                              }}
                            />
                            <Button size="sm" className="h-8 px-2" onClick={saveNotes}>
                              Save
                            </Button>
                          </div>
                        ) : (
                          <span
                            className="text-sm text-muted-foreground cursor-pointer hover:text-foreground"
                            onClick={() => startEditing(item)}
                          >
                            {item.notes || (
                              <span className="italic opacity-50">Click to add notes...</span>
                            )}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => startEditing(item)}>
                              <Edit2 className="h-4 w-4 mr-2" />
                              Edit Notes
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => onRemove(item.id)}
                              className="text-destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Database className="h-12 w-12 text-muted-foreground opacity-30 mb-4" />
            <p className="text-muted-foreground">
              {searchQuery ? 'No matching items found' : 'No scanned data yet'}
            </p>
            <p className="text-sm text-muted-foreground opacity-70 mt-1">
              {searchQuery
                ? 'Try a different search term'
                : 'Use the scanner above to add items'}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
