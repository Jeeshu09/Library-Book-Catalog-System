import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { getErrorMessage } from "../utils/errorHandler";

const formatDate = value =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric"
  });

async function loadDashboard(signal) {
  const [loans, queue] = await Promise.all([
    api.get("/borrow/my-books", { signal }),
    api.get("/borrow/waitlist", { signal })
  ]);

  return {
    records: loans.data.records || [],
    waitlist: queue.data.waitlist || []
  };
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const controller = new AbortController();

    loadDashboard(controller.signal)
      .then(result => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch(err => {
        if (!controller.signal.aborted) setError(getErrorMessage(err));
      });

    const timer = setInterval(() => setNow(Date.now()), 60000);

    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, []);

  const performAction = async (method, path) => {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const result = await api[method](path);
      setMessage(result.data.message);

      try {
        setData(await loadDashboard());
      } catch (err) {
        setError("Refresh failed: " + getErrorMessage(err));
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const active = data?.records.filter(r => r.status === "borrowed") || [];
  const history = data?.records.filter(r => r.status === "returned") || [];
  const overdue = active.filter(r => new Date(r.dueDate).getTime() < now);
  const waiting = data?.waitlist || [];

  return (
    <div className="space-y-8 text-slate-900">
      <section className="bg-indigo-950 p-6 md:p-10 rounded-2xl text-white">
        <h1 className="text-3xl font-bold">My Library</h1>
        <p className="mt-2 text-indigo-200">
          Manage your loans, due dates and reservations.
        </p>
      </section>

      {error && <p role="alert" className="bg-red-100 text-red-800 p-4 rounded-lg">{error}</p>}
      {message && <p role="status" className="bg-green-100 text-green-800 p-4 rounded-lg">{message}</p>}

      {!data ? (
        error ? (
          <button onClick={() => window.location.reload()}>Retry</button>
        ) : <p role="status">Loading your library...</p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              ["Active Loans", active.length],
              ["Overdue", overdue.length],
              ["Waitlist", waiting.length],
              ["Returned", history.length]
            ].map(([label, number]) => (
              <div key={label} className="bg-white border rounded-xl p-5">
                <p className="text-sm text-slate-500">{label}</p>
                <p className={`text-3xl mt-2 font-bold ${
                  label === "Overdue" && number > 0
                    ? "text-red-600" : "text-indigo-700"
                }`}>{number}</p>
              </div>
            ))}
          </div>

          <section>
            <h2 className="text-xl font-bold mb-4">Active Loans</h2>

            {!active.length ? (
              <div className="bg-white border rounded-xl p-8 text-center">
                <p className="font-semibold">No active loans</p>
                <Link to="/books" className="text-indigo-600 block mt-3">
                  Explore the catalog
                </Link>
              </div>
            ) : active.map(record => {
              const late = new Date(record.dueDate).getTime() < now;

              return (
                <div key={record._id}
                  className="bg-white border rounded-xl p-5 mb-3 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-lg">
                      {record.bookId?.title || "Unknown Book"}
                    </h3>
                    <p className="text-slate-500 text-sm mt-1">
                      Due {formatDate(record.dueDate)}
                    </p>
                    <span className={`inline-block mt-2 text-xs px-3 py-1 rounded-full ${
                      late ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"
                    }`}>{late ? "Overdue" : "On loan"}</span>
                  </div>

                  <button disabled={busy || !record.bookId?._id}
                    onClick={() => performAction("post", `/borrow/return/${record.bookId._id}`)}
                    className="bg-indigo-600 text-white px-5 py-3 rounded-lg disabled:opacity-50">
                    Return Book
                  </button>
                </div>
              );
            })}
          </section>

          <section>
            <h2 className="text-xl font-bold mb-4">My Waitlist</h2>
            {!waiting.length ? (
              <p className="bg-white border p-5 rounded-xl text-slate-500">
                No pending reservations.
              </p>
            ) : waiting.map(item => (
              <div key={item.bookId}
                className="bg-white border rounded-xl p-5 mb-3 flex flex-wrap justify-between items-center gap-4">
                <div>
                  <h3 className="font-semibold">{item.title}</h3>
                  <p className="text-sm text-indigo-600 mt-1">
                    Queue position: {item.position}
                  </p>
                </div>
                <button disabled={busy}
                  onClick={() => performAction("delete", `/books/${item.bookId}/waitlist`)}
                  className="text-red-700 bg-red-50 px-4 py-2 rounded-lg disabled:opacity-50">
                  Leave Waitlist
                </button>
              </div>
            ))}
          </section>

          <section>
            <h2 className="text-xl font-bold mb-4">Borrowing History</h2>
            <div className="bg-white border rounded-xl divide-y">
              {!history.length && (
                <p className="p-5 text-slate-500">No returned books yet.</p>
              )}
              {history.map(record => (
                <div key={record._id} className="p-5 flex flex-wrap justify-between gap-3">
                  <p className="font-semibold">{record.bookId?.title || "Unknown Book"}</p>
                  <span className="text-green-700 text-sm">
                    Returned {record.returnDate ? formatDate(record.returnDate) : ""}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
