import { useEffect, useState } from "react";
import { fetchDevices, fetchHealth, fetchRentals } from "./api/rentalsApi";
import { dateText, Icon, money } from "./components";
import RentalDialog from "./RentalDialog";
import ReturnReport from "./ReturnReport";

const EMPTY_FILTERS = { status: "", date: "", category: "" };
const STATUS_LABELS = {
  RESERVED: "Đã đặt",
  PICKED_UP: "Đang thuê",
  RETURNED: "Đã trả",
  CANCELLED: "Đã huỷ",
};

function Filters({ filters, onChange }) {
  function change(event) {
    onChange({ ...filters, [event.target.name]: event.target.value });
  }
  return (
    <div className="filters">
      <select aria-label="Trạng thái" name="status" value={filters.status} onChange={change}>
        <option value="">Tất cả trạng thái</option>
        {Object.entries(STATUS_LABELS).map(([value, label]) =>
          <option key={value} value={value}>{label}</option>)}
      </select>
      <select aria-label="Loại thiết bị" name="category" value={filters.category} onChange={change}>
        <option value="">Tất cả thiết bị</option>
        <option value="CAMERA">Máy ảnh</option>
        <option value="LENS">Ống kính</option>
      </select>
      <label className="date-filter">Ngày thuê
        <input type="date" name="date" value={filters.date} onChange={change} />
      </label>
      <button className="plain" disabled={!Object.values(filters).some(Boolean)}
        onClick={() => onChange(EMPTY_FILTERS)}><Icon name="reset" />Đặt lại</button>
    </div>
  );
}

function RentalRow({ rental, today, open }) {
  const { id, device, customerName, status, startDate, endDate } = rental;
  const reserved = status === "RESERVED";
  const active = status === "PICKED_UP";
  const overdue = active && endDate < today;
  const canPickUp = reserved && startDate <= today && today <= endDate;
  return (
    <tr>
      <td className="number">#{id}</td>
      <td><div className="device">
        <span className={"symbol " + device.category} title={device.category === "LENS" ? "Ống kính" : "Máy ảnh"}>
          <Icon name={device.category === "LENS" ? "lens" : "camera"} />
        </span>{device.name}
      </div></td>
      <td data-label="Khách hàng">{customerName}</td>
      <td data-label="Kỳ thuê" className="period">{dateText(startDate)} – {dateText(endDate)}</td>
      <td data-label="Tiền thuê và cọc" className="amount">
        {money(rental.rentalFee + rental.extensionFee)}
        <small>Cọc {money(rental.deposit)}</small>
      </td>
      <td data-label="Trạng thái">
        <span className={"badge " + status}>{STATUS_LABELS[status]}</span>
        {overdue && <small className="overdue">Quá hạn</small>}
      </td>
      <td><div className="actions">
        {active && <button onClick={() => open("return", rental)}>Trả máy</button>}
        {status === "RETURNED" && <button onClick={() => open("receipt", rental)}>Quyết toán</button>}
        {reserved && <button disabled={!canPickUp} title={canPickUp ? "" : "Chỉ nhận máy trong kỳ thuê"}
          onClick={() => open("pickup", rental)}>Nhận máy</button>}
        {(reserved || active) && <button disabled={endDate < today || rental.extensionCount >= 2}
          title={endDate < today ? "Đơn quá hạn" : `Đã gia hạn ${rental.extensionCount}/2 lần`}
          onClick={() => open("extend", rental)}>Gia hạn</button>}
        <button className="plain" aria-label={`Lịch sử đơn #${id}`} title="Lịch sử gia hạn"
          onClick={() => open("history", rental)}><Icon name="history" /></button>
      </div></td>
    </tr>
  );
}

export default function App() {
  const [today, setToday] = useState("");
  const [devices, setDevices] = useState([]);
  const [rentals, setRentals] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [dialog, setDialog] = useState(null);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [showReport, setShowReport] = useState(false);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError("");
    Promise.all([fetchHealth(), fetchDevices(), fetchRentals(filters)])
      .then(([health, catalog, list]) => {
        if (!current) return;
        setToday(health.today);
        setDevices(catalog.devices);
        setRentals(list.rentals);
      })
      .catch((err) => { if (current) setError(err.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [filters, revision]);

  function open(action, rental) {
    setSuccess("");
    setDialog({ action, rental });
  }

  function complete(message) {
    setDialog(null);
    setSuccess(message);
    setRevision((value) => value + 1);
  }

  return (
    <>
      <header>
        <div className="wrap bar">
          <div className="brand"><span><Icon name="aperture" /></span>LensHub</div>
          <nav aria-label="Chức năng">
            <button aria-pressed={!showReport} onClick={() => setShowReport(false)}>Đơn thuê</button>
            <button aria-pressed={showReport} disabled={!today} onClick={() => setShowReport(true)}>Báo cáo trả máy</button>
          </nav>
          <div className="today"><Icon name="calendar" />Ngày hệ thống <strong>{dateText(today)}</strong></div>
        </div>
      </header>
      <main className="wrap">
        {showReport ? <ReturnReport today={today} /> : <>
        <div className="heading">
          <h1>Đơn thuê <span className="count">{rentals.length}</span></h1>
          <button className="primary" disabled={!devices.length} onClick={() => open("create")}>
            <Icon name="plus" />Tạo đơn thuê
          </button>
        </div>
        {success && <div role="status" className="notice">{success}
          <button className="plain" aria-label="Ẩn thông báo" onClick={() => setSuccess("")}><Icon name="close" /></button>
        </div>}
        {error && <div role="alert">{error}
          <button onClick={() => setRevision((value) => value + 1)}>Thử lại</button>
        </div>}
        <section className="panel" aria-label="Danh sách đơn thuê">
          <Filters filters={filters} onChange={(next) => { setSuccess(""); setFilters(next); }} />
          <table aria-busy={loading}>
            <thead><tr>
              <th>Mã</th><th>Thiết bị</th><th>Khách hàng</th><th>Kỳ thuê</th>
              <th className="amount">Tiền thuê</th><th>Trạng thái</th><th>Thao tác</th>
            </tr></thead>
            <tbody>
              {!error && rentals.map((rental) =>
                <RentalRow key={rental.id} rental={rental} today={today} open={open} />)}
            </tbody>
          </table>
          {!error && !rentals.length && <p className="empty">
            {loading ? "Đang tải đơn thuê…" : "Không tìm thấy đơn phù hợp."}
          </p>}
        </section>
        </>}
      </main>
      {dialog && <RentalDialog {...dialog} devices={devices} today={today}
        onClose={() => setDialog(null)} onComplete={complete} />}
    </>
  );
}
