// Run against a disposable MySQL database freshly loaded from database/init.sql.
import assert from "node:assert/strict";

if (process.argv[2] !== "--sample-data") {
  throw new Error("This test changes rentals. Use --sample-data on a fresh test database.");
}

async function request(method, path, expected, body, select = (data) => data) {
  const response = await fetch("http://127.0.0.1:8080/api" + path, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  const result = response.ok ? select(data) : data;
  console.log(method, path, body === undefined ? "" : JSON.stringify(body), response.status, JSON.stringify(result));
  assert.equal(response.status, expected);
  if (!response.ok) assert.equal(typeof data.error, "string");
  return result;
}

const get = (path, code, select) => request("GET", path, code, undefined, select);
const action = (id, name, code, body, select = ({ rental }) => rental.status) =>
  request("POST", `/rentals/${id}/${name}`, code, body, select);
const ids = ({ rentals }) => rentals.map((r) => r.id);
const health = await get("/health", 200);
assert.equal(health.today, "2026-12-21");
assert.equal(await get("/devices", 200, (data) => data.devices.length), 6);
assert.equal(await get("/rentals", 200, (data) => data.rentals.length), 20);

console.log("4.1");
assert.deepEqual(await get("/rentals?date=2026-12-22", 200, ids), [1, 3, 6, 7]);
assert.deepEqual(await get("/rentals?category=LENS&date=2026-12-22&status=PICKED_UP", 200, ids), [6, 7]);
assert.deepEqual(await get("/rentals?status=RESERVED&category=CAMERA", 200, ids), [1, 2, 9, 19]);
for (const query of ["date=2026-13-01", "date=2026-02-29", "category=FLASH", "status=BAD"]) {
  await get("/rentals?" + query, 400);
}
assert.equal(await action(1, "pickup", 200), "PICKED_UP");
await action(1, "pickup", 409);
await action(2, "pickup", 409);
await action(9999, "pickup", 404);

const booking = { deviceId: 4, customerName: "Test Lens", startDate: health.today, endDate: health.today };
const created = await request("POST", "/rentals", 201, booking,
  ({ rental: r }) => [r.id, r.rentalFee, r.deposit, r.status]);
assert.deepEqual(created.slice(1), [150000, 600000, "RESERVED"]);
await request("POST", "/rentals", 409, booking);
assert.equal(await action(created[0], "pickup", 200), "PICKED_UP");
