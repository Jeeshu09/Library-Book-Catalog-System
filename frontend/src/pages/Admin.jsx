import { useEffect, useState } from "react";
import api from "../services/api";
import { getErrorMessage } from "../utils/errorHandler";

const emptyForm = {
  title: "",
  author: "",
  category: "",
  description: "",
  totalCopies: 1
};

async function loadAdmin(signal) {
  const [stats, users, books] = await Promise.all([
    api.get("/admin/stats", { signal }),
    api.get("/admin/users", { signal }),
    api.get("/books", { signal })
  ]);

  return {
    stats: stats.data,
    users: users.data,
    books: books.data
  };
}

export default function Admin() {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    loadAdmin(controller.signal)
      .then(result => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(getErrorMessage(err));
        }
      });

    return () => controller.abort();
  }, []);

  const reset = () => {
    setForm(emptyForm);
    setEditId(null);
  };

  const editBook = book => {
    setEditId(book._id);
    setForm({
      title: book.title,
      author: book.author,
      category: book.category,
      description: book.description || "",
      totalCopies: book.totalCopies
    });
    setError("");
    setMessage("");
    document.getElementById("book-form")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const refresh = async () => {
    try {
      setData(await loadAdmin());
    } catch (err) {
      setError("Refresh failed: " + getErrorMessage(err));
    }
  };

  const saveBook = async e => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      if (editId) {
        await api.patch(`/books/${editId}`, {
          title: form.title,
          author: form.author,
          category: form.category,
          description: form.description
        });
      } else {
        await api.post("/books", {
          ...form,
          totalCopies: Number(form.totalCopies)
        });
      }

      setMessage(editId ? "Book updated successfully" : "Book added successfully");
      reset();
      await refresh();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const deleteBook = async book => {
    if (!window.confirm(`Delete "${book.title}"?`)) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await api.delete(`/books/${book._id}`);
      if (editId === book._id) reset();
      setMessage("Book deleted successfully");
      await refresh();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const refreshPage = async () => {
    setBusy(true);
    setError("");
    await refresh();
    setBusy(false);
  };

  const inputClass = "w-full border rounded-lg px-3 py-2 bg-white text-gray-900";
  const buttonClass = "px-4 py-2 rounded-lg disabled:opacity-50";

  return (
    <div className="max-w-7xl mx-auto space-y-6 text-gray-900">
      <h2 className="text-3xl font-bold">Admin Panel</h2>

      {error && <div role="alert" className="bg-red-100 text-red-800 p-4 rounded-lg">{error}</div>}
      {message && <div role="status" className="bg-green-100 text-green-800 p-4 rounded-lg">{message}</div>}

      {!data ? (
        error ? <button disabled={busy} onClick={refreshPage}>Retry</button>
          : <p role="status">Loading admin panel...</p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              ["Users", data.stats.totalUsers],
              ["Books", data.stats.totalBooks],
              ["Borrowed", data.stats.activeBorrows],
              ["Available Titles", data.stats.availableBooks]
            ].map(([label, value]) => (
              <div key={label} className="bg-white p-5 rounded-xl shadow-sm border">
                <p className="text-gray-500">{label}</p>
                <p className="text-3xl font-bold">{value ?? 0}</p>
              </div>
            ))}
          </div>

          <section id="book-form" className="bg-white p-6 rounded-xl border">
            <h3 className="text-xl font-semibold mb-4">
              {editId ? "Edit Book" : "Add New Book"}
            </h3>

            <form onSubmit={saveBook} className="space-y-4">
              <fieldset disabled={busy} className="grid md:grid-cols-2 gap-4">
                {["title", "author", "category"].map(key => (
                  <label key={key} className="capitalize">
                    {key}
                    <input required className={inputClass}
                      value={form[key]}
                      onChange={e => setForm({ ...form, [key]: e.target.value })}
                    />
                  </label>
                ))}

                <label>
                  Total Copies
                  <input type="number" min="1" step="1" required
                    disabled={Boolean(editId)}
                    className={inputClass}
                    value={form.totalCopies}
                    onChange={e => setForm({ ...form, totalCopies: e.target.value })}
                  />
                </label>

                <label className="md:col-span-2">
                  Description
                  <textarea className={inputClass} value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                  />
                </label>
              </fieldset>

              <button disabled={busy} className={`${buttonClass} bg-indigo-600 text-white`}>
                {busy ? "Please wait..." : editId ? "Save Changes" : "Add Book"}
              </button>

              {editId && (
                <button type="button" disabled={busy} onClick={reset}
                  className={`${buttonClass} bg-gray-200 ml-3`}>
                  Cancel
                </button>
              )}
            </form>
          </section>

          <section className="bg-white p-6 rounded-xl border">
            <h3 className="text-xl font-semibold mb-4">Manage Books</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    {["Title", "Author", "Category", "Available / Total", "Actions"].map(label => (
                      <th key={label} scope="col" className="p-3">{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.books.map(book => (
                    <tr key={book._id} className="border-b">
                      <td className="p-3 font-medium">{book.title}</td>
                      <td className="p-3">{book.author}</td>
                      <td className="p-3">{book.category}</td>
                      <td className="p-3">{book.availableCopies} / {book.totalCopies}</td>
                      <td className="p-3 whitespace-nowrap">
                        <button disabled={busy} onClick={() => editBook(book)}
                          className={`${buttonClass} bg-indigo-50 text-indigo-700`}>Edit</button>
                        <button disabled={busy} onClick={() => deleteBook(book)}
                          className={`${buttonClass} bg-red-50 text-red-700 ml-2`}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!data.books.length && <p className="p-4">No books in the catalog.</p>}
            </div>
          </section>

          <section className="bg-white p-6 rounded-xl border">
            <h3 className="text-xl font-semibold mb-4">Registered Users</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-100">
                  <tr><th scope="col" className="p-3">Email</th><th scope="col" className="p-3">Role</th></tr>
                </thead>
                <tbody>
                  {data.users.map(user => (
                    <tr key={user._id} className="border-b">
                      <td className="p-3">{user.email}</td>
                      <td className="p-3 capitalize">{user.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
