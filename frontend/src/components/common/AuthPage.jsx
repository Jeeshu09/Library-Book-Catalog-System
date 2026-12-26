import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { getErrorMessage } from "../../utils/errorHandler";

export default function AuthPage({ registering = false }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "", email: "", password: ""
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const update = (key, value) => {
    setForm(previous => ({ ...previous, [key]: value }));
  };

  const submit = async e => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (registering) {
        await register(form.name.trim(), form.email.trim(), form.password);
        navigate("/login");
      } else {
        await login(form.email.trim(), form.password);
        navigate("/books");
      }
    } catch (err) {
      setError(getErrorMessage(err, "Unable to continue"));
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full border border-slate-300 rounded-lg px-4 py-3 mt-2";

  return (
    <div className="max-w-5xl mx-auto my-6 md:my-12 grid md:grid-cols-2 bg-white text-slate-900 rounded-2xl overflow-hidden shadow-sm border">
      <aside className="bg-indigo-950 text-white p-8 md:p-12 flex flex-col justify-center">
        <p className="font-semibold text-indigo-200">Library Catalog</p>

        <h1 className="text-3xl md:text-4xl font-bold leading-tight mt-5">
          Your next great read starts here.
        </h1>

        <ul className="space-y-4 mt-8 text-indigo-100 text-sm">
          <li>✓ Discover and search the book catalog</li>
          <li>✓ Borrow books and track your due dates</li>
          <li>✓ Reserve unavailable books using the waitlist</li>
        </ul>
      </aside>

      <section className="p-6 md:p-12">
        <h2 className="text-3xl font-bold">
          {registering ? "Create an account" : "Welcome back"}
        </h2>

        <p className="text-sm text-slate-500 mt-2 mb-7">
          {registering ? "Register to start borrowing." : "Sign in to manage your library."}
        </p>

        {error && (
          <p role="alert" className="bg-red-100 text-red-800 p-3 rounded-lg mb-4">
            {error}
          </p>
        )}

        <form onSubmit={submit} className="space-y-5">
          {registering && (
            <label className="block text-sm font-medium">
              Full name
              <input required minLength={2} maxLength={100}
                autoComplete="name"
                value={form.name}
                onChange={e => update("name", e.target.value)}
                className={inputClass}
              />
            </label>
          )}

          <label className="block text-sm font-medium">
            Email address
            <input required type="email" autoComplete="email"
              value={form.email}
              onChange={e => update("email", e.target.value)}
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-medium">
            Password
            <input required
              minLength={registering ? 6 : undefined}
              type={showPassword ? "text" : "password"}
              autoComplete={registering ? "new-password" : "current-password"}
              value={form.password}
              onChange={e => update("password", e.target.value)}
              className={inputClass}
            />
          </label>

          <button type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-pressed={showPassword}
            className="text-sm text-indigo-700">
            {showPassword ? "Hide password" : "Show password"}
          </button>

          <button type="submit" disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-lg disabled:opacity-50">
            {loading ? "Please wait..." : registering ? "Create account" : "Sign in"}
          </button>
        </form>

        <p className="text-sm text-slate-600 mt-6">
          {registering ? "Already registered? " : "New to the library? "}
          <Link to={registering ? "/login" : "/register"}
            className="text-indigo-700 font-semibold">
            {registering ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </section>
    </div>
  );
}
