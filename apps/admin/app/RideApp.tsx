"use client";
import { useState, useRef, useEffect } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  ArrowUpDown,
  MapPin,
  ChevronDown,
  Phone,
  Menu,
  X,
  Banknote,
  ShieldCheck,
} from "lucide-react";
import {
  zones,
  labels,
  fare,
  money,
  type Dashboard,
  type Trip,
} from "../src/lib/trips";
import { auth, useAccount, Login, DriverApplication } from "./BookingAccount";
import { Nearby, RoadEstimate } from "./Karu";
import "./ride.css";

function Directions({
  zone,
  pickup,
  destination,
}: {
  zone: string;
  pickup: string;
  destination: string;
}) {
  const area = zones.find((z) => z.name === zone);
  const place = (stop: string) =>
    [stop, zone, area?.region, "Nigeria"].join(", ");
  const params = new URLSearchParams({
    api: "1",
    origin: place(pickup),
    destination: place(destination),
    travelmode: "driving",
  });
  return (
    <a
      href={"https://www.google.com/maps/dir/?" + params}
      target="_blank"
      rel="noreferrer"
    >
      View directions ↗
    </a>
  );
}
function Route({ trip }: { trip: Trip }) {
  return (
    <div className="journey">
      <strong>{trip.pickup}</strong>
      <span>↓ {trip.destination}</span>
      <small>
        {trip.zone} · {money(trip.price)} cash
      </small>
      <Directions {...trip} />
    </div>
  );
}

export default function RideApp({ driving = false }: { driving?: boolean }) {
  const account = useAccount();
  return (
    <Booking key={account ?? "guest"} driving={driving} account={account} />
  );
}

