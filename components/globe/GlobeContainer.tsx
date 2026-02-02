"use client";

import { useState, useEffect } from "react";
import { GlobeVisualization } from "./GlobeVisualization";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, Globe as GlobeIcon } from "lucide-react";

interface GlobeContainerProps {
  height?: number;
  onSiteClick?: (siteId: string) => void;
}

function checkWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;

  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    return gl !== null;
  } catch {
    return false;
  }
}

export function GlobeContainer({ height = 400, onSiteClick }: GlobeContainerProps) {
  const [isClient, setIsClient] = useState(false);
  const [hasWebGL, setHasWebGL] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setIsClient(true);
    setHasWebGL(checkWebGLSupport());
  }, []);

  // Loading state
  if (!isClient) {
    return (
      <div className="relative" style={{ height }}>
        <Skeleton className="w-full h-full rounded-lg" />
        <div className="absolute inset-0 flex items-center justify-center">
          <GlobeIcon className="h-12 w-12 text-muted-foreground/50 animate-pulse" />
        </div>
      </div>
    );
  }

  // WebGL not supported
  if (!hasWebGL) {
    return (
      <div
        className="w-full rounded-lg border bg-muted/50 flex flex-col items-center justify-center gap-4"
        style={{ height }}
      >
        <AlertTriangle className="h-12 w-12 text-yellow-500" />
        <div className="text-center">
          <p className="font-medium">WebGL Not Supported</p>
          <p className="text-sm text-muted-foreground">
            Your browser does not support 3D graphics required for the globe visualization.
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (hasError) {
    return (
      <div
        className="w-full rounded-lg border bg-muted/50 flex flex-col items-center justify-center gap-4"
        style={{ height }}
      >
        <AlertTriangle className="h-12 w-12 text-red-500" />
        <div className="text-center">
          <p className="font-medium">Failed to Load Globe</p>
          <p className="text-sm text-muted-foreground">
            An error occurred while loading the 3D visualization.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <GlobeVisualization height={height} onSiteClick={onSiteClick} />
      {/* Legend overlay */}
      <div className="absolute bottom-4 left-4 bg-slate-900/90 backdrop-blur-sm rounded-lg border border-slate-700 p-3 text-xs text-white">
        <div className="font-medium mb-2 text-slate-200">Site Status</div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span className="text-slate-100">Active</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <span className="text-slate-100">Maintenance</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <span className="text-slate-100">Inactive</span>
          </div>
        </div>
      </div>
    </div>
  );
}
