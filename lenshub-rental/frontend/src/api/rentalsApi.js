async function parseResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchHealth() {
  return parseResponse(await fetch("/api/health"));
}

export async function fetchDevices() {
  return parseResponse(await fetch("/api/devices"));
}

export async function fetchRentals({ status = "", date = "", category = "" } = {}) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (date) params.set("date", date);
  if (category) params.set("category", category);
  const query = params.toString();
  return parseResponse(await fetch(`/api/rentals${query ? `?${query}` : ""}`));
}

async function post(path, payload) {
  return parseResponse(
    await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  );
}

export const createRental = (payload) => post("/api/rentals", payload);
export const pickUpRental = (id) => post(`/api/rentals/${id}/pickup`);
export const extendRental = (id, payload) => post(`/api/rentals/${id}/extend`, payload);
export const fetchRental = async (id) => parseResponse(await fetch(`/api/rentals/${id}`));
export const returnRental = (id, payload) => post(`/api/rentals/${id}/return`, payload);
export const fetchReport = async (range) =>
  parseResponse(await fetch("/api/reports/returns?" + new URLSearchParams(range)));
