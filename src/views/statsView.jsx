// statsView.jsx
// -----------------------------------------------------------------------------
// Profile & statistics page. Uses the 3rd-party chart library RECHARTS
// (npm package "recharts") for the two charts.
// Props:
//   user          -> { displayName, photoURL }
//   numbers       -> [{ label, value }] already formatted (e.g. "$6.40")
//   hasGames      -> false before the first finished game
//   scoreChart    -> [{ day: "11-25", score: 6.4 }, ...] last daily games (dollars)
//   resultChart   -> [{ name: "Won", value: 3 }, { name: "Lost", value: 1 }]
//   solvedDishes  -> [{ key, title, image, meta }] newest first
// -----------------------------------------------------------------------------
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, Legend } from "recharts";

const PIE_COLORS = ["#2f9e6b", "#e4572e"];
const CARD = "rounded-3xl bg-white p-5 shadow-sm ring-1 ring-crust";

function dollarsCB(value) {
  return "$" + Number(value).toFixed(2);
}

export function StatsView(props) {
  function renderNumberCB(item) {
    return (
      <div key={item.label} className="rounded-2xl bg-white p-4 text-center shadow-sm ring-1 ring-crust">
        <div className="font-display text-2xl font-bold">{item.value}</div>
        <div className="text-xs uppercase tracking-wide text-ink/60">{item.label}</div>
      </div>
    );
  }
  function renderPieSliceCB(entry, index) {
    return <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />;
  }
  function renderDishCB(dish) {
    return (
      <li key={dish.key} className="flex items-center gap-3 rounded-2xl bg-white p-2 shadow-sm ring-1 ring-crust">
        {dish.image && <img className="h-14 w-14 rounded-xl object-cover" src={dish.image} alt="" />}
        <div>
          <div className="font-semibold leading-tight">{dish.title}</div>
          <div className="text-xs text-ink/60">{dish.meta}</div>
        </div>
      </li>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex items-center gap-3">
        {props.user.photoURL && (
          <img className="h-14 w-14 rounded-full" src={props.user.photoURL} alt="" referrerPolicy="no-referrer" />
        )}
        <h1 className="font-display text-3xl font-bold">{props.user.displayName}</h1>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">{props.numbers.map(renderNumberCB)}</div>

      {!props.hasGames ? (
        <p className="mt-8 text-center text-ink/60">Play your first game to see charts here!</p>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <section className={CARD}>
            <h2 className="font-semibold">Daily scores</h2>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={props.scoreChart}>
                <XAxis dataKey="day" />
                <YAxis tickFormatter={dollarsCB} width={56} />
                <Tooltip formatter={dollarsCB} />
                <Bar dataKey="score" name="Money left" fill="#f2b134" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </section>
          <section className={CARD}>
            <h2 className="font-semibold">Wins and losses</h2>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={props.resultChart} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85}>
                  {props.resultChart.map(renderPieSliceCB)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </section>
        </div>
      )}

      <h2 className="mt-8 font-display text-xl font-bold">Solved dishes</h2>
      {props.solvedDishes.length === 0 ? (
        <p className="mt-2 text-ink/60">None yet.</p>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{props.solvedDishes.map(renderDishCB)}</ul>
      )}
    </div>
  );
}
