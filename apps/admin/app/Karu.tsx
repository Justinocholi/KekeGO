import { useEffect, useRef, useState } from "react";
import { LocateFixed } from "lucide-react";

// Approximate landmark centres, longitude first as required by OSRM.
// Never use these as an exact pickup pin or an operating boundary.
const points: Record<string, [number, number]> = {
  "Mararaba Market": [7.611, 9.026],
  "Ado Junction": [7.654, 9.002],
  "New Karu Market": [7.622, 9.011],
  "Masaka Market": [7.682, 8.995],
  "One Man Village": [7.635, 9.013],
  "Orange Market": [7.641, 9.009],
  "New Nyanya": [7.661, 9.001],
  "Karu Secretariat": [7.62, 9.006],
  "Karu Market": [7.57, 9.009],
  "Karu General Hospital": [7.574, 9.006],
  "Karu Site": [7.566, 9.014],
  "Karu Roundabout": [7.578, 9.016],
  "Jikwoyi Phase 1": [7.575, 8.993],
};

export function Nearby({
  stops,
  choose,
}: {
  stops: string[];
  choose: (stop: string) => void;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [suggestion, setSuggestion] = useState("");
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  function locate() {
    if (!navigator.geolocation) {
      setMessage("Location unavailable. Choose a pickup below.");
      return;
    }
    setSuggestion("");
    setBusy(true);
    setMessage("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!mounted.current) return;
        setBusy(false);
        const nearest = stops
          .filter((stop) => points[stop])
          .map((stop) => {
            const [lon, lat] = points[stop];
            const km =
              111.2 *
              Math.hypot(
                lat - coords.latitude,
                (lon - coords.longitude) * Math.cos((lat * Math.PI) / 180),
              );
            return { stop, km };
          })
          .sort((a, b) => a.km - b.km)[0];
        if (!nearest || coords.accuracy > 1000 || nearest.km > 3) {
          setMessage(
            "No reliable match nearby. Check your area and select a stop.",
          );
          return;
        }
        setSuggestion(nearest.stop);
        setMessage("Approximate match. Check the pickup before continuing.");
      },
      () => {
        if (mounted.current) {
          setBusy(false);
          setMessage("Location unavailable. Choose a pickup below.");
        }
      },
      { timeout: 8000, maximumAge: 30000, enableHighAccuracy: true },
    );
  }
  return (
    <div className="nearby">
      <button type="button" disabled={busy} onClick={locate}>
        <LocateFixed size={17} />
        {busy ? "Checking location…" : "Find nearest pickup"}
      </button>
      {suggestion && (
        <button
          type="button"
          onClick={() => {
            choose(suggestion);
            setSuggestion("");
          }}
        >
          Use {suggestion} as pickup
        </button>
      )}
      <small role="status">
        {message || "Your location stays on this device."}
      </small>
    </div>
  );
}

export function RoadEstimate({
  pickup,
  destination,
}: {
  pickup: string;
  destination: string;
}) {
  const [result, setResult] = useState("Checking road distance…");
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    let active = true;
    async function estimate() {
      try {
        const pair =
          points[pickup].join(",") + ";" + points[destination].join(",");
        const response = await fetch(
          "https://router.project-osrm.org/route/v1/driving/" +
            pair +
            "?overview=false&radiuses=500;500",
          {
            signal: controller.signal,
            referrerPolicy: "no-referrer",
            credentials: "omit",
          },
        );
        if (!response.ok) throw Error();
        const data = await response.json();
        const route = data.routes?.[0];
        if (
          data.code !== "Ok" ||
          !Number.isFinite(route?.distance) ||
          !Number.isFinite(route?.duration) ||
          route.distance <= 0 ||
          route.duration <= 0
        )
          throw Error();
        if (active)
          setResult(
            `About ${(route.distance / 1000).toFixed(1)} km · ${Math.ceil(route.duration / 60)} min by road without traffic`,
          );
      } catch {
        if (active)
          setResult(
            "Road estimate unavailable. You can still book at the quoted fare.",
          );
      } finally {
        clearTimeout(timer);
      }
    }
    estimate();
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [pickup, destination]);
  return (
    <>
      <span role="status">{result}</span>
      <small>
        Approximate stop locations · Driving estimate via OSRM ·{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          © OpenStreetMap contributors
        </a>
      </small>
    </>
  );
}
