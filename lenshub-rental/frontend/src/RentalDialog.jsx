import { useEffect, useState } from "react";
import { createRental, extendRental, fetchRental, pickUpRental } from "./api/rentalsApi";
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

function afterDays(date, days) {
  const value = new Date(date + "T00:00:00Z");
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function ExtendFields({ rental }) {
  const min = afterDays(rental.endDate, 1);
  const max = afterDays(rental.endDate, 7);
  return <>
    <label>Ngày trả mới
      <input type="date" name="newEndDate" min={min} max={max} defaultValue={min} required />
    </label>
    <small>Lần {rental.extensionCount + 1}/2 · Thêm tối đa 7 ngày. Ba ngày đầu tính {money(rental.device.dailyRate)}/ngày,
      từ ngày thứ tư tính 80% giá ngày.</small>
  </>;
}

function History({ id }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetchRental(id).then(setData).catch((err) => setError(err.message));
  }, [id]);
  if (error) return <div role="alert">{error}</div>;
  if (!data) return <p>Đang tải lịch sử…</p>;
  const { rental, history } = data;
  return <>
    <p>Đã gia hạn {rental.extensionCount}/2 lần · Tổng phí <strong>{money(rental.extensionFee)}</strong></p>
    {rental.extensionCount > history.length && <small>Các lần gia hạn trước khi có nhật ký chỉ có số liệu tổng.</small>}
    {!rental.extensionCount && <small>Đơn này chưa có lần gia hạn nào.</small>}
    {history.map((item) => <div className="entry" key={item.id}>
      <small>Thực hiện ngày {dateText(item.performedDate)} · Thêm {item.addedDays} ngày</small>
      {dateText(item.oldEndDate)} → {dateText(item.newEndDate)} <strong>{money(item.fee)}</strong>
    </div>)}
  </>;
}

export default function RentalDialog({ action, rental, devices, today, onClose, onComplete }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const labels = { create: "Tạo đơn thuê", pickup: "Nhận máy", extend: "Gia hạn", history: "Lịch sử gia hạn" };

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
      } else if (action === "extend") {
        const result = await extendRental(rental.id, fields);
        onComplete(`Đã gia hạn đơn #${rental.id} đến ${dateText(result.rental.endDate)}. Phí lần này ${money(result.fee)}.`);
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
      {action === "history" ? <History id={rental.id} /> : <form onSubmit={submit}>
        {action === "extend" && <ExtendFields rental={rental} />}
        {action === "create" && <CreateFields devices={devices} today={today} />}
        {action === "pickup" && <p>Xác nhận khách đã nhận thiết bị và đặt cọc {money(rental.deposit)}?</p>}
        {error && <div role="alert">{error}</div>}
        <div className="buttons">
          <button type="button" disabled={busy} onClick={onClose}>Huỷ</button>
          <button type="submit" disabled={busy} className="primary">{busy ? "Đang lưu…" : labels[action]}</button>
        </div>
      </form>}
    </Dialog>
  );
}
