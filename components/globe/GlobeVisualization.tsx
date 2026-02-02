"use client";

import dynamic from "next/dynamic";
import { useRef, useEffect, useMemo, useState, useCallback } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

// Dynamic import required - react-globe.gl uses WebGL which only works client-side
const Globe = dynamic(() => import("react-globe.gl"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-950 rounded-lg">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  ),
});

interface SitePoint {
  lat: number;
  lng: number;
  name: string;
  code: string;
  city: string;
  state: string;
  country: string;
  assetCount: number;
  status: string;
  id: string;
}

interface GlobeVisualizationProps {
  height?: number;
  onSiteClick?: (siteId: string) => void;
}

export function GlobeVisualization({ height = 400, onSiteClick }: GlobeVisualizationProps) {
  const globeRef = useRef<any>(null);
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);

  const sites = useQuery(api.sites.list, {});
  const assets = useQuery(api.assets.list, {});

  // Ensure we're on the client
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Transform data for globe
  const points: SitePoint[] = useMemo(() => {
    if (!sites) return [];
    return sites
      .filter((site) => site.location.coordinates)
      .map((site) => ({
        lat: site.location.coordinates!.lat,
        lng: site.location.coordinates!.lng,
        name: site.name,
        code: site.code,
        city: site.location.city,
        state: site.location.state,
        country: site.location.country,
        assetCount: assets?.filter((a) => a.siteId === site._id).length || 0,
        status: site.status,
        id: site._id,
      }));
  }, [sites, assets]);

  // Configure auto-rotate after mount
  useEffect(() => {
    if (globeRef.current) {
      const controls = globeRef.current.controls();
      if (controls) {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.3;
        controls.enableZoom = true;
        controls.minDistance = 120;
        controls.maxDistance = 400;
      }
      // Set initial position to show North America, zoomed in
      globeRef.current.pointOfView({ lat: 38, lng: -98, altitude: 1.5 }, 1000);
    }
  }, [isClient, points]);

  const handlePointClick = useCallback(
    (point: object) => {
      const sitePoint = point as SitePoint;
      if (onSiteClick) {
        onSiteClick(sitePoint.id);
      } else {
        router.push(`/sites/${sitePoint.id}`);
      }
    },
    [onSiteClick, router]
  );

  const getPointColor = useCallback((point: object) => {
    const sitePoint = point as SitePoint;
    switch (sitePoint.status) {
      case "active":
        return "#22c55e"; // green-500
      case "maintenance":
        return "#eab308"; // yellow-500
      case "inactive":
        return "#ef4444"; // red-500
      default:
        return "#3b82f6"; // blue-500
    }
  }, []);

  const getPointLabel = useCallback((point: object) => {
    const d = point as SitePoint;
    return `
      <div style="
        background: hsl(var(--card));
        color: hsl(var(--card-foreground));
        padding: 12px 16px;
        border-radius: 8px;
        border: 1px solid hsl(var(--border));
        box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
        font-family: system-ui, sans-serif;
        min-width: 180px;
      ">
        <div style="font-weight: 600; font-size: 14px; margin-bottom: 4px;">${d.name}</div>
        <div style="font-size: 12px; color: hsl(var(--muted-foreground)); margin-bottom: 8px;">${d.code}</div>
        <div style="font-size: 12px; display: flex; flex-direction: column; gap: 2px;">
          <span>${d.city}, ${d.state}</span>
          <span style="color: hsl(var(--muted-foreground));">${d.assetCount} asset${d.assetCount !== 1 ? "s" : ""}</span>
        </div>
      </div>
    `;
  }, []);

  if (!isClient) {
    return (
      <div
        className="w-full flex items-center justify-center bg-slate-950 rounded-lg"
        style={{ height }}
      >
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div
      className="w-full rounded-lg overflow-hidden bg-slate-950"
      style={{ height }}
    >
      <Globe
        ref={globeRef}
        width={undefined}
        height={height}
        globeImageUrl="//unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
        backgroundImageUrl="//unpkg.com/three-globe/example/img/night-sky.png"
        pointsData={points}
        pointLat="lat"
        pointLng="lng"
        pointAltitude={0.02}
        pointRadius={0.8}
        pointColor={getPointColor}
        pointLabel={getPointLabel}
        onPointClick={handlePointClick}
        pointsMerge={false}
        atmosphereColor="#3b82f6"
        atmosphereAltitude={0.15}
      />
    </div>
  );
}
