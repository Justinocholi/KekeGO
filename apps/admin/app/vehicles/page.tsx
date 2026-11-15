"use client";

import React, { useEffect, useState } from "react";
import { Sidebar } from "../../src/components/Sidebar";
import { Header } from "../../src/components/Header";
import { StatusChip } from "../../src/components/StatusChip";
import { EmptyState } from "../../src/components/EmptyState";
import { apiRequest } from "../../src/lib/api";
import { RefreshCw, Car, CheckCircle2, AlertTriangle, ShieldCheck } from "lucide-react";

interface VehicleRecord {
  id: string;
  plateNumber: string;
  make: string;
  model: string;
  year?: number | null;
  color: string;
  type: string;
  isVerified: boolean;
  isActive: boolean;
  driverName: string;
  driverPhone: string;
  partnerName: string;
  createdAt: string;
}

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<VehicleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchVehicles = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<VehicleRecord[]>("/admin/vehicles");
      setVehicles(data);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("Failed to load vehicles:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchVehicles();
  }, []);

  const handleUpdateVehicle = async (vehicleId: string, isVerified: boolean, isActive: boolean) => {
    setActionLoadingId(vehicleId);
    try {
      await apiRequest(`/admin/vehicles/${vehicleId}/verification`, {
        method: "PATCH",
        body: JSON.stringify({ isVerified, isActive }),
      });
      await fetchVehicles();
    } catch (err) {
      alert(`Vehicle update failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex">
      <Sidebar />

      <div className="flex-1 ml-64 flex flex-col">
        <Header
          title="Tricycle Fleet Registry"
          subtitle="Registered Bajaj, TVS, and Piaggio commercial units"
          actions={
            <button
              onClick={() => void fetchVehicles()}
              className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs flex items-center space-x-1.5 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          }
        />

        <main className="flex-1 p-8 overflow-y-auto space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            {loading ? (
              <div className="p-8 space-y-4 animate-pulse">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-14 bg-slate-800/60 rounded-xl" />
                ))}
              </div>
            ) : vehicles.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  title="No Tricycles Registered"
                  description="When drivers onboard their commercial vehicles, they will appear in this registry."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-950/40 text-slate-400 uppercase font-semibold">
                      <th className="py-3.5 px-6">Plate Number</th>
                      <th className="py-3.5 px-6">Make & Model</th>
                      <th className="py-3.5 px-6">Color</th>
                      <th className="py-3.5 px-6">Assigned Driver</th>
                      <th className="py-3.5 px-6">Fleet Operator</th>
                      <th className="py-3.5 px-6">Status</th>
                      <th className="py-3.5 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {vehicles.map((v) => {
                      const isActing = actionLoadingId === v.id;
                      return (
                        <tr key={v.id} className="hover:bg-slate-800/30 transition">
                          <td className="py-4 px-6 font-mono font-bold text-amber-400 flex items-center space-x-2">
                            <Car className="w-4 h-4 text-slate-500" />
                            <span>{v.plateNumber}</span>
                          </td>
                          <td className="py-4 px-6 text-white font-medium">
                            {v.make} {v.model} {v.year ? `(${v.year})` : ""}
                          </td>
                          <td className="py-4 px-6 text-slate-300">
                            <span className="inline-block w-2.5 h-2.5 rounded-full mr-2 bg-amber-400" />
                            {v.color}
                          </td>
                          <td className="py-4 px-6 text-slate-200">
                            <div>{v.driverName}</div>
                            <div className="text-[11px] font-mono text-slate-400">{v.driverPhone}</div>
                          </td>
                          <td className="py-4 px-6 text-slate-300">
                            {v.partnerName}
                          </td>
                          <td className="py-4 px-6 space-y-1">
                            <StatusChip status={v.isVerified ? "VERIFIED" : "PENDING_REVIEW"} />
                            {!v.isActive && (
                              <div>
                                <span className="text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-full">
                                  SUSPENDED
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="py-4 px-6 text-right space-x-2">
                            {!v.isVerified && (
                              <button
                                disabled={isActing}
                                onClick={() => handleUpdateVehicle(v.id, true, true)}
                                className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-slate-950 font-bold rounded-lg text-[11px] transition inline-flex items-center space-x-1"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                            )}

                            {v.isActive ? (
                              <button
                                disabled={isActing}
                                onClick={() => handleUpdateVehicle(v.id, v.isVerified, false)}
                                className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 font-semibold rounded-lg text-[11px] transition inline-flex items-center space-x-1"
                              >
                                <AlertTriangle className="w-3.5 h-3.5" />
                                <span>Suspend</span>
                              </button>
                            ) : (
                              <button
                                disabled={isActing}
                                onClick={() => handleUpdateVehicle(v.id, true, true)}
                                className="px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 font-semibold rounded-lg text-[11px] transition inline-flex items-center space-x-1"
                              >
                                <ShieldCheck className="w-3.5 h-3.5" />
                                <span>Reactivate</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}