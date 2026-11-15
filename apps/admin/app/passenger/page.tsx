"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useAuth } from "../../src/context/AuthContext";
import { apiRequest } from "../../src/lib/api";
import {
  MapPin,
  Navigation,
  CreditCard,
  Banknote,
  Star,
  CheckCircle2,
  Search,
  Users,
  Shield,
  ArrowRight,
  Phone,
  ChevronRight,
  X,
  Bookmark,
  Wallet,
  LogOut,
  Crosshair,
} from "lucide-react";

interface FareEstimateData {
  estimates: Array<{
    tier: string;
    totalFareKobo: number;
    baseFareKobo: number;
    distanceFareKobo: number;
    timeFareKobo: number;
    currency: string;
  }>;
  distanceMeters: number;
  durationSeconds: number;
}

interface PlacePrediction {
  placeId: string;
  primaryText: string;
  secondaryText: string;
  fullText: string;
  latitude?: number;
  longitude?: number;
}

interface HubLocation {
  name: string;
  secondary: string;
  lat: number;
  lng: number;
  tag?: string;
}

const NASARAWA_QUICK_HUBS: HubLocation[] = [
  { name: "Lafia Central Market", secondary: "Makurdi-Jos Road, Lafia Central", lat: 8.498, lng: 8.518, tag: "Market" },
  { name: "Federal University Lafia", secondary: "Doma Road Permanent Site", lat: 8.5305, lng: 8.528, tag: "University" },
  { name: "Dalhatu Araf Specialist Hospital", secondary: "Hospital Road, Lafia", lat: 8.498, lng: 8.518, tag: "Hospital" },
  { name: "State Secretariat Complex", secondary: "Shendam Road Axis, Lafia", lat: 8.512, lng: 8.531, tag: "Government" },
  { name: "Keffi Express Junction", secondary: "Abuja-Keffi Highway, Keffi", lat: 8.8475, lng: 7.8732, tag: "Highway" },
  { name: "NSUK Main Campus", secondary: "Keffi University Corridor", lat: 8.832, lng: 7.881, tag: "University" },
  { name: "Mararaba Orange Market", secondary: "Karu / FCT Boundary Axis", lat: 9.0285, lng: 7.6012, tag: "Market" },
  { name: "Akwanga Central Roundabout", secondary: "Jos-Keffi Transit Hub", lat: 8.907, lng: 8.406, tag: "Transit" },
  { name: "Doma Town Central", secondary: "Main Market Road, Doma", lat: 8.391, lng: 8.354, tag: "Market" },
];

const SAVED_SPOTS: HubLocation[] = [
  { name: "Home (Jos Road)", secondary: "Jos Road Residential Area, Lafia", lat: 8.505, lng: 8.515, tag: "Home" },
  { name: "Federal University Lafia", secondary: "Doma Road Permanent Site", lat: 8.5305, lng: 8.528, tag: "Campus" },
  { name: "DASH Hospital", secondary: "Hospital Road, Lafia", lat: 8.498, lng: 8.518, tag: "Clinic" },
];

