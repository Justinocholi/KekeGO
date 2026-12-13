export const zones = [
  {
    name: "Lafia",
    region: "Nasarawa",
    stops: [
      "Lafia Modern Market",
      "Lafia City Gate",
      "DASH Hospital",
      "Federal University Lafia",
      "Lafia Motor Park",
      "Shabu Junction",
    ],
  },
  {
    name: "Keffi",
    region: "Nasarawa",
    stops: [
      "Keffi Main Market",
      "NSUK Main Gate",
      "Keffi Roundabout",
      "Federal Medical Centre",
      "Angwan Lambu",
    ],
  },
  {
    name: "Karu",
    nearby: true,
    region: "Nasarawa",
    stops: [
      "Mararaba Market",
      "Ado Junction",
      "New Karu Market",
      "Masaka Market",
      "One Man Village",
      "Orange Market",
      "New Nyanya",
      "Karu Secretariat",
    ],
  },
  {
    name: "Karu FCT",
    nearby: true,
    region: "Abuja",
    stops: [
      "Karu Market",
      "Karu General Hospital",
      "Karu Site",
      "Karu Roundabout",
      "Jikwoyi Phase 1",
    ],
  },
  {
    name: "Akwanga",
    region: "Nasarawa",
    stops: [
      "Akwanga Market",
      "Akwanga Roundabout",
      "College of Education",
      "Akwanga Motor Park",
    ],
  },
  {
    name: "Kubwa",
    region: "Abuja",
    stops: [
      "Kubwa Village Market",
      "Kubwa General Hospital",
      "Phase 4 Gate",
      "Kubwa Train Station",
      "Arab Road Junction",
    ],
  },
  {
    name: "Bwari",
    region: "Abuja",
    stops: [
      "Bwari Market",
      "Bwari Motor Park",
      "Nigerian Law School",
      "Bwari General Hospital",
    ],
  },
  {
    name: "Gwagwalada",
    region: "Abuja",
    stops: [
      "Gwagwalada Market",
      "University Teaching Hospital",
      "Phase 3 Junction",
      "Gwagwalada Motor Park",
    ],
  },
  {
    name: "Lugbe",
    region: "Abuja",
    stops: [
      "Lugbe Market",
      "Federal Housing Gate",
      "Lugbe Zone 5",
      "Lugbe Police Station",
    ],
  },
];
export const fare = 700;
export const money = (value: number) => "₦" + value.toLocaleString("en-NG");
export const labels = {
  waiting: "Finding a driver",
  accepted: "Driver on the way",
  arrived: "Driver at pickup",
  riding: "On your way",
  completed: "Trip complete",
  cancelled: "Trip cancelled",
  expired: "Request expired",
};
export type Trip = {
  id: string;
  zone: string;
  pickup: string;
  destination: string;
  price: number;
  status: keyof typeof labels;
  created: number;
  riderName?: string;
  riderPhone?: string;
  driverName?: string;
  driverPhone?: string;
  plate?: string;
  pin?: string;
};
export type Dashboard = {
  approval?: "pending" | "approved" | "rejected";
  earnings?: number;
  applications?: {
    id: string;
    name: string;
    phone: string;
    zone: string;
    plate: string;
  }[];
  active?: Trip;
  history: Trip[];
  offers: Trip[];
  driver?: { name: string; zone: string; plate: string };
};
