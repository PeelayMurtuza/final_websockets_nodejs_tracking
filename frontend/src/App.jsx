import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "./App.css";
import "leaflet/dist/leaflet.css";

// Custom map marker icon (fix for missing default marker icons in Leaflet + Vite)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

function App() {
  const [socket, setSocket] = useState(null);
  const [status, setStatus] = useState("Connecting...");
  const [myLocation, setMyLocation] = useState(null);
  const [others, setOthers] = useState([]);

  // Setup WebSocket
  useEffect(() => {
    const ws = new WebSocket("ws://localhost:8080");

    ws.onopen = () => setStatus("Connected to WebSocket Server");
    ws.onclose = () => setStatus("Disconnected from Server");

    ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.type === "location") {
        setOthers((prev) => {
          const updated = prev.filter((p) => p.id !== data.id);
          return [...updated, data];
        });
      }
    };

    setSocket(ws);

    return () => ws.close();
  }, []);

  // Send live location to server
  useEffect(() => {
    if (!socket) return;

    if (navigator.geolocation) {
      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const locationData = {
            type: "location",
            id: Math.random().toString(36).slice(2),
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          };
          setMyLocation(locationData);
          socket.send(JSON.stringify(locationData));
        },
        (err) => console.error(err),
        { enableHighAccuracy: true }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [socket]);

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-start py-6 px-3 sm:px-6">
      <div className="w-full max-w-3xl text-center mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">
           WebSocket Location Tracker
        </h1>
        <p
          className={`text-sm ${
            status.includes("✅") ? "text-green-400" : "text-red-400"
          }`}
        >
          {status}
        </p>
      </div>

      <div className="w-full max-w-3xl flex flex-col sm:flex-row gap-6">
        {/* Info Section */}
        <div className="bg-gray-900 p-5 rounded-2xl shadow-md border border-gray-800 w-full sm:w-1/3 text-center flex flex-col justify-between">
          <div>
            {myLocation ? (
              <>
                <p className="text-lg font-semibold text-gray-200 mb-2">
                  Your Location
                </p>
                <p className="text-green-400 text-sm">
                  Lat: {myLocation.lat.toFixed(5)} <br />
                  Lng: {myLocation.lng.toFixed(5)}
                </p>
              </>
            ) : (
              <p className="text-yellow-400 text-sm">
                Fetching your location...
              </p>
            )}
          </div>

          <div className="mt-6 text-left bg-gray-800 p-3 rounded-xl border border-gray-700 overflow-y-auto max-h-48">
            <h2 className="text-md font-semibold mb-2 text-gray-200">
              Other Active Clients
            </h2>
            {others.length === 0 ? (
              <p className="text-gray-500 text-sm">No other active clients.</p>
            ) : (
              others.map((o, i) => (
                <div
                  key={i}
                  className="bg-gray-700 p-2 mb-2 rounded-lg text-sm border border-gray-600"
                >
                  <p className="text-gray-300 truncate">
                     ID: {o.id.slice(0, 6)}...
                  </p>
                  <p className="text-blue-400 text-xs">
                    Lat: {o.lat.toFixed(4)}, Lng: {o.lng.toFixed(4)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Map Section */}
        <div className="w-full sm:w-2/3 bg-gray-900 rounded-2xl overflow-hidden border border-gray-800 shadow-md h-[400px] sm:h-[500px]">
          {myLocation ? (
            <MapContainer
              center={[myLocation.lat, myLocation.lng]}
              zoom={13}
              scrollWheelZoom={true}
              className="w-full h-full"
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
              />

              {/* My Marker */}
              <Marker position={[myLocation.lat, myLocation.lng]}>
                <Popup>📍 You are here</Popup>
              </Marker>

              {/* Others Markers */}
              {others.map((o, i) => (
                <Marker key={i} position={[o.lat, o.lng]}>
                  <Popup> Client: {o.id.slice(0, 6)}</Popup>
                </Marker>
              ))}
            </MapContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-yellow-400">
              Loading map...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
