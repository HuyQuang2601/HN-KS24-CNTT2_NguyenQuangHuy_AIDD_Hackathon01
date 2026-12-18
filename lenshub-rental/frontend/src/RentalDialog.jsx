import { useState } from "react";
import { createRental, pickUpRental } from "./api/rentalsApi";
import { Dialog, dateText, money } from "./components";

function CreateFields({ devices, today }) {
  return <>
    <label>Thiết bị
      <select name="deviceId" required>
        {devices.map((device) => <option key={device.id} value={device.id}>
          {device.name} ({money(device.dailyRate)}/ngày)
        </option>)}
      </select>
    </label>
    <label>Tên khách hàng<input name="customerName" required maxLength={100} pattern=".*\S.*" /></label>
    <div className="pair">
      <label>Từ ngày<input type="date" name="startDate" defaultValue={today} min={today} required /></label>
      <label>Đến ngày<input type="date" name="endDate" defaultValue={today} min={today} required /></label>
    </div>
    <small>Mỗi đơn thuê từ 1 đến 14 ngày, tính cả ngày nhận và ngày trả.</small>
  </>;
}

export default function RentalDialog({ action, rental, devices, today, onClose, onComplete }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const labels = { create: "Tạo đơn thuê", pickup: "Nhận máy" };

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      if (action === "create") {
        const result = await createRental({ ...fields, deviceId: Number(fields.deviceId) });
        onComplete(`Đã tạo đơn #${result.rental.id} cho ${result.rental.customerName}.`);
      } else if (action === "pickup") {
        await pickUpRental(rental.id);
        onComplete(`Đã giao ${rental.device.name} cho ${rental.customerName} · Đơn #${rental.id}`);
      }
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Dialog title={labels[action] + (rental ? " #" + rental.id : "")} onClose={onClose} busy={busy}>
      {rental && <div className="summary">
        <strong>{rental.device.name} · {rental.customerName}</strong>
        <small>{dateText(rental.startDate)} – {dateText(rental.endDate)}</small>
      </div>}
      <form onSubmit={submit}>
        {action === "create" && <CreateFields devices={devices} today={today} />}
        {action === "pickup" && <p>Xác nhận khách đã nhận thiết bị và đặt cọc {money(rental.deposit)}?</p>}
        {error && <div role="alert">{error}</div>}
        <div className="buttons">
          <button type="button" disabled={busy} onClick={onClose}>Huỷ</button>
          <button type="submit" disabled={busy} className="primary">{busy ? "Đang lưu…" : labels[action]}</button>
        </div>
      </form>
    </Dialog>
  );
}
