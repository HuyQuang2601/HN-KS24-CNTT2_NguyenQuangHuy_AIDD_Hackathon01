import { useEffect, useState } from "react";
import { fetchReport } from "./api/rentalsApi";
import { dateText, Icon, money } from "./components";

export default function ReturnReport({ today }) {
  const [range, setRange] = useState({ from: today.slice(0, 8) + "01", to: today });
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    setReport(null);
    setError("");
    fetchReport(range)
      .then((data) => { if (current) setReport(data); })
      .catch((err) => { if (current) setError(err.message); });
    return () => { current = false; };
  }, [range]);

  function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    if (fields.from > fields.to) {
      setError("Ngày bắt đầu phải trước hoặc trùng ngày kết thúc.");
      setReport(null);
      return;
    }
    setRange(fields);
  }

  return <>
    <div className="heading"><h1>Báo cáo trả máy</h1></div>
    <section className="panel report">
      <form className="filters" onSubmit={submit}>
        <label>Từ ngày<input type="date" name="from" defaultValue={range.from} required /></label>
        <label>Đến ngày<input type="date" name="to" defaultValue={range.to} required /></label>
        <button type="submit" className="primary"><Icon name="calendar" />Xem báo cáo</button>
      </form>
      {error && <div role="alert">{error}</div>}
      {report && <div className="results" aria-live="polite">
        <h2>Ngày trả từ {dateText(range.from)} đến {dateText(range.to)}</h2>
        <dl className="metrics">
          <div><dt>Đơn đã trả</dt><dd>{report.returnedCount}</dd></div>
          <div><dt>Đơn trả trễ</dt><dd>{report.lateCount}</dd></div>
          <div><dt>Tỷ lệ trả trễ</dt><dd>{report.lateRate}%</dd></div>
          <div><dt>Doanh thu</dt><dd>{money(report.revenue)}</dd></div>
        </dl>
        <p>Doanh thu gồm tiền thuê, phí gia hạn, phí trễ và phí hư hỏng của các đơn đã trả trong kỳ.</p>
      </div>}
    </section>
  </>;
}
