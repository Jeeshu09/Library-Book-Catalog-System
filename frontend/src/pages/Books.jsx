import { useEffect, useMemo, useState } from "react";
import BookCard from "../components/books/BookCard";
import api from "../services/api";
import { getErrorMessage } from "../utils/errorHandler";

export default function Books() {
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    api.get("/books", { signal: controller.signal })
      .then(res => {
        if (!controller.signal.aborted) setBooks(res.data);
      })
      .catch(err => {
        if (!controller.signal.aborted) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const categories = useMemo(
    () => [...new Set(books.map(b => b.category))].filter(Boolean).sort(),
    [books]
  );

  const filtered = books.filter(book => {
    const query = search.trim().toLowerCase();
    return [book.title, book.author, book.category]
      .some(value => String(value || "").toLowerCase().includes(query))
      && (!category || book.category === category)
      && (!availableOnly || book.availableCopies > 0);
  });

  const clearFilters = () => {
    setSearch("");
    setCategory("");
    setAvailableOnly(false);
  };

  const performAction = async (id, action) => {
    setBusyId(id);
    setError("");
    setMessage("");

    try {
      const result = await api.post(`/books/${id}/${action}`);
      setMessage(result.data.message);

      try {
        const res = await api.get("/books");
        setBooks(res.data);
      } catch (err) {
        setError("Catalog refresh failed. " + getErrorMessage(err));
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-6 text-slate-900">
      <section className="bg-indigo-950 rounded-2xl p-6 md:p-10 text-white">
        <h1 className="text-3xl md:text-4xl font-bold">
          Explore the library
        </h1>
        <p className="text-indigo-200 mt-3 max-w-lg">
          Discover books, borrow available copies, or join a waitlist.
        </p>
      </section>

      <section className="bg-white rounded-xl border p-5">
        <div className="grid gap-4 md:grid-cols-3">
          <label className="text-sm font-medium md:col-span-2">
            Search books
            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Title, author or category"
              className="block mt-2 w-full border rounded-lg px-4 py-3"
            />
          </label>

          <label className="text-sm font-medium">
            Category
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="block mt-2 w-full border rounded-lg px-4 py-3 bg-white"
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between mt-5 gap-3">
          <label className="flex gap-2 items-center text-sm">
            <input type="checkbox" checked={availableOnly}
              onChange={e => setAvailableOnly(e.target.checked)} />
            Available books only
          </label>

          <button onClick={clearFilters} className="text-sm font-medium text-indigo-600">
            Clear filters
          </button>
        </div>
      </section>

      {error && (
        <p role="alert" className="bg-red-100 text-red-800 rounded-lg p-4">
          {error}
        </p>
      )}

      {message && (
        <p role="status" className="bg-green-100 text-green-800 rounded-lg p-4">
          {message}
        </p>
      )}

      {loading ? (
        <p role="status">Loading catalog...</p>
      ) : (
        <>
          <p className="text-sm text-slate-600">
            Showing {filtered.length} of {books.length} titles
          </p>

          {filtered.length === 0 ? (
            <div className="bg-white rounded-xl border p-10 text-center">
              <h2 className="font-semibold text-xl">No books found</h2>
              <button onClick={clearFilters}
                className="text-indigo-600 mt-3">Clear filters</button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map(book => (
                <BookCard key={book._id} book={book}
                  disabled={Boolean(busyId)}
                  isBorrowing={busyId === book._id}
                  onBorrow={id => performAction(id, "borrow")}
                  onWaitlist={id => performAction(id, "waitlist")}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
