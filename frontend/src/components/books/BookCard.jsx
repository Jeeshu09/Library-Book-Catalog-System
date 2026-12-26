import { Link } from "react-router-dom";

const colors = [
  "bg-indigo-950",
  "bg-teal-900",
  "bg-slate-800",
  "bg-rose-900"
];

export default function BookCard({
  book, onBorrow, onWaitlist, isBorrowing, disabled
}) {
  const available = book.availableCopies > 0;
  const color = colors[book.title.length % colors.length];

  return (
    <article className="bg-white text-slate-900 border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition flex flex-col">
      <div className={`${color} p-6 h-56 flex items-center justify-center`}>
        <Link to={`/books/${book._id}`}
          className="w-40 h-44 overflow-hidden bg-white/10 border-l-8 border-white/30 rounded-r-lg p-4 text-white shadow-xl flex flex-col justify-between">
          <span className="text-xs uppercase tracking-widest opacity-80">
            {book.category}
          </span>
          <span className="font-serif font-bold text-base leading-tight my-2 line-clamp-3 break-words">
            {book.title}
          </span>
          <span className="text-xs opacity-80">{book.author}</span>
        </Link>
      </div>

      <div className="p-5 flex flex-col flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
          {book.category}
        </p>

        <Link to={`/books/${book._id}`} className="font-bold text-xl mt-2 hover:text-indigo-600">
          {book.title}
        </Link>

        <p className="text-sm text-slate-500 mt-1">{book.author}</p>

        <div className="flex flex-wrap items-center justify-between gap-2 my-5">
          <span className={`text-xs font-medium px-3 py-1 rounded-full ${
            available ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
          }`}>
            {available ? "Available" : "Unavailable"}
          </span>
          <span className="text-xs text-slate-500">
            {book.availableCopies} of {book.totalCopies} copies
          </span>
        </div>

        <button
          type="button"
          disabled={disabled || isBorrowing}
          onClick={() => available
            ? onBorrow(book._id)
            : onWaitlist(book._id)}
          className="mt-auto bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-3 font-medium disabled:opacity-50">
          {isBorrowing ? "Please wait..." : available ? "Borrow book" : "Join waitlist"}
        </button>
      </div>
    </article>
  );
}
