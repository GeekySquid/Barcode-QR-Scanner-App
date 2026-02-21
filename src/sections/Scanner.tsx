import { useEffect, useRef, useState, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import type { CameraDevice } from 'html5-qrcode';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ScanLine,
  Camera,
  CameraOff,
  Flashlight,
  FlashlightOff,
  SwitchCamera,
  Smartphone,
  Monitor,
} from 'lucide-react';

interface ScannerProps {
  onScan: (code: string, format: string) => void;
}

export function Scanner({ onScan }: ScannerProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [hasCamera, setHasCamera] = useState(false);
  const [lastScan, setLastScan] = useState<{ code: string; format: string } | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [cameraId, setCameraId] = useState<string | null>(null);
  const [isLoadingCameras, setIsLoadingCameras] = useState(true);

  // Detect camera type from label
  const getCameraType = (label: string): 'back' | 'front' | 'unknown' => {
    const lowerLabel = label.toLowerCase();
    if (lowerLabel.includes('back') || lowerLabel.includes('rear') || lowerLabel.includes('environment')) {
      return 'back';
    }
    if (lowerLabel.includes('front') || lowerLabel.includes('user') || lowerLabel.includes('selfie')) {
      return 'front';
    }
    return 'unknown';
  };

  // Get camera display name
  const getCameraDisplayName = (camera: CameraDevice): string => {
    const type = getCameraType(camera.label);
    if (type === 'back') return 'Back Camera';
    if (type === 'front') return 'Front Camera';
    return camera.label || 'Unknown Camera';
  };

  // Find back camera ID
  const findBackCamera = useCallback((cameraList: CameraDevice[]): string | null => {
    // First try to find a camera with "back" in the label
    const backCamera = cameraList.find((cam) => getCameraType(cam.label) === 'back');
    if (backCamera) return backCamera.id;
    
    // Fallback to the last camera (often back camera on mobile)
    if (cameraList.length > 1) {
      return cameraList[cameraList.length - 1].id;
    }
    
    // Final fallback to first camera
    return cameraList[0]?.id || null;
  }, []);

  // Load cameras on mount
  useEffect(() => {
    const loadCameras = async () => {
      setIsLoadingCameras(true);
      try {
        const cameraList = await Html5Qrcode.getCameras();
        if (cameraList.length > 0) {
          setCameras(cameraList);
          setHasCamera(true);
          // Prefer back camera by default
          const preferredCamera = findBackCamera(cameraList);
          setCameraId(preferredCamera);
        } else {
          setHasCamera(false);
        }
      } catch (err) {
        console.error('Error getting cameras:', err);
        setHasCamera(false);
      }
      setIsLoadingCameras(false);
    };
    loadCameras();
  }, [findBackCamera]);

  const startScanner = useCallback(async () => {
    if (!containerRef.current || !cameraId) return;

    try {
      const scanner = new Html5Qrcode('scanner-container');
      scannerRef.current = scanner;

      await scanner.start(
        cameraId,
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
        },
        (decodedText, decodedResult) => {
          // Success callback
          const format = decodedResult.result.format?.formatName || 'UNKNOWN';
          setLastScan({ code: decodedText, format });
          onScan(decodedText, format);
        },
        () => {
          // Error callback - ignore scan errors (no code found)
        }
      );

      setIsScanning(true);
    } catch (error) {
      console.error('Failed to start scanner:', error);
      alert('Failed to start camera. Please ensure camera permissions are granted.');
    }
  }, [cameraId, onScan]);

  const stopScanner = useCallback(async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        await scannerRef.current.clear();
        scannerRef.current = null;
        setIsScanning(false);
        setTorchOn(false);
      } catch (error) {
        console.error('Error stopping scanner:', error);
      }
    }
  }, []);

  const toggleTorch = useCallback(async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.applyVideoConstraints({
          // @ts-ignore - advanced constraints for torch
          advanced: [{ torch: !torchOn }],
        });
        setTorchOn(!torchOn);
      } catch (error) {
        console.error('Torch not supported:', error);
        alert('Flashlight not supported on this device');
      }
    }
  }, [torchOn]);

  const switchCamera = useCallback(async (newCameraId: string) => {
    const wasScanning = isScanning;
    
    // Stop current scanner if running
    if (scannerRef.current) {
      await stopScanner();
    }
    
    setCameraId(newCameraId);
    
    // Restart scanner if it was running
    if (wasScanning) {
      // Small delay to ensure state updates
      setTimeout(() => {
        startScanner();
      }, 100);
    }
  }, [isScanning, stopScanner, startScanner]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const currentCamera = cameras.find((cam) => cam.id === cameraId);
  const cameraType = currentCamera ? getCameraType(currentCamera.label) : 'unknown';

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <ScanLine className="h-5 w-5" />
          Barcode & QR Scanner
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Camera Selection */}
        {cameras.length > 1 && (
          <div className="flex items-center gap-2">
            <Select
              value={cameraId || ''}
              onValueChange={switchCamera}
              disabled={isScanning}
            >
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Select camera" />
              </SelectTrigger>
              <SelectContent>
                {cameras.map((camera) => {
                  const type = getCameraType(camera.label);
                  return (
                    <SelectItem key={camera.id} value={camera.id}>
                      <div className="flex items-center gap-2">
                        {type === 'back' ? (
                          <Smartphone className="h-4 w-4" />
                        ) : type === 'front' ? (
                          <Monitor className="h-4 w-4" />
                        ) : (
                          <Camera className="h-4 w-4" />
                        )}
                        {getCameraDisplayName(camera)}
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            {isScanning && (
              <Badge variant="secondary" className="gap-1 whitespace-nowrap">
                {cameraType === 'back' ? (
                  <><Smartphone className="h-3 w-3" /> Back</>
                ) : cameraType === 'front' ? (
                  <><Monitor className="h-3 w-3" /> Front</>
                ) : (
                  <><Camera className="h-3 w-3" /> Camera</>
                )}
              </Badge>
            )}
          </div>
        )}

        {/* Scanner Viewport */}
        <div className="relative mx-auto aspect-square max-w-sm overflow-hidden rounded-lg border bg-black">
          <div
            id="scanner-container"
            ref={containerRef}
            className="h-full w-full"
          />
          
          {/* Scan overlay when not scanning */}
          {!isScanning && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white">
              <Camera className="mb-4 h-16 w-16 opacity-50" />
              <p className="text-sm opacity-70">
                {isLoadingCameras ? 'Loading cameras...' : 'Camera is off'}
              </p>
              {cameraType === 'back' && (
                <p className="text-xs opacity-50 mt-2 flex items-center gap-1">
                  <Smartphone className="h-3 w-3" />
                  Using back camera
                </p>
              )}
            </div>
          )}

          {/* Scan corner markers */}
          {isScanning && (
            <>
              <div className="absolute left-4 top-4 h-8 w-8 border-l-4 border-t-4 border-green-500" />
              <div className="absolute right-4 top-4 h-8 w-8 border-r-4 border-t-4 border-green-500" />
              <div className="absolute bottom-4 left-4 h-8 w-8 border-b-4 border-l-4 border-green-500" />
              <div className="absolute bottom-4 right-4 h-8 w-8 border-b-4 border-r-4 border-green-500" />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="h-64 w-64 border border-green-500/30 rounded-lg" />
              </div>
              {/* Camera indicator */}
              <div className="absolute top-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                {cameraType === 'back' ? (
                  <><Smartphone className="h-3 w-3" /> Back</>
                ) : cameraType === 'front' ? (
                  <><Monitor className="h-3 w-3" /> Front</>
                ) : (
                  <><Camera className="h-3 w-3" /> Cam</>
                )}
              </div>
            </>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-wrap justify-center gap-2">
          {!isScanning ? (
            <Button
              onClick={startScanner}
              disabled={!hasCamera || isLoadingCameras}
              className="gap-2"
            >
              <Camera className="h-4 w-4" />
              Start Scanning
            </Button>
          ) : (
            <>
              <Button onClick={stopScanner} variant="destructive" className="gap-2">
                <CameraOff className="h-4 w-4" />
                Stop
              </Button>
              {cameras.length > 1 && (
                <Button
                  onClick={() => {
                    const currentIndex = cameras.findIndex((cam) => cam.id === cameraId);
                    const nextIndex = (currentIndex + 1) % cameras.length;
                    switchCamera(cameras[nextIndex].id);
                  }}
                  variant="outline"
                  className="gap-2"
                >
                  <SwitchCamera className="h-4 w-4" />
                  Switch
                </Button>
              )}
              <Button
                onClick={toggleTorch}
                variant="outline"
                className="gap-2"
              >
                {torchOn ? (
                  <><FlashlightOff className="h-4 w-4" /> Flash Off</>
                ) : (
                  <><Flashlight className="h-4 w-4" /> Flash On</>
                )}
              </Button>
            </>
          )}
        </div>

        {/* Last Scan Result */}
        {lastScan && (
          <div className="rounded-lg border bg-muted p-3">
            <p className="text-xs text-muted-foreground mb-1">Last Scanned:</p>
            <div className="flex items-center gap-2 flex-wrap">
              <code className="text-sm font-mono bg-background px-2 py-1 rounded flex-1 break-all">
                {lastScan.code}
              </code>
              <Badge variant="secondary">{lastScan.format}</Badge>
            </div>
          </div>
        )}

        {!hasCamera && !isLoadingCameras && (
          <p className="text-center text-sm text-destructive">
            No camera detected. Please connect a camera and refresh the page.
          </p>
        )}

        {/* Camera info */}
        {cameras.length > 0 && (
          <p className="text-center text-xs text-muted-foreground">
            {cameras.length} camera{cameras.length > 1 ? 's' : ''} detected
            {cameraType === 'back' && ' • Using back camera for best scanning'}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