function Booking({
  driving,
  account,
}: {
  driving: boolean;
  account?: string | null;
}) {
  const [view, setView] = useState("ride");
  useEffect(() => {
    if (!account || driving) return;
    const saved = sessionStorage.getItem("keke-selection");
    if (!saved) return;
    sessionStorage.removeItem("keke-selection");
    const [area, from, to] = saved.split("|");
    const selected = zones.find((z) => z.name === area);
    if (
      from !== to &&
      selected?.stops.includes(from) &&
      selected.stops.includes(to)
    ) {
      setZone(selected);
      setPickup(from);
      setDestination(to);
      setView("quote");
    }
  }, [account, driving]);
  const [menu, setMenu] = useState(false);
  const [zone, setZone] = useState(zones[0]);
  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");
  const [online, setOnline] = useState(false);
  const [data, setData] = useState<Dashboard>({ history: [], offers: [] });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [receipt, setReceipt] = useState<Trip>();
  const [cancel, setCancel] = useState(false);
  const pending = useRef<Promise<void> | null>(null);
  const previous = useRef<string>();
  const trip = data.active;
  function navigate(name: string) {
    if (name !== "quote" && !account)
      sessionStorage.removeItem("keke-selection");
    setView(name);
    setMenu(false);
    setError("");
    setReceipt(undefined);
    setCancel(false);
  }
  async function send(action: string, fields: Record<string, unknown> = {}) {
    if (pending.current && action === "refresh") return;
    const task = (pending.current ?? Promise.resolve()).then(() =>
      update(action, fields),
    );
    pending.current = task;
    await task;
    if (pending.current === task) pending.current = null;
  }
  async function update(action: string, fields: Record<string, unknown>) {
    if (action !== "refresh") {
      setBusy(true);
      setError("");
    }
    try {
      const token = auth
        ? (await auth.getSession()).data.session?.access_token
        : undefined;
      if (auth && !token) return;
      const response = await fetch("/api/trips", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
        body: JSON.stringify({
          mode: driving ? "driver" : "rider",
          online,
          action,
          id: trip?.id,
          ...fields,
        }),
        signal: AbortSignal.timeout(10000),
      });
      const result = await response.json();
      setOffline(false);
      if (!response.ok) {
        setError(result.error);
        return;
      }
      if (previous.current && !result.active) {
        setReceipt(result.history.find((t: Trip) => t.id === previous.current));
        setCancel(false);
        setError("");
        setView("ride");
      }
      previous.current = result.active?.id;
      setData(result);
      if (action !== "refresh") setView("ride");
    } catch {
      setOffline(true);
    } finally {
      setBusy(false);
    }
  }
  const refresh = useRef(send);
  useEffect(() => {
    refresh.current = send;
  });
  useEffect(() => {
    if (auth && !account) return;
    void refresh.current("refresh");
    const timer = setInterval(() => void refresh.current("refresh"), 3500);
    return () => clearInterval(timer);
  }, [online, account]);
  function stopInput(start: boolean) {
    const value = start ? pickup : destination;
    return (
      <label className="stop">
        <i className={start ? "dot" : "square"} />
        <select
          aria-label={start ? "Pickup" : "Destination"}
          required
          value={value}
          onChange={(e) => {
            (start ? setPickup : setDestination)(e.target.value);
            setError("");
          }}
          className={value ? "filled" : ""}
        >
          <option value="" disabled>
            {start ? "Choose pickup location" : "Where are you going?"}
          </option>
          {zone.stops.map((stop) => (
            <option
              key={stop}
              disabled={stop === (start ? destination : pickup)}
            >
              {stop}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const actionButton = (label: string, action: string, fields = {}) => (
    <button className="go" disabled={busy} onClick={() => send(action, fields)}>
      {label}
      <ArrowRight />
    </button>
  );
  function panel() {
    if (view === "help")
      return (
        <>
          <h1>How it works</h1>
          <div className="tips">
            <h3>Choose your area</h3>
            <p>
              Pick two stops in the same town. Arrange a precise meeting point
              by phone once matched.
            </p>
            <h3>Meet your driver</h3>
            <p>
              Check the plate before sharing your pickup PIN. Requests expire
              after 15 minutes without a match.
            </p>
            <h3>Pay in cash</h3>
            <p>
              Pay the quoted fare at drop-off. For an emergency, call{" "}
              <a href="tel:112">112</a>.
            </p>
            <p>
              {auth
                ? "Drivers must apply and be approved before accepting rides."
                : "Drivers need an access code from their dispatcher."}
            </p>
          </div>
        </>
      );
    if (auth && !account && (driving || view === "history"))
      return account === undefined ? <p>Checking session…</p> : <Login />;
    if (view === "review" && data.applications)
      return (
        <>
          <h1>Driver reviews</h1>
          {!data.applications.length && <p>No pending applications.</p>}
          <div className="list">
            {data.applications.map((d) => (
              <article key={d.id}>
                <strong>
                  {d.name} · {d.plate}
                </strong>
                <span>
                  {d.zone} · {d.phone}
                </span>
                {actionButton("Approve driver", "approve", { id: d.id })}
                <button
                  disabled={busy}
                  onClick={() => send("reject", { id: d.id })}
                >
                  Reject application
                </button>
              </article>
            ))}
          </div>
        </>
      );
    if (view === "history")
      return (
        <>
          <h1>My trips</h1>
          {data.earnings !== undefined && (
            <p>Total cash fares · {money(data.earnings)}</p>
          )}
          {!data.history.length && <p>Your past trips will appear here.</p>}
          <div className="list">
            {data.history.map((t) => (
              <article key={t.id}>
                <small>
                  {new Date(t.created).toLocaleDateString("en-GB")} ·{" "}
                  {labels[t.status]}
                </small>
                <Route trip={t} />
              </article>
            ))}
          </div>
        </>
      );
    if (receipt)
      return (
        <>
          <h1>{labels[receipt.status]}</h1>
          <Route trip={receipt} />
          {receipt.status === "completed" && (
            <p>Cash fare · {money(receipt.price)}</p>
          )}
          <button
            className="go"
            onClick={() => {
              navigate("ride");
              setPickup("");
              setDestination("");
            }}
          >
            {driving ? "Back to requests" : "Book another ride"}
            <ArrowRight />
          </button>
        </>
      );
    if (trip) {
      const phone = driving ? trip.riderPhone : trip.driverPhone;
      return (
        <>
          <h1>{labels[trip.status]}</h1>
          <Route trip={trip} />
          {trip.status === "waiting" && (
            <p>
              Waiting for a driver in {trip.zone}. This request expires at{" "}
              {new Date(trip.created + 900000).toLocaleTimeString("en-NG", {
                hour: "numeric",
                minute: "2-digit",
              })}
              .
            </p>
          )}
          {phone && (
            <a className="contact" href={"tel:" + phone}>
              <Phone size={20} />
              {driving ? trip.riderName : trip.driverName} {trip.plate} ·{" "}
              {phone}
            </a>
          )}
          {!driving && phone && trip.status !== "riding" && (
            <p>
              Pickup PIN <b>{trip.pin}</b> · Share only after checking the
              plate.
            </p>
          )}
          {driving &&
            trip.status === "accepted" &&
            actionButton("I’ve arrived", "arrive")}
          {driving && trip.status === "arrived" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send("start", {
                  pin: new FormData(e.currentTarget).get("pin"),
                });
              }}
            >
              <input
                required
                name="pin"
                inputMode="numeric"
                pattern="[0-9]{4}"
                placeholder="Passenger’s 4-digit PIN"
              />
              <button className="go" disabled={busy}>
                Start trip
              </button>
            </form>
          )}
          {driving &&
            trip.status === "riding" &&
            actionButton("Confirm cash & finish", "finish")}
          {trip.status !== "riding" &&
            (cancel ? (
              <>
                {actionButton("Confirm cancellation", "cancel")}
                <button onClick={() => setCancel(false)}>Keep trip</button>
              </>
            ) : (
              <button className="cancel" onClick={() => setCancel(true)}>
                Cancel trip
              </button>
            ))}
        </>
      );
    }
    if (driving) {
      if (auth && !data.driver)
        return (
          <DriverApplication approval={data.approval} send={send} busy={busy} />
        );
      if (!data.driver)
        return (
          <>
            <h1>Driver sign in</h1>
            <p>Use the code issued by your dispatcher.</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send("signin", {
                  code: new FormData(e.currentTarget).get("code"),
                });
              }}
            >
              <input
                type="password"
                name="code"
                placeholder="Driver access code"
                required
              />
              <button className="go" disabled={busy}>
                Sign in <ArrowRight />
              </button>
            </form>
          </>
        );
      return (
        <>
          <h1>{online ? "Ride requests" : "You’re offline"}</h1>
          <p>
            {data.driver.name} · {data.driver.zone} · {data.driver.plate}
          </p>
          <button className="go" onClick={() => setOnline(!online)}>
            {online ? "Go offline" : "Go online"}
          </button>
          {online &&
            (!data.offers.length ? (
              <p>Waiting for nearby requests…</p>
            ) : (
              <div className="list">
                {data.offers.map((t) => (
                  <article key={t.id}>
                    <Route trip={t} />
                    {actionButton("Accept ride", "accept", { id: t.id })}
                  </article>
                ))}
              </div>
            ))}
          {!auth && (
            <button
              onClick={() => {
                setOnline(false);
                send("signout");
              }}
            >
              Sign out
            </button>
          )}
        </>
      );
    }
    if (view === "quote")
      return (
        <>
          <button className="back" onClick={() => navigate("ride")}>
            <ArrowLeft size={17} /> Edit stops
          </button>
          {(!auth || account) && <h1>Confirm ride</h1>}
          <div className="journey">
            <strong>
              {pickup} → {destination}
            </strong>
            <span>
              {zone.name}, {zone.region} · {money(fare)} cash at drop-off
            </span>
            {zone.nearby && (
              <RoadEstimate pickup={pickup} destination={destination} />
            )}
            <Directions
              zone={zone.name}
              pickup={pickup}
              destination={destination}
            />
          </div>
          {auth && !account ? (
            account === undefined ? (
              <p>Checking session…</p>
            ) : (
              <Login />
            )
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send("request", {
                  ...Object.fromEntries(new FormData(e.currentTarget)),
                  zone: zone.name,
                  pickup,
                  destination,
                });
              }}
            >
              <input
                name="name"
                autoComplete="given-name"
                required
                maxLength={50}
                placeholder="Your first name"
              />
              <input
                name="phone"
                autoComplete="tel"
                type="tel"
                required
                pattern="0[789][0-9]{9}"
                title="11 digits starting with 07, 08 or 09"
                placeholder="Phone number (08012345678)"
              />
              <small>Only your matched driver sees your name and number.</small>
              <button className="go" disabled={busy}>
                Request keke · {money(fare)} <ArrowRight />
              </button>
            </form>
          )}
        </>
      );
    return (
      <>
        <label className="area">
          <MapPin size={17} strokeWidth={2.5} />
          {zone.name}, {zone.region}
          <ChevronDown size={16} />
          <select
            aria-label="Service area"
            value={zone.name}
            onChange={(e) => {
              setZone(zones.find((z) => z.name === e.target.value)!);
              setPickup("");
              setDestination("");
            }}
          >
            {["Nasarawa", "Abuja"].map((region) => (
              <optgroup label={region} key={region}>
                {zones
                  .filter((z) => z.region === region)
                  .map((z) => (
                    <option key={z.name} value={z.name}>
                      {z.name}, {region}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <h1 className="hero">
          Book a <em>keke</em>
        </h1>
        <p>Get around Nasarawa and Abuja with ease.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (auth && !account)
              sessionStorage.setItem(
                "keke-selection",
                [zone.name, pickup, destination].join("|"),
              );
            navigate("quote");
          }}
        >
          {zone.nearby && (
            <Nearby
              key={[zone.name, pickup, destination].join("|")}
              stops={zone.stops}
              choose={(stop) => {
                setPickup(stop);
                if (destination === stop) setDestination("");
              }}
            />
          )}
          <div className="stops">
            {stopInput(true)}
            {stopInput(false)}
            <button
              type="button"
              aria-label="Swap stops"
              className="swap"
              onClick={() => {
                setPickup(destination);
                setDestination(pickup);
              }}
            >
              <ArrowUpDown size={18} />
            </button>
          </div>
          <button className="go">
            See fare <ArrowRight size={21} />
          </button>
        </form>
        <div className="benefits">
          <span>
            <Banknote />
            Cash payment
          </span>
          <span>
            <ShieldCheck />
            PIN verified trips
          </span>
        </div>
      </>
    );
  }
  return (
    <div className="rideApp">
      <header>
        <div className="bar">
          <a className="brand" href="/">
            Keke<span>GO</span>
          </a>
          <nav className={menu ? "open" : ""}>
            {[
              ["ride", driving ? "Drive" : "Ride"],
              ["history", "My trips"],
              ["help", "How it works"],
            ].map(([key, name]) => (
              <button
                key={key}
                className={
                  view === key || (key === "ride" && view === "quote")
                    ? "selected"
                    : ""
                }
                onClick={() => navigate(key)}
              >
                {name}
              </button>
            ))}
          </nav>
          <a className="drive" href={driving ? "/" : "/driver"}>
            {driving ? "Book a ride" : "Drive with us"}
            <ArrowUpRight size={17} />
          </a>
          <button
            className="menu"
            aria-label="Menu"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main>
        <section>
          <div className="panel">
            {data.applications && view !== "review" && (
              <button className="back" onClick={() => navigate("review")}>
                Review drivers ({data.applications.length})
              </button>
            )}
            {panel()}
            {auth && account && (
              <button
                className="back"
                onClick={() => auth?.signOut({ scope: "local" })}
              >
                Sign out
              </button>
            )}
            {(error || offline) && (
              <p role="alert">
                {offline ? "Connection lost. Retrying…" : error}
              </p>
            )}
          </div>
        </section>
        <aside aria-label="Yellow keke on the road near Aso Rock in Abuja">
          <span>
            <MapPin size={16} /> Abuja, Nigeria
          </span>
        </aside>
      </main>
    </div>
  );
}
