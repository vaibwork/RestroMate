import { Link } from "react-router-dom";

function LandingPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#fffaf2] text-[#20291f]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 sm:px-10">
        <Link
          to="/"
          className="flex items-center gap-3"
          aria-label="RestroMate home"
        >
          <span className="grid size-11 place-items-center rounded-2xl bg-[#234a38] text-xl font-black text-white">
            R
          </span>
          <span className="text-xl font-extrabold tracking-tight">
            RestroMate<span className="text-[#ef794d]">.</span>
          </span>
        </Link>
        <nav
          className="flex items-center gap-4 sm:gap-8"
          aria-label="Main navigation"
        >
          <a
            className="hidden text-sm font-semibold text-[#657064] transition hover:text-[#20291f] sm:block"
            href="#how-it-works"
          >
            How it works
          </a>
          <a
            className="hidden text-sm font-semibold text-[#657064] transition hover:text-[#20291f] sm:block"
            href="#favorites"
          >
            Our favorites
          </a>
          <Link
            to="/login"
            className="rounded-full bg-[#ef794d] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#ef794d]/20 transition hover:-translate-y-0.5 hover:bg-[#df6840]"
          >
            Login <span aria-hidden="true">→</span>
          </Link>
        </nav>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 pb-20 pt-10 sm:px-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:pb-28 lg:pt-14">
        <div className="relative z-10">
          <h1 className="max-w-2xl text-5xl font-black leading-[1.04] tracking-[-0.055em] sm:text-6xl lg:text-7xl">
            Good food.
            <br />
            <span className="font-serif font-medium italic text-[#ef794d]">
              Manage it Your Way.
            </span>
          </h1>
          <p className="mt-7 max-w-lg text-lg leading-8 text-[#697368]">
            Manage your restaurant with ease and efficiency. RestroMate is the
            ultimate solution for restaurant owners, providing a comprehensive
            platform to streamline operations, enhance customer experiences, and
            boost profitability.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              to="/login"
              className="rounded-full bg-[#234a38] px-7 py-4 text-sm font-bold text-white shadow-xl shadow-[#234a38]/15 transition hover:-translate-y-0.5 hover:bg-[#193c2c]"
            >
              Manage your restaurant{" "}
              <span className="ml-2" aria-hidden="true">
                ↗
              </span>
            </Link>
            <a
              href="#favorites"
              className="rounded-full px-5 py-4 text-sm font-bold text-[#3d4c3e] transition hover:bg-[#f1eddf]"
            >
              Our Services{" "}
              <span className="ml-1" aria-hidden="true">
                ↓
              </span>
            </a>
          </div>
          <div className="mt-12 flex items-center gap-4"></div>
        </div>

        <div className="relative mx-auto flex min-h-[390px] w-full max-w-[540px] items-center justify-center sm:min-h-[500px]">
          <div className="absolute right-2 top-8 size-72 rounded-full bg-[#f8dcae] sm:right-6 sm:top-10 sm:size-96" />
          <div className="absolute bottom-9 left-1 size-48 rounded-full bg-[#dce9d0] sm:bottom-8 sm:left-4 sm:size-64" />
          <div className="relative grid size-64 place-items-center rounded-full border-[14px] border-white bg-[#f7f0dc] shadow-[0_35px_80px_-35px_rgba(54,58,39,0.35)] sm:size-80 sm:border-[18px]">
            <div
              className="grid size-[82%] place-items-center rounded-full border border-[#e8dfc7] bg-[radial-gradient(circle_at_50%_42%,#fffdf4_0%,#f2e7ca_100%)] text-[112px] shadow-inner sm:text-[140px]"
              role="img"
              aria-label="A delicious bowl of noodles"
            >
              🍜
            </div>
          </div>
          <div className="absolute left-0 top-14 rounded-2xl border border-white/80 bg-white/90 p-4 shadow-xl shadow-[#42472f]/10 backdrop-blur sm:left-3 sm:top-20">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#88917f]">
              Today’s mood
            </p>
            <p className="mt-1 text-sm font-extrabold">Something delicious</p>
          </div>
          <div className="absolute bottom-8 right-0 rounded-2xl bg-[#234a38] px-5 py-4 text-white shadow-xl shadow-[#234a38]/20 sm:bottom-12 sm:right-2">
            <p className="text-xs font-medium text-white/70">A platform</p>
            <p className="mt-1 text-lg font-extrabold">
              to manage your restaurant
            </p>
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="border-y border-[#ece9df] bg-white/60"
      >
        <div className="mx-auto grid max-w-7xl gap-8 px-6 py-8 sm:grid-cols-3 sm:px-10">
          {[
            [
              "01",
              "Billing made easier and smarter",
              "Track each order, maintain inventory and generate reports.",
            ],
            [
              "02",
              "Each seating area has its management covered",
              "Rooftop to your bedrooms, each food order is tracked.",
            ],
            [
              "03",
              "Manage, Maintain and Organize",
              "Using our platform, you can efficiently manage, maintain, and keep your work organized.",
            ],
          ].map(([number, title, description]) => (
            <article key={number} className="flex gap-4">
              <span className="pt-1 text-sm font-black text-[#ef794d]">
                {number}
              </span>
              <div>
                <h2 className="font-extrabold">{title}</h2>
                <p className="mt-1 text-sm leading-6 text-[#758071]">
                  {description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section
        id="favorites"
        className="mx-auto max-w-7xl px-6 py-16 sm:px-10 sm:py-20"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#ef794d]">
              A seat at the table
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
              Your next favorite is waiting.
            </h2>
          </div>
          <Link
            to="/login"
            className="w-fit text-sm font-bold text-[#234a38] transition hover:text-[#ef794d]"
          >
            Get started <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            [
              "1",
              "Manage your restaurant with ease",
              "Keep your operations running smoothly and efficiently with our intuitive platform.",
            ],
            ["2", "Great view of the each table", "Food, each table orders!"],
            [
              "3",
              "Manage the Dine In and Dine Out",
              "Keep track of your savourable dishes.",
            ],
          ].map(([emoji, title, description]) => (
            <article
              key={title}
              className="rounded-3xl border border-[#ece9df] bg-white p-6 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-[#42472f]/5"
            >
              <span
                className="grid size-14 place-items-center rounded-2xl bg-[#f7f1e4] text-3xl"
                role="img"
                aria-label={title}
              >
                {emoji}
              </span>
              <h3 className="mt-5 font-extrabold">{title}</h3>
              <p className="mt-2 text-sm text-[#758071]">{description}</p>
            </article>
          ))}
        </div>
      </section>
      <footer className="border-t border-[#ece9df] px-6 py-7 text-center text-sm text-[#758071]">
        Made for Management,{" "}
        <span className="text-[#ef794d]">Organize every order.</span>
      </footer>
    </main>
  );
}

export default LandingPage;