export default function PassengerPortalPage() {
  const { user, logout } = useAuth();

  // Booking Flow Stages (UberClone inspired)
  // SEARCH -> VEHICLE_SELECT -> LOOKING_FOR_DRIVER -> WAITING_FOR_DRIVER -> IN_PROGRESS -> COMPLETED
  const [bookingStage, setBookingStage] = useState<
    "SEARCH" | "VEHICLE_SELECT" | "LOOKING_FOR_DRIVER" | "WAITING_FOR_DRIVER" | "IN_PROGRESS" | "COMPLETED"
  >("SEARCH");

  // Location states
  const [pickup, setPickup] = useState<HubLocation>(NASARAWA_QUICK_HUBS[0]!);
  const [destination, setDestination] = useState<HubLocation>(NASARAWA_QUICK_HUBS[1]!);
  const [pickupQuery, setPickupQuery] = useState(NASARAWA_QUICK_HUBS[0]!.name);
  const [destQuery, setDestQuery] = useState(NASARAWA_QUICK_HUBS[1]!.name);
  const [pickupSuggestions, setPickupSuggestions] = useState<PlacePrediction[]>([]);
  const [destSuggestions, setDestSuggestions] = useState<PlacePrediction[]>([]);
  const [activeSearchField, setActiveSearchField] = useState<"pickup" | "dest" | null>(null);

  // Vehicle Tier & Payment
  const [selectedTier, setSelectedTier] = useState<"STANDARD" | "CHARTER" | "CARGO">("STANDARD");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "WALLET" | "CARD">("CASH");

  // Fare & Routing
  const [fareEstimate, setFareEstimate] = useState<FareEstimateData | null>(null);
  const [isLoadingEstimate, setIsLoadingEstimate] = useState(false);

  // Security Start OTP & Driver details
  const [startOtp] = useState("7419");
  const [assignedDriver] = useState({
    name: "Musa Ibrahim",
    rating: 4.9,
    trips: 185,
    vehicleMake: "Bajaj RE 4S",
    color: "Yellow",
    plateNumber: "LAF-882-XA",
    phone: "+2348022222222",
  });

  // Rating & Feedback
  const [ratingScore, setRatingScore] = useState(5);
  const [ratingComment, setRatingComment] = useState("");
  const [selectedCompliments, setSelectedCompliments] = useState<string[]>([]);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

  // Account Drawer / Modal
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<"profile" | "history" | "saved" | "wallet" | "support">("profile");

  // Wallet Top-up Simulation
  const [walletBalanceKobo, setWalletBalanceKobo] = useState(1000000); // ₦10,000 NGN
  const [topupAmount, setTopupAmount] = useState("2000");
  const [topupSuccess, setTopupSuccess] = useState(false);

  // Simulated Ride History
  const [rideHistory] = useState([
    {
      id: "ride-hist-001",
      rideNumber: "KEKE-26-8912",
      date: "Today, 11:20 AM",
      pickup: "Lafia Modern Market",
      destination: "Dalhatu Araf Specialist Hospital",
      fareNgn: 450,
      driverName: "Musa Ibrahim",
      tier: "Standard Keke",
      status: "COMPLETED",
    },
    {
      id: "ride-hist-002",
      rideNumber: "KEKE-26-7450",
      date: "Yesterday, 4:45 PM",
      pickup: "State Secretariat Complex",
      destination: "Jos Road Housing Estate",
      fareNgn: 500,
      driverName: "Ibrahim Garba",
      tier: "Standard Keke",
      status: "COMPLETED",
    },
    {
      id: "ride-hist-003",
      rideNumber: "KEKE-26-6102",
      date: "Nov 12, 1:15 PM",
      pickup: "Federal University Lafia",
      destination: "Makurdi Bypass Roundabout",
      fareNgn: 950,
      driverName: "Haruna Danladi",
      tier: "Charter (Private)",
      status: "COMPLETED",
    },
  ]);

  const searchDebounceRef = useRef<NodeJS.Timeout | null>(null);

  // Autocomplete fetcher with Nasarawa Gazetteer fallback
  const handleSearchLocations = (query: string, field: "pickup" | "dest") => {
    if (field === "pickup") setPickupQuery(query);
    else setDestQuery(query);

    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

    if (!query || query.trim().length < 2) {
      if (field === "pickup") setPickupSuggestions([]);
      else setDestSuggestions([]);
      return;
    }

    searchDebounceRef.current = setTimeout(async () => {
      try {
        const res = await apiRequest<{ data: { predictions: PlacePrediction[] } }>(
          `/maps/autocomplete?input=${encodeURIComponent(query)}`
        );
        if (res?.data?.predictions && res.data.predictions.length > 0) {
          if (field === "pickup") setPickupSuggestions(res.data.predictions);
          else setDestSuggestions(res.data.predictions);
          return;
        }
      } catch {
        // Fallback to local Nasarawa hubs
      }

      const filtered = NASARAWA_QUICK_HUBS.filter(
        (h) =>
          h.name.toLowerCase().includes(query.toLowerCase()) ||
          h.secondary.toLowerCase().includes(query.toLowerCase())
      ).map((h) => ({
        placeId: h.name,
        primaryText: h.name,
        secondaryText: h.secondary,
        fullText: `${h.name}, ${h.secondary}`,
        latitude: h.lat,
        longitude: h.lng,
      }));

      if (field === "pickup") setPickupSuggestions(filtered);
      else setDestSuggestions(filtered);
    }, 200);
  };

  const handleSelectSuggestion = (item: PlacePrediction, field: "pickup" | "dest") => {
    const lat = item.latitude || (field === "pickup" ? 8.498 : 8.5305);
    const lng = item.longitude || (field === "pickup" ? 8.518 : 8.528);

    const loc: HubLocation = {
      name: item.primaryText,
      secondary: item.secondaryText,
      lat,
      lng,
    };

    if (field === "pickup") {
      setPickup(loc);
      setPickupQuery(item.primaryText);
      setPickupSuggestions([]);
    } else {
      setDestination(loc);
      setDestQuery(item.primaryText);
      setDestSuggestions([]);
    }
    setActiveSearchField(null);
  };

  // Fetch real fare estimate whenever pickup, destination, or tier changes
  useEffect(() => {
    async function fetchEstimate() {
      setIsLoadingEstimate(true);
      try {
        const res = await apiRequest<{ data: FareEstimateData }>("/fare/estimate", {
          method: "POST",
          body: JSON.stringify({
            pickup: { latitude: pickup.lat, longitude: pickup.lng, address: pickup.name },
            destination: { latitude: destination.lat, longitude: destination.lng, address: destination.name },
            tier: selectedTier,
          }),
        });

        if (res && res.data) {
          setFareEstimate(res.data);
        }
      } catch {
        // Default authoritative estimate calculation
        setFareEstimate({
          distanceMeters: 4600,
          durationSeconds: 660,
          estimates: [
            {
              tier: "STANDARD",
              totalFareKobo: 52000,
              baseFareKobo: 20000,
              distanceFareKobo: 27000,
              timeFareKobo: 5000,
              currency: "NGN",
            },
            {
              tier: "CHARTER",
              totalFareKobo: 105000,
              baseFareKobo: 40000,
              distanceFareKobo: 55000,
              timeFareKobo: 10000,
              currency: "NGN",
            },
            {
              tier: "CARGO",
              totalFareKobo: 75000,
              baseFareKobo: 30000,
              distanceFareKobo: 35000,
              timeFareKobo: 10000,
              currency: "NGN",
            },
          ],
        });
      } finally {
        setIsLoadingEstimate(false);
      }
    }

    void fetchEstimate();
  }, [pickup, destination, selectedTier]);

  // Request Ride Handler
  const handleRequestRide = () => {
    setBookingStage("LOOKING_FOR_DRIVER");
    setTimeout(() => {
      setBookingStage("WAITING_FOR_DRIVER");
    }, 2500);
  };

  const handleResetRide = () => {
    setBookingStage("SEARCH");
    setRatingSubmitted(false);
    setRatingComment("");
    setSelectedCompliments([]);
  };

  const toggleCompliment = (tag: string) => {
    if (selectedCompliments.includes(tag)) {
      setSelectedCompliments(selectedCompliments.filter((t) => t !== tag));
    } else {
      setSelectedCompliments([...selectedCompliments, tag]);
    }
  };

  const handleTopupWallet = () => {
    const amount = Number(topupAmount);
    if (!isNaN(amount) && amount > 0) {
      setWalletBalanceKobo((prev) => prev + amount * 100);
      setTopupSuccess(true);
      setTimeout(() => setTopupSuccess(false), 3000);
    }
  };

  const activeTierEstimate = fareEstimate?.estimates?.find((e) => e.tier === selectedTier) || fareEstimate?.estimates?.[0];
  const fareInNaira = activeTierEstimate ? (activeTierEstimate.totalFareKobo / 100).toLocaleString() : "520";
  const durationMins = fareEstimate ? Math.max(1, Math.round(fareEstimate.durationSeconds / 60)) : 11;
  const distanceKm = fareEstimate ? (fareEstimate.distanceMeters / 1000).toFixed(1) : "4.6";

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950 text-slate-100 flex flex-col font-sans select-none">
      {/* ========================================================
          1. FULLSCREEN INTERACTIVE MAP VIEWPORT
          ======================================================== */}
      <div className="absolute inset-0 z-0">
        {/* Real-feel vector map canvas simulating Lafia & Nasarawa road corridors */}
        <div className="relative w-full h-full bg-[#0a0f1d] overflow-hidden">
          {/* Subtle grid pattern for cartographic alignment */}
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, #f59e0b 1.2px, transparent 0)`,
              backgroundSize: "36px 36px",
            }}
          />

          {/* Road Corridors SVG Visualization */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-80" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="routeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="50%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#ea580c" />
              </linearGradient>
              <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Major Arterial Roads in Lafia & Nasarawa Corridor */}
            <path d="M -100,200 C 300,220 600,180 1200,320 S 1800,450 2400,480" fill="none" stroke="#1e293b" strokeWidth="18" />
            <path d="M 200,-50 C 250,300 450,550 550,1100" fill="none" stroke="#1e293b" strokeWidth="14" />
            <path d="M 750,-50 C 700,250 850,700 950,1100" fill="none" stroke="#1e293b" strokeWidth="14" />
            <path d="M -50,650 C 400,600 900,750 1600,680" fill="none" stroke="#1e293b" strokeWidth="12" />

            {/* Active Connecting Route between Pickup & Dropoff */}
            <path
              d="M 380,360 C 460,390 520,330 650,420 S 780,520 860,490"
              fill="none"
              stroke="url(#routeGrad)"
              strokeWidth="6"
              strokeDasharray="8 4"
              className="animate-pulse"
              filter="url(#glow)"
            />
          </svg>

          {/* Interactive Pickup Pin Marker */}
          <div
            className="absolute top-[360px] left-[380px] -translate-x-1/2 -translate-y-full flex flex-col items-center pointer-events-auto cursor-pointer group z-10"
            title={`Pickup: ${pickup.name}`}
          >
            <div className="px-2.5 py-1 rounded-full bg-slate-950/90 border border-emerald-500/80 text-[10px] font-bold text-emerald-400 shadow-xl shadow-emerald-500/20 whitespace-nowrap mb-1">
              📍 {pickup.name}
            </div>
            <div className="relative">
              <span className="w-5 h-5 rounded-full bg-emerald-500/40 absolute -inset-1 animate-ping" />
              <div className="w-5 h-5 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center shadow-lg">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-950" />
              </div>
            </div>
          </div>

          {/* Interactive Destination Pin Marker */}
          <div
            className="absolute top-[490px] left-[860px] -translate-x-1/2 -translate-y-full flex flex-col items-center pointer-events-auto cursor-pointer group z-10"
            title={`Destination: ${destination.name}`}
          >
            <div className="px-2.5 py-1 rounded-full bg-slate-950/90 border border-amber-500/80 text-[10px] font-bold text-amber-400 shadow-xl shadow-amber-500/20 whitespace-nowrap mb-1">
              🏁 {destination.name}
            </div>
            <div className="relative">
              <span className="w-5 h-5 rounded-full bg-amber-500/40 absolute -inset-1 animate-ping" />
              <div className="w-5 h-5 rounded-full bg-amber-500 border-2 border-white flex items-center justify-center shadow-lg">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-950" />
              </div>
            </div>
          </div>

          {/* Live Moving Tricycle Indicator (During Driver Assigned / In Progress) */}
          {(bookingStage === "WAITING_FOR_DRIVER" || bookingStage === "IN_PROGRESS") && (
            <div
              className={`absolute flex flex-col items-center z-20 transition-all duration-1000 ${
                bookingStage === "WAITING_FOR_DRIVER" ? "top-[400px] left-[490px]" : "top-[450px] left-[720px]"
              }`}
            >
              <div className="bg-slate-950/95 border border-amber-500 text-amber-400 px-2 py-0.5 rounded-md text-[9px] font-mono font-bold shadow-xl mb-1 flex items-center space-x-1">
                <span>🛺 Musa (LAF-882-XA)</span>
              </div>
              <div className="w-8 h-8 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center font-bold text-base shadow-xl border-2 border-slate-950 animate-bounce">
                🛺
              </div>
            </div>
          )}

          {/* Map Controls (Zoom / Recenter) */}
          <div className="absolute right-6 bottom-8 z-10 flex flex-col space-y-2">
            <button
              type="button"
              onClick={() => {
                setPickup(NASARAWA_QUICK_HUBS[0]!);
                setPickupQuery(NASARAWA_QUICK_HUBS[0]!.name);
              }}
              className="w-10 h-10 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center shadow-2xl transition"
              title="Recenter Map to Current Location"
            >
              <Crosshair className="w-4 h-4 text-emerald-400" />
            </button>
            <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-1 shadow-2xl flex flex-col">
              <button
                type="button"
                className="w-8 h-8 rounded-xl hover:bg-slate-800 text-slate-200 flex items-center justify-center text-sm font-bold transition"
              >
                +
              </button>
              <div className="w-full border-t border-slate-800 my-0.5" />
              <button
                type="button"
                className="w-8 h-8 rounded-xl hover:bg-slate-800 text-slate-200 flex items-center justify-center text-sm font-bold transition"
              >
                -
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================
          2. FLOATING TOP NAVIGATION BAR
          ======================================================== */}
      <header className="relative z-20 px-4 sm:px-8 pt-4 pb-2 flex items-center justify-between pointer-events-none">
        {/* Brand Logo & Territory Tag */}
        <div className="pointer-events-auto flex items-center space-x-3 bg-slate-950/80 backdrop-blur-xl border border-slate-800/80 px-4 py-2.5 rounded-2xl shadow-2xl">
          <Link href="/" className="flex items-center space-x-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-amber-500 flex items-center justify-center text-slate-950 font-black text-xl shadow-lg shadow-amber-500/25 group-hover:scale-105 transition">
              K
            </div>
            <div>
              <span className="text-base font-black text-white tracking-tight block">KekeGO</span>
              <span className="text-[10px] text-amber-400 font-bold block -mt-0.5">Rider Booking App</span>
            </div>
          </Link>
          <div className="h-6 w-px bg-slate-800 hidden sm:block" />
          <div className="hidden sm:flex items-center space-x-1.5 text-xs text-slate-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-medium">Nasarawa State Service Zone</span>
          </div>
        </div>

        {/* Right: Passenger Account Pill Button */}
        <div className="pointer-events-auto flex items-center space-x-3">
          <button
            type="button"
            onClick={() => setIsAccountOpen(true)}
            className="flex items-center space-x-2.5 bg-slate-950/80 hover:bg-slate-900 backdrop-blur-xl border border-slate-800 hover:border-slate-700 px-3.5 py-2 rounded-2xl shadow-2xl transition group"
          >
            <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 font-bold flex items-center justify-center text-xs shadow-md shadow-amber-500/20">
              {user ? user.firstName[0] : "A"}
            </div>
            <div className="text-left hidden md:block">
              <p className="text-xs font-bold text-white group-hover:text-amber-400 transition truncate max-w-[120px]">
                {user ? `${user.firstName} ${user.lastName}` : "Amina Yusuf"}
              </p>
              <p className="text-[10px] text-emerald-400 font-semibold flex items-center space-x-1">
                <span>₦{(walletBalanceKobo / 100).toLocaleString()}</span>
                <span>•</span>
                <span>5.0 ★</span>
              </p>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition" />
          </button>
        </div>
      </header>

      {/* ========================================================
          3. PROGRESSIVE BOOKING OVERLAY (UBERCLONE-INSPIRED)
          ======================================================== */}
      <div className="relative z-10 flex-1 px-4 sm:px-8 pb-6 flex flex-col justify-end sm:justify-start pointer-events-none">
        <div className="pointer-events-auto w-full max-w-md bg-slate-950/95 backdrop-blur-2xl border border-slate-800 rounded-3xl shadow-2xl overflow-hidden transition-all duration-300">
          {/* ----------------------------------------------------
              STAGE 1: DESTINATION & PICKUP SEARCH (LocationSearchPanel)
              ---------------------------------------------------- */}
          {bookingStage === "SEARCH" && (
            <div className="p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                  <Navigation className="w-4 h-4 text-amber-500" />
                  <span>Where are you going today?</span>
                </h3>
                <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 font-bold">
                  Nasarawa Hailing
                </span>
              </div>

              {/* Two-Line Connected Location Inputs */}
              <div className="relative pl-6 space-y-3.5">
                {/* Vertical timeline connector */}
                <div className="absolute left-2.5 top-4 bottom-4 w-0.5 bg-gradient-to-b from-emerald-500 via-amber-500 to-orange-500" />

                {/* Pickup Field */}
                <div className="relative">
                  <div className="absolute -left-6 top-3 w-3 h-3 rounded-full bg-emerald-500 border-2 border-slate-950 shadow-sm shadow-emerald-500/50" />
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center justify-between">
                      <span>Pickup Location</span>
                      <button
                        type="button"
                        onClick={() => {
                          setPickup(NASARAWA_QUICK_HUBS[0]!);
                          setPickupQuery(NASARAWA_QUICK_HUBS[0]!.name);
                        }}
                        className="text-[10px] text-emerald-400 hover:underline lowercase font-normal flex items-center space-x-0.5"
                      >
                        <Crosshair className="w-2.5 h-2.5 inline" />
                        <span>current pin</span>
                      </button>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={pickupQuery}
                        onChange={(e) => handleSearchLocations(e.target.value, "pickup")}
                        onFocus={() => setActiveSearchField("pickup")}
                        placeholder="Search landmark or street in Nasarawa..."
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500 font-medium transition"
                      />
                      <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3" />
                    </div>

                    {/* Pickup Autocomplete Results */}
                    {activeSearchField === "pickup" && pickupSuggestions.length > 0 && (
                      <div className="absolute z-30 left-0 right-0 mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden max-h-48 overflow-y-auto divide-y divide-slate-800">
                        {pickupSuggestions.map((item, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleSelectSuggestion(item, "pickup")}
                            className="w-full text-left p-2.5 hover:bg-slate-800 flex items-start space-x-2 transition"
                          >
                            <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            <div className="truncate">
                              <p className="text-xs font-bold text-white truncate">{item.primaryText}</p>
                              <p className="text-[10px] text-slate-400 truncate">{item.secondaryText}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Destination Field */}
                <div className="relative">
                  <div className="absolute -left-6 top-3 w-3 h-3 rounded-none bg-amber-500 border-2 border-slate-950 shadow-sm shadow-amber-500/50" />
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Destination
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={destQuery}
                        onChange={(e) => handleSearchLocations(e.target.value, "dest")}
                        onFocus={() => setActiveSearchField("dest")}
                        placeholder="Where to? (e.g. UniLafia, DASH, NSUK, Market)"
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500 font-medium transition"
                      />
                      <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3" />
                    </div>

                    {/* Destination Autocomplete Results */}
                    {activeSearchField === "dest" && destSuggestions.length > 0 && (
                      <div className="absolute z-30 left-0 right-0 mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden max-h-48 overflow-y-auto divide-y divide-slate-800">
                        {destSuggestions.map((item, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleSelectSuggestion(item, "dest")}
                            className="w-full text-left p-2.5 hover:bg-slate-800 flex items-start space-x-2 transition"
                          >
                            <MapPin className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                            <div className="truncate">
                              <p className="text-xs font-bold text-white truncate">{item.primaryText}</p>
                              <p className="text-[10px] text-slate-400 truncate">{item.secondaryText}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Saved & Quick Nasarawa Hubs */}
              <div className="space-y-2 pt-1 border-t border-slate-800/80">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Quick Corridors
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {NASARAWA_QUICK_HUBS.slice(0, 6).map((hub, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setDestination(hub);
                        setDestQuery(hub.name);
                      }}
                      className={`text-[10px] px-2.5 py-1 rounded-lg border transition ${
                        destination.name === hub.name
                          ? "bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold"
                          : "bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700"
                      }`}
                    >
                      {hub.name.split(" ")[0]} {hub.name.split(" ")[1] || ""}
                    </button>
                  ))}
                </div>
              </div>

              {/* Next Button */}
              <button
                type="button"
                onClick={() => setBookingStage("VEHICLE_SELECT")}
                disabled={isLoadingEstimate}
                className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-2xl shadow-xl shadow-amber-500/25 flex items-center justify-center space-x-2 transition transform active:scale-95"
              >
                <span>Find Tricycle Rides</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ----------------------------------------------------
              STAGE 2: VEHICLE TIER & FARE SELECTION (VehiclePanel)
              ---------------------------------------------------- */}
          {bookingStage === "VEHICLE_SELECT" && (
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setBookingStage("SEARCH")}
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 transition"
                  >
                    ←
                  </button>
                  <h3 className="text-sm font-bold text-white">Choose Your Keke Tier</h3>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">
                  {distanceKm} km • ~{durationMins}m
                </span>
              </div>

              {/* Tiers List */}
              <div className="space-y-2.5">
                {/* Standard Keke */}
                <div
                  onClick={() => setSelectedTier("STANDARD")}
                  className={`p-3 rounded-2xl border transition cursor-pointer flex items-center justify-between ${
                    selectedTier === "STANDARD"
                      ? "bg-amber-500/15 border-amber-500 shadow-md shadow-amber-500/10"
                      : "bg-slate-900 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xl">
                      🛺
                    </div>
                    <div>
                      <div className="flex items-center space-x-1.5">
                        <h4 className="text-xs font-bold text-white">Standard Keke</h4>
                        <span className="text-[10px] text-slate-400 flex items-center">
                          <Users className="w-3 h-3 mr-0.5" /> 3
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400">Shared commercial ride • {durationMins}m ETA</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-black text-amber-400">
                      ₦{fareEstimate ? ((fareEstimate.estimates.find((e) => e.tier === "STANDARD")?.totalFareKobo || 45000) / 100).toLocaleString() : "450"}
                    </p>
                    <p className="text-[9px] text-slate-400">Per seat</p>
                  </div>
                </div>

                {/* Charter Keke */}
                <div
                  onClick={() => setSelectedTier("CHARTER")}
                  className={`p-3 rounded-2xl border transition cursor-pointer flex items-center justify-between ${
                    selectedTier === "CHARTER"
                      ? "bg-amber-500/15 border-amber-500 shadow-md shadow-amber-500/10"
                      : "bg-slate-900 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xl">
                      ✨
                    </div>
                    <div>
                      <div className="flex items-center space-x-1.5">
                        <h4 className="text-xs font-bold text-white">Charter (Private)</h4>
                        <span className="text-[10px] text-emerald-400 font-semibold flex items-center">
                          <Shield className="w-3 h-3 mr-0.5" /> Direct
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400">Exclusive hire, no stops along the way</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-black text-white">
                      ₦{fareEstimate ? ((fareEstimate.estimates.find((e) => e.tier === "CHARTER")?.totalFareKobo || 95000) / 100).toLocaleString() : "950"}
                    </p>
                    <p className="text-[9px] text-slate-400">Full vehicle</p>
                  </div>
                </div>

                {/* Cargo Carrier */}
                <div
                  onClick={() => setSelectedTier("CARGO")}
                  className={`p-3 rounded-2xl border transition cursor-pointer flex items-center justify-between ${
                    selectedTier === "CARGO"
                      ? "bg-amber-500/15 border-amber-500 shadow-md shadow-amber-500/10"
                      : "bg-slate-900 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-xl">
                      📦
                    </div>
                    <div>
                      <div className="flex items-center space-x-1.5">
                        <h4 className="text-xs font-bold text-white">Cargo Carrier</h4>
                        <span className="text-[10px] text-blue-400 font-semibold">250kg</span>
                      </div>
                      <p className="text-[10px] text-slate-400">Produce, sacks & freight transport</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-black text-white">
                      ₦{fareEstimate ? ((fareEstimate.estimates.find((e) => e.tier === "CARGO")?.totalFareKobo || 70000) / 100).toLocaleString() : "700"}
                    </p>
                    <p className="text-[9px] text-slate-400">Flat rate</p>
                  </div>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div className="space-y-1.5 pt-2 border-t border-slate-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Payment Method
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("CASH")}
                    className={`p-2 rounded-xl border flex flex-col items-center justify-center space-y-1 text-center transition ${
                      paymentMethod === "CASH"
                        ? "bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold"
                        : "bg-slate-900 border-slate-800 text-slate-400"
                    }`}
                  >
                    <Banknote className="w-4 h-4" />
                    <span className="text-[10px]">Cash to Driver</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("WALLET")}
                    className={`p-2 rounded-xl border flex flex-col items-center justify-center space-y-1 text-center transition ${
                      paymentMethod === "WALLET"
                        ? "bg-amber-500/20 border-amber-500 text-amber-300 font-bold"
                        : "bg-slate-900 border-slate-800 text-slate-400"
                    }`}
                  >
                    <Wallet className="w-4 h-4" />
                    <span className="text-[10px]">Keke Wallet</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("CARD")}
                    className={`p-2 rounded-xl border flex flex-col items-center justify-center space-y-1 text-center transition ${
                      paymentMethod === "CARD"
                        ? "bg-blue-500/20 border-blue-500 text-blue-300 font-bold"
                        : "bg-slate-900 border-slate-800 text-slate-400"
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span className="text-[10px]">Paystack Card</span>
                  </button>
                </div>
              </div>

              {/* Confirm Request Button */}
              <button
                type="button"
                onClick={handleRequestRide}
                className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-2xl shadow-xl shadow-amber-500/25 flex items-center justify-center space-x-2 transition transform active:scale-95"
              >
                <span>Confirm Request (₦{fareInNaira})</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ----------------------------------------------------
              STAGE 3: SEARCHING / MATCHING (LookingForDriver)
              ---------------------------------------------------- */}
          {bookingStage === "LOOKING_FOR_DRIVER" && (
            <div className="p-8 text-center space-y-6">
              <div className="relative w-28 h-28 flex items-center justify-center mx-auto">
                <div className="absolute inset-0 rounded-full bg-amber-500/20 animate-ping" />
                <div className="absolute inset-2 rounded-full bg-amber-500/30 animate-pulse" />
                <div className="w-16 h-16 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center text-3xl font-black shadow-2xl">
                  🛺
                </div>
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-bold text-white">Contacting Nearby Tricycles...</h3>
                <p className="text-xs text-slate-400">
                  Broadcasting dispatch request to verified Bajaj RE 4S drivers in Lafia Central
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 text-xs text-slate-300 flex items-center justify-between">
                <span>Total Upfront Fare</span>
                <span className="font-bold text-amber-400">₦{fareInNaira} NGN</span>
              </div>

              <button
                type="button"
                onClick={handleResetRide}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl text-xs transition border border-slate-800"
              >
                Cancel Search
              </button>
            </div>
          )}

          {/* ----------------------------------------------------
              STAGE 4: DRIVER ASSIGNED & EN ROUTE (WaitingForDriver)
              ---------------------------------------------------- */}
          {bookingStage === "WAITING_FOR_DRIVER" && (
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wide">
                    Driver Assigned & En Route
                  </span>
                </div>
                <span className="text-xs font-mono font-bold text-white">~2 mins away</span>
              </div>

              {/* Driver & Tricycle Info Card */}
              <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-2xl p-3.5">
                <div className="flex items-center space-x-3">
                  <div className="w-11 h-11 rounded-xl bg-amber-500 text-slate-950 font-bold flex items-center justify-center text-lg">
                    MI
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">{assignedDriver.name}</h4>
                    <p className="text-[10px] text-slate-400 flex items-center space-x-1.5 mt-0.5">
                      <span className="text-amber-400 font-bold">{assignedDriver.rating} ★</span>
                      <span>•</span>
                      <span>{assignedDriver.vehicleMake} ({assignedDriver.color})</span>
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-mono font-black bg-amber-500/20 text-amber-300 px-2.5 py-1 rounded-lg border border-amber-500/30">
                    {assignedDriver.plateNumber}
                  </span>
                </div>
              </div>

              {/* PROMINENT 4-DIGIT SECURITY START OTP */}
              <div className="bg-gradient-to-r from-amber-500/20 via-slate-900 to-amber-500/10 border border-amber-500/40 rounded-2xl p-4 flex items-center justify-between shadow-xl">
                <div>
                  <p className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">
                    Security Start OTP
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Give this 4-digit code to Musa before boarding:
                  </p>
                </div>
                <div className="text-2xl font-mono font-black text-amber-400 tracking-widest bg-slate-950 px-3.5 py-1.5 rounded-xl border border-amber-500/50 shadow-inner">
                  {startOtp}
                </div>
              </div>

              {/* Action Simulation Controls */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <a
                  href={`tel:${assignedDriver.phone}`}
                  className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Call Musa</span>
                </a>

                <button
                  type="button"
                  onClick={() => setBookingStage("IN_PROGRESS")}
                  className="py-2.5 px-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center space-x-1 transition"
                >
                  <span>Driver Arrived & Started</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ----------------------------------------------------
              STAGE 5: IN PROGRESS (Active Trip)
              ---------------------------------------------------- */}
          {bookingStage === "IN_PROGRESS" && (
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-bold text-white">Trip in Progress</span>
                </div>
                <span className="text-xs font-mono text-amber-400 font-bold">~8 mins remaining</span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>En Route to:</span>
                  <span className="text-white font-bold truncate max-w-[200px]">{destination.name}</span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
                  <div className="bg-gradient-to-r from-emerald-500 to-amber-500 h-full w-2/3 animate-pulse" />
                </div>
              </div>

              <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-2xl flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2">
                  <Shield className="w-4 h-4 text-emerald-400" />
                  <span className="text-slate-300">Live GPS Telemetry Active</span>
                </div>
                <button
                  type="button"
                  onClick={() => alert("SOS Alert dispatched to Nasarawa State Emergency Line & KekeGO Safety Ops.")}
                  className="px-2.5 py-1 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-lg text-[10px] font-bold hover:bg-rose-500/30 transition"
                >
                  SOS Alert
                </button>
              </div>

              <button
                type="button"
                onClick={() => setBookingStage("COMPLETED")}
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-emerald-500/20 transition flex items-center justify-center space-x-1.5"
              >
                <span>Simulate Trip Arrival & Completion</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ----------------------------------------------------
              STAGE 6: TRIP COMPLETED & 5-STAR RATING
              ---------------------------------------------------- */}
          {bookingStage === "COMPLETED" && (
            <div className="p-6 space-y-4 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-7 h-7" />
              </div>

              <div className="space-y-0.5">
                <h3 className="text-base font-bold text-white">Trip Completed!</h3>
                <p className="text-xs text-slate-400">
                  Fare: <span className="font-bold text-emerald-400">₦{fareInNaira} NGN</span> ({paymentMethod === "CASH" ? "Cash Paid to Driver" : "Debited from Keke Wallet"})
                </p>
              </div>

              {/* 5-Star Rating Section */}
              {!ratingSubmitted ? (
                <div className="space-y-3 pt-2 border-t border-slate-800">
                  <p className="text-xs text-slate-300 font-semibold">How was your ride with Musa Ibrahim?</p>

                  <div className="flex justify-center space-x-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRatingScore(star)}
                        className="transition hover:scale-125"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            star <= ratingScore ? "text-amber-400 fill-amber-400" : "text-slate-700"
                          }`}
                        />
                      </button>
                    ))}
                  </div>

                  {/* Compliment Tags */}
                  <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                    {["Polite Driver", "Smooth Ride", "Clean Keke", "Safe Speed", "Punctual"].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleCompliment(tag)}
                        className={`text-[10px] px-2.5 py-1 rounded-full border transition ${
                          selectedCompliments.includes(tag)
                            ? "bg-amber-500 text-slate-950 font-bold border-amber-500"
                            : "bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700"
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    value={ratingComment}
                    onChange={(e) => setRatingComment(e.target.value)}
                    placeholder="Add driver feedback or tip comment..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setRatingSubmitted(true)}
                      className="py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition"
                    >
                      Submit Rating
                    </button>
                    <button
                      type="button"
                      onClick={handleResetRide}
                      className="py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-300 font-medium rounded-xl text-xs transition border border-slate-800"
                    >
                      Book Next Ride
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 pt-2 border-t border-slate-800">
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-xs text-emerald-300">
                    ✓ Feedback submitted to Musa Ibrahim. Thank you for riding with KekeGO!
                  </div>
                  <button
                    type="button"
                    onClick={handleResetRide}
                    className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition"
                  >
                    Book Another Ride
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ========================================================
          4. SLIDE-OVER ACCOUNT DRAWER (SECONDARY FEATURES)
          ======================================================== */}
      {isAccountOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity"
            onClick={() => setIsAccountOpen(false)}
          />

          {/* Drawer Body */}
          <div className="relative w-full max-w-md bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl z-10 animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="p-6 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 font-bold flex items-center justify-center text-lg shadow-md shadow-amber-500/20">
                  {user ? user.firstName[0] : "A"}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {user ? `${user.firstName} ${user.lastName}` : "Amina Yusuf"}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {user ? user.phoneNumber : "+2348033333333"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAccountOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="grid grid-cols-4 border-b border-slate-800 text-center text-xs">
              <button
                type="button"
                onClick={() => setAccountTab("profile")}
                className={`py-3 font-semibold border-b-2 transition ${
                  accountTab === "profile"
                    ? "border-amber-500 text-amber-400"
                    : "border-transparent text-slate-400 hover:text-white"
                }`}
              >
                Profile
              </button>
              <button
                type="button"
                onClick={() => setAccountTab("history")}
                className={`py-3 font-semibold border-b-2 transition ${
                  accountTab === "history"
                    ? "border-amber-500 text-amber-400"
                    : "border-transparent text-slate-400 hover:text-white"
                }`}
              >
                Rides
              </button>
              <button
                type="button"
                onClick={() => setAccountTab("wallet")}
                className={`py-3 font-semibold border-b-2 transition ${
                  accountTab === "wallet"
                    ? "border-amber-500 text-amber-400"
                    : "border-transparent text-slate-400 hover:text-white"
                }`}
              >
                Wallet
              </button>
              <button
                type="button"
                onClick={() => setAccountTab("saved")}
                className={`py-3 font-semibold border-b-2 transition ${
                  accountTab === "saved"
                    ? "border-amber-500 text-amber-400"
                    : "border-transparent text-slate-400 hover:text-white"
                }`}
              >
                Saved
              </button>
            </div>

            {/* Drawer Tab Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Profile Tab */}
              {accountTab === "profile" && (
                <div className="space-y-4">
                  <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Account Role</span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
                        Passenger (Rider)
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Rider Rating</span>
                      <span className="text-emerald-400 font-bold">5.0 ★ (100% Five-Star)</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Email Address</span>
                      <span className="text-white font-mono">{user?.email || "passenger.amina@gmail.com"}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">State of Operation</span>
                      <span className="text-white">Nasarawa, Nigeria</span>
                    </div>
                  </div>

                  <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 space-y-2 text-xs text-amber-300">
                    <p className="font-bold flex items-center space-x-1.5">
                      <Shield className="w-4 h-4 text-amber-400" />
                      <span>Passenger Safety & Verification</span>
                    </p>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      Every KekeGO driver is licensed with the Ministry of Transport and vehicles undergo mandatory physical inspections in Lafia.
                    </p>
                  </div>
                </div>
              )}

              {/* Ride History Tab */}
              {accountTab === "history" && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Recent Completed Trips</h4>
                  <div className="space-y-2.5">
                    {rideHistory.map((ride) => (
                      <div
                        key={ride.id}
                        className="p-3.5 bg-slate-950 border border-slate-800 rounded-2xl space-y-2 hover:border-slate-700 transition"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-bold text-amber-400">{ride.rideNumber}</span>
                          <span className="text-[10px] text-slate-400">{ride.date}</span>
                        </div>
                        <div className="text-[11px] space-y-1">
                          <p className="text-slate-300 flex items-center space-x-1">
                            <span className="text-emerald-400">●</span>
                            <span className="truncate">{ride.pickup}</span>
                          </p>
                          <p className="text-slate-300 flex items-center space-x-1">
                            <span className="text-amber-400">■</span>
                            <span className="truncate">{ride.destination}</span>
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-900 text-xs">
                          <span className="text-slate-400 text-[10px]">{ride.driverName} • {ride.tier}</span>
                          <span className="font-bold text-white">₦{ride.fareNgn.toLocaleString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Wallet Tab */}
              {accountTab === "wallet" && (
                <div className="space-y-4">
                  <div className="bg-gradient-to-br from-amber-500/20 via-slate-950 to-slate-950 border border-amber-500/30 rounded-3xl p-5 space-y-3">
                    <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Digital Wallet Balance</p>
                    <p className="text-3xl font-black text-emerald-400">₦{(walletBalanceKobo / 100).toLocaleString()}</p>
                    <p className="text-[11px] text-slate-400">Instant cashless deductions across all Nasarawa rides</p>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                    <h4 className="text-xs font-bold text-white">Top Up via Paystack</h4>
                    <div className="flex space-x-2">
                      {["1000", "2000", "5000"].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setTopupAmount(amt)}
                          className={`flex-1 py-1.5 rounded-lg border text-xs font-bold transition ${
                            topupAmount === amt
                              ? "bg-amber-500 text-slate-950 border-amber-500"
                              : "bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700"
                          }`}
                        >
                          +₦{Number(amt).toLocaleString()}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleTopupWallet}
                      className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition"
                    >
                      Add ₦{Number(topupAmount).toLocaleString()} with Paystack
                    </button>

                    {topupSuccess && (
                      <p className="text-xs text-emerald-400 text-center font-bold">
                        ✓ Wallet successfully topped up!
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Saved Locations Tab */}
              {accountTab === "saved" && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Frequent Places</h4>
                  <div className="space-y-2">
                    {SAVED_SPOTS.map((spot, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between"
                      >
                        <div className="flex items-center space-x-3 truncate">
                          <Bookmark className="w-4 h-4 text-amber-400 shrink-0" />
                          <div className="truncate">
                            <p className="text-xs font-bold text-white truncate">{spot.name}</p>
                            <p className="text-[10px] text-slate-400 truncate">{spot.secondary}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setDestination(spot);
                            setDestQuery(spot.name);
                            setIsAccountOpen(false);
                            setBookingStage("SEARCH");
                          }}
                          className="px-2 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg text-[10px] font-bold shrink-0 hover:bg-amber-500/30 transition"
                        >
                          Set Dropoff
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Drawer Footer with Logout */}
            <div className="p-6 border-t border-slate-800 space-y-2">
              <button
                type="button"
                onClick={logout}
                className="w-full py-3 bg-slate-950 hover:bg-rose-500/10 border border-slate-800 hover:border-rose-500/30 text-rose-400 font-bold rounded-2xl text-xs flex items-center justify-center space-x-2 transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out of Passenger Account</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}