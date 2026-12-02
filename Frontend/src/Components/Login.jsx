import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { DEMO_CREDENTIALS, signInDemo } from "../demoAuth";

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState(DEMO_CREDENTIALS.email);
  const [password, setPassword] = useState(DEMO_CREDENTIALS.password);
  const [error, setError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    if (!signInDemo(email, password)) {
      setError("That email and password don’t match the demo account.");
      return;
    }

    navigate("/dashboard");
  }

  return (
    <main className="grid min-h-screen bg-[#fffaf2] text-[#20291f] lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-[#234a38] px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
        <Link
          to="/"
          className="relative z-10 flex w-fit items-center gap-3"
          aria-label="RestroMate home"
        >
          <span className="grid size-11 place-items-center rounded-2xl bg-white/15 text-xl font-black">
            R
          </span>
          <span className="text-xl font-extrabold tracking-tight">
            RestroMate<span className="text-[#f6a17f]">.</span>
          </span>
        </Link>
        <div className="relative z-10 max-w-lg py-16">
          <p className="mb-5 text-sm font-bold uppercase tracking-[0.2em] text-[#c7d7c6]">
            Good to have you back
          </p>
          <h1 className="text-3xl font-black leading-tight tracking-[-0.04em] xl:text-6xl">
            Managing your restaurant is simpler when you’re here.
          </h1>
          <p className="mt-6 max-w-md text-lg leading-8 text-white/70">
            Pick up where you left off and keep a track of your restaurant’s
            performance.
          </p>
        </div>
        <div className="relative z-10 flex items-center gap-3 text-sm text-white/70">
          <span className="text-xl text-[#f6a17f]"></span> Manage . Track .
          Organize . Maintain
        </div>
        <div className="absolute -bottom-28 -right-20 size-96 rounded-full border-[50px] border-white/[0.04]" />
        <div className="absolute -right-8 top-1/4 size-64 rounded-full bg-[#ef794d]/20 blur-3xl" />
      </section>

      <section className="flex min-h-screen flex-col px-6 py-7 sm:px-12 lg:px-16 xl:px-24">
        <div className="flex items-center justify-between lg:justify-end">
          <Link to="/" className="flex items-center gap-2 lg:hidden">
            <span className="grid size-9 place-items-center rounded-xl bg-[#234a38] font-black text-white">
              R
            </span>
            <span className="font-extrabold tracking-tight">
              RestroMate<span className="text-[#ef794d]">.</span>
            </span>
          </Link>
          <Link
            to="/"
            className="text-lg font-semibold text-[#697368] transition hover:text-[#234a38]"
          >
            ← Back to home
          </Link>
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-12">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#ef794d]">
            Welcome back
          </p>
          <h2 className="mt-3 text-4xl font-black tracking-[-0.04em]">
            Come on in.
          </h2>
          <p className="mt-3 text-[#758071]">
            Sign in to manage your restaurant.
          </p>

          <form
            className="mt-9 space-y-5"
            onSubmit={handleSubmit}
          >
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-bold">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                }}
                required
                className="w-full rounded-2xl border border-[#e7e5dc] bg-white px-4 py-3.5 text-sm outline-none transition placeholder:text-[#a3aa9d] focus:border-[#234a38] focus:ring-4 focus:ring-[#234a38]/10"
              />
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-bold">
                  Password
                </label>
                <span className="text-xs font-semibold text-[#9aa194]">
                  Demo account
                </span>
              </div>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError("");
                }}
                required
                className="w-full rounded-2xl border border-[#e7e5dc] bg-white px-4 py-3.5 text-sm outline-none transition placeholder:text-[#a3aa9d] focus:border-[#234a38] focus:ring-4 focus:ring-[#234a38]/10"
              />
            </div>
            {error && (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
                {error}
              </p>
            )}
            <button
              type="submit"
              className="w-full rounded-full bg-[#234a38] px-6 py-4 text-sm font-bold text-white shadow-lg shadow-[#234a38]/15 transition hover:-translate-y-0.5 hover:bg-[#193c2c]"
            >
              Sign in{" "}
              <span className="ml-1" aria-hidden="true">
                →
              </span>
            </button>
          </form>

          <div className="mt-5 rounded-2xl border border-[#e7e5dc] bg-white/70 p-4 text-sm">
            <p className="font-bold text-[#3d4c3e]">Test the owner dashboard</p>
            <p className="mt-2 text-[#758071]">
              Email: <span className="font-semibold text-[#20291f]">{DEMO_CREDENTIALS.email}</span>
            </p>
            <p className="mt-1 text-[#758071]">
              Password: <span className="font-semibold text-[#20291f]">{DEMO_CREDENTIALS.password}</span>
            </p>
          </div>

          <p className="mt-8 text-center text-sm text-[#758071]">
            New to RestroMate?{" "}
            <Link
              to="/"
              className="font-bold text-[#234a38] underline decoration-[#ef794d]/50 underline-offset-4 transition hover:text-[#ef794d]"
            >
              Explore the home page
            </Link>
          </p>
        </div>
        <p className="text-center text-xs text-[#9aa194]">
          © 2026 RestroMate. Made for restaurant owners.
        </p>
      </section>
    </main>
  );
}

export default Login;
