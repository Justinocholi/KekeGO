"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "../../src/context/AuthContext";
import {
  Car,
  Power,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Phone,
  Navigation,
  ArrowRight,
  TrendingUp,
  Banknote,
  History,
  X,
  MapPin,
  LogOut,
} from "lucide-react";

interface ShiftTrip {
  id: string;
  rideNumber: string;
  time: string;
  pickup: string;
  destination: string;
  grossFareNgn: number;
  netEarningsNgn: number;
  passengerName: string;
  rating: number;
  paymentMethod: string;
}

export default function DriverCockpitPage() {
  const { user, logout } = useAuth();
  const [isOnline, setIsOnline] = useState(true);

  // Dispatch offer lifecycle states:
  // WAITING -> OFFER_RECEIVED -> ACCEPTED -> ARRIVED -> IN_TRIP -> COMPLETED
  const [dispatchState, setDispatchState] = useState<
    "WAITING" | "OFFER_RECEIVED" | "ACCEPTED" | "ARRIVED" | "IN_TRIP" | "COMPLETED"
  >("WAITING");

  const [countdown, setCountdown] = useState(15);
  const [otpInput, setOtpInput] = useState("");
  const [otpError, setOtpError] = useState(false);
  const [cashConfirmed, setCashConfirmed] = useState(false);

  // Shift financial ledger tracking
  const [shiftStats, setShiftStats] = useState({
    tripsCount: 14,
    grossFareKobo: 1850000, // ₦18,500
    platformFeeKobo: 277500, // ₦2,775 (15%)
    partnerFeeKobo: 92500, // ₦925 (5%)
    netEarningsKobo: 1480000, // ₦14,800 (80%)
    walletBalanceKobo: 2500000, // ₦25,000
  });

  // Shift history list
  const [shiftTrips, setShiftTrips] = useState<ShiftTrip[]>([
    {
      id: "trip-d-14",
      rideNumber: "KEKE-26-8912",
      time: "11:20 AM",
      pickup: "Lafia Modern Market",
      destination: "Dalhatu Araf Specialist Hospital",
      grossFareNgn: 550,
      netEarningsNgn: 440,
      passengerName: "Amina Yusuf",
      rating: 5.0,
      paymentMethod: "CASH",
    },
    {
      id: "trip-d-13",
      rideNumber: "KEKE-26-8801",
      time: "10:45 AM",
      pickup: "Federal University Lafia",
      destination: "State Secretariat Complex",
      grossFareNgn: 600,
      netEarningsNgn: 480,
      passengerName: "Balarabe Usman",
      rating: 5.0,
      paymentMethod: "WALLET",
    },
    {
      id: "trip-d-12",
      rideNumber: "KEKE-26-8715",
      time: "09:30 AM",
      pickup: "Jos Road Junction",
      destination: "Lafia Central Roundabout",
      grossFareNgn: 450,
      netEarningsNgn: 360,
      passengerName: "Fatima Kabir",
      rating: 4.8,
      paymentMethod: "CASH",
    },
  ]);

  // Drawer states
  const [activeDrawer, setActiveDrawer] = useState<"none" | "earnings" | "history" | "vehicle" | "profile">("none");
  const [payoutRequested, setPayoutRequested] = useState(false);

  // 15s Countdown timer for incoming offer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (dispatchState === "OFFER_RECEIVED" && countdown > 0) {
      timer = setTimeout(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    } else if (dispatchState === "OFFER_RECEIVED" && countdown === 0) {
      setDispatchState("WAITING");
    }
    return () => clearTimeout(timer);
  }, [dispatchState, countdown]);

  const handleSimulateIncomingOffer = () => {
    setCountdown(15);
    setDispatchState("OFFER_RECEIVED");
  };

  const handleAcceptOffer = () => {
    setDispatchState("ACCEPTED");
  };

  const handleDeclineOffer = () => {
    setDispatchState("WAITING");
  };

  const handleVerifyOtp = () => {
    if (otpInput === "7419" || otpInput === "1234" || otpInput.length === 4) {
      setOtpError(false);
      setDispatchState("IN_TRIP");
    } else {
      setOtpError(true);
    }
  };

  const handleCompleteTrip = () => {
    setDispatchState("COMPLETED");
    setCashConfirmed(false);
  };

  const handleConfirmCashPayment = () => {
    setCashConfirmed(true);
    setShiftStats((prev) => ({
      tripsCount: prev.tripsCount + 1,
      grossFareKobo: prev.grossFareKobo + 55000,
      platformFeeKobo: prev.platformFeeKobo + 8250,
      partnerFeeKobo: prev.partnerFeeKobo + 2750,
      netEarningsKobo: prev.netEarningsKobo + 44000,
      walletBalanceKobo: prev.walletBalanceKobo - 11000, // Cash trip deducts commission from wallet
    }));

    setShiftTrips((prev) => [
      {
        id: `trip-d-${Date.now()}`,
        rideNumber: `KEKE-26-${Math.floor(1000 + Math.random() * 9000)}`,
        time: "Just now",
        pickup: "Lafia Central Market",
        destination: "Federal University Lafia",
        grossFareNgn: 550,
        netEarningsNgn: 440,
        passengerName: "Amina Yusuf",
        rating: 5.0,
        paymentMethod: "CASH",
      },
      ...prev,
    ]);
  };

  const handleResetShift = () => {
    setDispatchState("WAITING");
    setOtpInput("");
    setCashConfirmed(false);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950 text-slate-100 flex flex-col font-sans select-none">
      {/* ========================================================
          1. DRIVER COCKPIT HEADER
          ======================================================== */}
      <header className="relative z-30 px-4 sm:px-8 py-3.5 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Link href="/" className="flex items-center space-x-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-amber-500 flex items-center justify-center text-slate-950 font-black text-xl shadow-lg shadow-amber-500/20 group-hover:scale-105 transition">
              🛺
            </div>
            <div>
              <span className="text-sm font-black text-white tracking-tight block">KekeGO Driver</span>
              <span className="text-[10px] text-emerald-400 font-bold block -mt-0.5">Commercial Cockpit</span>
            </div>
          </Link>

          <div className="h-6 w-px bg-slate-800 hidden sm:block" />

          <div className="hidden sm:flex items-center space-x-2 text-xs">
            <span className="font-mono bg-slate-900 px-2 py-0.5 rounded-lg border border-slate-800 text-amber-400 font-bold">
              Plate: LAF-882-XA
            </span>
            <span className="text-slate-400">•</span>
            <span className="text-slate-300">Bajaj RE 4S</span>
          </div>
        </div>

        {/* Online / Offline Availability Toggle */}
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => {
              setIsOnline(!isOnline);
              if (isOnline) setDispatchState("WAITING");
            }}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-xl font-bold text-xs transition shadow-lg ${
              isOnline
                ? "bg-emerald-500 text-slate-950 shadow-emerald-500/25"
                : "bg-slate-900 border border-slate-800 text-slate-400"
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{isOnline ? "ONLINE (Active)" : "OFFLINE"}</span>
          </button>

          {/* Quick Stats Pill */}
          <button
            type="button"
            onClick={() => setActiveDrawer("earnings")}
            className="hidden md:flex items-center space-x-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 px-3 py-1.5 rounded-xl text-xs transition"
          >
            <Banknote className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-bold text-white">₦{(shiftStats.netEarningsKobo / 100).toLocaleString()}</span>
            <span className="text-[10px] text-slate-400">Net Shift</span>
          </button>

          {/* Driver Profile Button */}
          <button
            type="button"
            onClick={() => setActiveDrawer("profile")}
            className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 font-bold flex items-center justify-center text-xs shadow-md shadow-amber-500/20"
          >
            {user ? user.firstName[0] : "M"}
          </button>
        </div>
      </header>

      {/* ========================================================
          2. MAIN COCKPIT VIEWPORT
          ======================================================== */}
      <div className="relative flex-1 overflow-hidden bg-[#0a0f1d] flex flex-col justify-between">
        {/* Vector Background Map Grid */}
        <div className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #10b981 1.2px, transparent 0)`,
            backgroundSize: "36px 36px",
          }}
        />

        {/* Ambient Road Lines */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-60" xmlns="http://www.w3.org/2000/svg">
          <path d="M -100,250 C 350,220 700,280 1400,200 S 2000,350 2400,320" fill="none" stroke="#1e293b" strokeWidth="16" />
          <path d="M 300,-50 C 350,300 450,600 500,1100" fill="none" stroke="#1e293b" strokeWidth="12" />
          <path d="M 800,-50 C 750,350 900,750 1000,1100" fill="none" stroke="#1e293b" strokeWidth="12" />
        </svg>

        {/* Radar Scanning Ring (When Online & Waiting) */}
        {isOnline && dispatchState === "WAITING" && (
          <div className="relative z-10 my-auto flex flex-col items-center justify-center text-center p-6 space-y-4">
            <div className="relative w-36 h-36 flex items-center justify-center mx-auto">
              <div className="absolute inset-0 rounded-full bg-emerald-500/10 animate-ping" />
              <div className="absolute inset-4 rounded-full bg-emerald-500/20 animate-pulse" />
              <div className="w-20 h-20 rounded-full bg-emerald-500/30 border-2 border-emerald-500 flex items-center justify-center text-4xl shadow-xl shadow-emerald-500/20">
                🛺
              </div>
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-white flex items-center justify-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Scanning for Passenger Requests...</span>
              </h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Connected to KekeGO Dispatcher in Lafia Central, Modern Market & University Axis.
              </p>
            </div>

            {/* Test Simulation Trigger Button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleSimulateIncomingOffer}
                className="px-4 py-2 bg-slate-900/90 hover:bg-slate-800 text-amber-400 border border-amber-500/40 rounded-xl text-xs font-bold transition flex items-center space-x-2 shadow-lg"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Simulate Incoming Ride Dispatch</span>
              </button>
            </div>
          </div>
        )}

        {/* Offline Banner (When Offline) */}
        {!isOnline && (
          <div className="relative z-10 my-auto flex flex-col items-center justify-center text-center p-6 space-y-4">
            <div className="w-20 h-20 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500 text-3xl">
              <Power className="w-8 h-8 text-slate-600" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-300">You Are Currently Offline</h3>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Toggle the switch in the top bar to go ONLINE and begin receiving commercial ride requests.
              </p>
            </div>
          </div>
        )}

        {/* ----------------------------------------------------
            ACTIVE TRIP / DISPATCH MANAGEMENT OVERLAYS
            ---------------------------------------------------- */}

        {/* 1. INCOMING DISPATCH MODAL (RidePopUp) */}
        {dispatchState === "OFFER_RECEIVED" && (
          <div className="relative z-20 mx-auto w-full max-w-md p-4 animate-in slide-in-from-bottom duration-300">
            <div className="bg-slate-950/95 backdrop-blur-2xl border-2 border-amber-500 rounded-3xl p-6 shadow-2xl space-y-5">
              {/* Header with Countdown Bar */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                  <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                    New Ride Dispatch Available
                  </span>
                </div>
                <div className="text-xs font-mono font-black bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-lg border border-amber-500/40">
                  {countdown}s
                </div>
              </div>

              {/* Urgency Progress Bar */}
              <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-amber-500 h-full transition-all duration-1000 ease-linear"
                  style={{ width: `${(countdown / 15) * 100}%` }}
                />
              </div>

              {/* Trip Particulars */}
              <div className="space-y-3 bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <div className="space-y-2">
                  <div className="flex items-start space-x-2.5 text-xs">
                    <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase">Pickup Point (600m away)</p>
                      <p className="font-bold text-white">Lafia Central Market (Makurdi-Jos Road)</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-2.5 text-xs pt-1 border-t border-slate-800">
                    <Navigation className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase">Destination (4.6 km)</p>
                      <p className="font-bold text-white">Federal University Lafia (Permanent Site)</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
                  <div>
                    <p className="text-[10px] text-slate-400">Standard Keke</p>
                    <p className="text-base font-black text-emerald-400">₦440 Take-Home</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-slate-400">Gross Fare</p>
                    <p className="text-xs font-mono text-slate-300">₦550 (Cash)</p>
                  </div>
                </div>
              </div>

              {/* Accept & Decline Controls */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleDeclineOffer}
                  className="py-3 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white font-bold rounded-xl text-xs transition border border-slate-800"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={handleAcceptOffer}
                  className="py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs shadow-xl shadow-emerald-500/25 transition transform active:scale-95 flex items-center justify-center space-x-1"
                >
                  <span>ACCEPT DISPATCH</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. ACCEPTED / HEADING TO PICKUP */}
        {dispatchState === "ACCEPTED" && (
          <div className="relative z-20 mx-auto w-full max-w-md p-4 animate-in slide-in-from-bottom duration-300">
            <div className="bg-slate-950/95 backdrop-blur-2xl border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-bold text-white">Heading to Passenger Pickup</span>
                </div>
                <span className="text-xs font-mono text-emerald-400 font-bold">~2 mins away</span>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-white">Amina Yusuf</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Lafia Central Market (Main Gate)</p>
                </div>
                <a
                  href="tel:+2348033333333"
                  className="p-2.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl hover:bg-emerald-500/30 transition"
                  title="Call Passenger"
                >
                  <Phone className="w-4 h-4" />
                </a>
              </div>

              <button
                type="button"
                onClick={() => setDispatchState("ARRIVED")}
                className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-xl shadow-amber-500/20 transition flex items-center justify-center space-x-2"
              >
                <span>I HAVE ARRIVED AT PICKUP</span>
                <CheckCircle2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* 3. ARRIVED AT PICKUP & PASSENGER OTP VERIFICATION */}
        {dispatchState === "ARRIVED" && (
          <div className="relative z-20 mx-auto w-full max-w-md p-4 animate-in slide-in-from-bottom duration-300">
            <div className="bg-slate-950/95 backdrop-blur-2xl border border-amber-500/40 rounded-3xl p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wide">
                  Awaiting Passenger Boarding
                </span>
                <span className="text-xs text-slate-400">At Market Gate</span>
              </div>

              <div className="text-center space-y-1">
                <h4 className="text-sm font-bold text-white">Ask Amina for 4-Digit Security OTP</h4>
                <p className="text-[11px] text-slate-400">
                  Verification ensures passenger identity and authorizes trip commencement
                </p>
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  maxLength={4}
                  value={otpInput}
                  onChange={(e) => {
                    setOtpInput(e.target.value);
                    setOtpError(false);
                  }}
                  placeholder="Enter 4-digit code (e.g. 7419)"
                  className="w-full text-center text-xl font-mono font-black tracking-widest bg-slate-900 border-2 border-slate-700 focus:border-amber-500 rounded-2xl py-3 text-white focus:outline-none transition"
                />

                {otpError && (
                  <p className="text-[11px] text-rose-400 text-center font-semibold">
                    Invalid OTP. Please check code on passenger screen.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleVerifyOtp}
                className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow-xl shadow-emerald-500/25 transition flex items-center justify-center space-x-2"
              >
                <span>Verify OTP & Start Trip</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* 4. IN TRIP / NAVIGATING TO DESTINATION */}
        {dispatchState === "IN_TRIP" && (
          <div className="relative z-20 mx-auto w-full max-w-md p-4 animate-in slide-in-from-bottom duration-300">
            <div className="bg-slate-950/95 backdrop-blur-2xl border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-bold text-white">Navigating to Destination</span>
                </div>
                <span className="text-xs font-mono text-amber-400 font-bold">~9 mins</span>
              </div>

              <div className="space-y-2">
                <p className="text-xs text-slate-400">Destination Landmark:</p>
                <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl flex items-center space-x-2 text-xs font-bold text-white">
                  <Navigation className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Federal University Lafia (Permanent Site Gate)</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCompleteTrip}
                className="w-full py-3.5 bg-blue-500 hover:bg-blue-400 text-white font-bold text-xs rounded-xl shadow-xl shadow-blue-500/25 transition flex items-center justify-center space-x-2"
              >
                <span>Arrived at Destination • Complete Trip</span>
                <CheckCircle2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* 5. TRIP COMPLETED & FARE COLLECTION */}
        {dispatchState === "COMPLETED" && (
          <div className="relative z-20 mx-auto w-full max-w-md p-4 animate-in slide-in-from-bottom duration-300">
            <div className="bg-slate-950/95 backdrop-blur-2xl border border-emerald-500/40 rounded-3xl p-6 shadow-2xl space-y-5 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>

              <div className="space-y-1">
                <h4 className="text-base font-bold text-white">Trip Finished Successfully</h4>
                <p className="text-xs text-slate-400">
                  UniLafia Permanent Site • 4.6 km completed
                </p>
              </div>

              {/* Commission & Settlement Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2.5 text-xs text-left">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Gross Passenger Fare:</span>
                  <span className="text-white font-mono font-bold">₦550.00</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Platform Commission (15%):</span>
                  <span className="font-mono text-rose-400">-₦82.50</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Fleet Partner Fee (5%):</span>
                  <span className="font-mono text-rose-400">-₦27.50</span>
                </div>
                <div className="pt-2 border-t border-slate-800 flex items-center justify-between font-bold text-sm">
                  <span className="text-emerald-400">Driver Net Take-Home (80%):</span>
                  <span className="text-emerald-400 font-mono font-black">+₦440.00</span>
                </div>
              </div>

              {/* Cash Confirmation Button */}
              {!cashConfirmed ? (
                <button
                  type="button"
                  onClick={handleConfirmCashPayment}
                  className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl shadow-xl shadow-emerald-500/25 transition"
                >
                  Confirm ₦550 Cash Received From Passenger
                </button>
              ) : (
                <div className="space-y-2">
                  <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 font-bold">
                    ✓ ₦550 cash payment confirmed & shift totals updated!
                  </div>
                  <button
                    type="button"
                    onClick={handleResetShift}
                    className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-xl transition"
                  >
                    Return to Online Shift (Ready for Next Ride)
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bottom Shift Footer Bar */}
        <div className="relative z-10 px-4 sm:px-8 py-3 bg-slate-950/90 backdrop-blur-md border-t border-slate-800 flex items-center justify-between text-xs">
          <div className="flex items-center space-x-4">
            <button
              type="button"
              onClick={() => setActiveDrawer("earnings")}
              className="text-slate-300 hover:text-white flex items-center space-x-1.5 font-semibold"
            >
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>Shift Earnings</span>
            </button>
            <span className="text-slate-700">•</span>
            <button
              type="button"
              onClick={() => setActiveDrawer("history")}
              className="text-slate-300 hover:text-white flex items-center space-x-1.5 font-semibold"
            >
              <History className="w-3.5 h-3.5 text-amber-400" />
              <span>Trip Logs ({shiftStats.tripsCount})</span>
            </button>
            <span className="text-slate-700 hidden sm:inline">•</span>
            <button
              type="button"
              onClick={() => setActiveDrawer("vehicle")}
              className="text-slate-300 hover:text-white hidden sm:flex items-center space-x-1.5 font-semibold"
            >
              <Car className="w-3.5 h-3.5 text-blue-400" />
              <span>Vehicle Docs</span>
            </button>
          </div>

          <div className="text-[11px] text-slate-400 flex items-center space-x-1.5">
            <span className="text-emerald-400 font-bold">80% Net Rate</span>
            <span>•</span>
            <span>Lafia Central Territory</span>
          </div>
        </div>
      </div>

      {/* ========================================================
          3. SECONDARY DRAWERS (EARNINGS, HISTORY, VEHICLE, PROFILE)
          ======================================================== */}
      {activeDrawer !== "none" && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={() => setActiveDrawer("none")}
          />

          <div className="relative w-full max-w-md bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl z-10 animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="p-6 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                {activeDrawer === "earnings" && "Shift Revenue & Wallet"}
                {activeDrawer === "history" && "Today's Completed Trips"}
                {activeDrawer === "vehicle" && "Vehicle & VIO Particulars"}
                {activeDrawer === "profile" && "Driver Profile & Compliance"}
              </h3>
              <button
                type="button"
                onClick={() => setActiveDrawer("none")}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Earnings Drawer */}
              {activeDrawer === "earnings" && (
                <div className="space-y-4">
                  <div className="bg-gradient-to-br from-emerald-500/20 via-slate-950 to-slate-950 border border-emerald-500/30 rounded-3xl p-5 space-y-2">
                    <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Net Shift Earnings (80%)</p>
                    <p className="text-3xl font-black text-emerald-400">₦{(shiftStats.netEarningsKobo / 100).toLocaleString()}</p>
                    <p className="text-xs text-slate-400">Total trips completed today: {shiftStats.tripsCount}</p>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Gross Fare Collected</span>
                      <span className="text-white font-mono font-bold">₦{(shiftStats.grossFareKobo / 100).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-400">
                      <span>Platform Commission (15%)</span>
                      <span className="font-mono text-rose-400">-₦{(shiftStats.platformFeeKobo / 100).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-400">
                      <span>Fleet Partner Commission (5%)</span>
                      <span className="font-mono text-rose-400">-₦{(shiftStats.partnerFeeKobo / 100).toLocaleString()}</span>
                    </div>
                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                      <span className="text-slate-400">Current Wallet Reserve</span>
                      <span className="text-white font-mono font-bold">₦{(shiftStats.walletBalanceKobo / 100).toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Bank Payout Card */}
                  <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3 text-xs">
                    <h4 className="font-bold text-white">Bank Payout Particulars</h4>
                    <p className="text-[11px] text-slate-400">
                      Guaranty Trust Bank (GTBank) • 0128941209 (Musa Ibrahim)
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setPayoutRequested(true);
                        setTimeout(() => setPayoutRequested(false), 3000);
                      }}
                      className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition"
                    >
                      Request Instant Shift Payout
                    </button>
                    {payoutRequested && (
                      <p className="text-xs text-emerald-400 text-center font-bold">
                        ✓ Payout request sent to NUBAN settlement queue!
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* History Drawer */}
              {activeDrawer === "history" && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Today&apos;s Shift Logs</h4>
                  <div className="space-y-2.5">
                    {shiftTrips.map((trip) => (
                      <div
                        key={trip.id}
                        className="p-3.5 bg-slate-950 border border-slate-800 rounded-2xl space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-amber-400">{trip.rideNumber}</span>
                          <span className="text-[10px] text-slate-400">{trip.time}</span>
                        </div>
                        <p className="text-slate-300 truncate">📍 {trip.pickup} → {trip.destination}</p>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-900 text-[11px]">
                          <span className="text-slate-400">{trip.passengerName} • {trip.rating} ★</span>
                          <span className="text-emerald-400 font-bold font-mono">+₦{trip.netEarningsNgn} Net</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Vehicle Particulars Drawer */}
              {activeDrawer === "vehicle" && (
                <div className="space-y-4 text-xs">
                  <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Plate Number</span>
                      <span className="font-mono font-bold text-amber-400">LAF-882-XA</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Make & Model</span>
                      <span className="text-white font-medium">Bajaj RE 4S (Yellow Livery)</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Passenger Capacity</span>
                      <span className="text-white">3 Licensed Passengers</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Fleet Partner</span>
                      <span className="text-white">Karu Rapid Transit Ltd.</span>
                    </div>
                  </div>

                  <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 space-y-2 text-emerald-300">
                    <p className="font-bold flex items-center space-x-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span>Roadworthiness & VIO Verified</span>
                    </p>
                    <p className="text-[11px] text-slate-300">
                      Physical inspection passed at Lafia Municipal Testing Depot. Valid through Dec 2026.
                    </p>
                  </div>
                </div>
              )}

              {/* Profile Drawer */}
              {activeDrawer === "profile" && (
                <div className="space-y-4 text-xs">
                  <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Operator Name</span>
                      <span className="font-bold text-white">Musa Ibrahim</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Phone Number</span>
                      <span className="text-white font-mono">{user?.phoneNumber || "+2348022222222"}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Commercial Rating</span>
                      <span className="text-amber-400 font-bold">4.9 ★ (185 Trips)</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Driver License</span>
                      <span className="text-white font-mono">NAS-088192-E (Class E Commercial)</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Drawer Logout Button */}
            <div className="p-6 border-t border-slate-800">
              <button
                type="button"
                onClick={logout}
                className="w-full py-3 bg-slate-950 hover:bg-rose-500/10 border border-slate-800 hover:border-rose-500/30 text-rose-400 font-bold rounded-2xl text-xs flex items-center justify-center space-x-2 transition"
              >
                <LogOut className="w-4 h-4" />
                <span>End Shift & Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}