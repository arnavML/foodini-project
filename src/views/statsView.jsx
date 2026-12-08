// statsView.jsx
// -----------------------------------------------------------------------------
// Your statistics. Uses the 3rd-party chart library RECHARTS for the charts.
// Props:
//   name          -> the player's name
//   numbers       -> [{ label, value }] already formatted (e.g. "$76")
//   hasGames      -> false before the first finished game
//   scoreChart    -> [{ day: "8 Dec", score: 76 }] last daily games (dollars)
//   resultChart   -> [{ name: "Won", value: 3 }, { name: "Lost", value: 1 }]
//   solvedDishes  -> [{ key, title, image, meta }] newest first
// -----------------------------------------------------------------------------
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, Legend } from "recharts";

const PIE_COLORS = ["#2f9e6b", "#e4572e"]; // won = basil, lost = tomato

function dollarsCB(value) {
  return "$" + value;
}

export function StatsView(props) {
  function renderNumberCB(item) {
    return (
      <div key={item.label} className="panel p-4 text-center">
        <div className="font-display text-2xl font-bold">{item.value}</div>
        <div className="caps">{item.label}</div>
      </div>
    );
  }
  function renderSliceCB(entry, index) {
    return <Cell key={entry.name} fill={PIE_COLORS[index]} />;
  }
  function renderDishCB(dish) {
    return (
      <li key={dish.key} className="flex items-center gap-3 rounded-xl bg-white p-2 ring-1 ring-crust">
        {dish.image && <img className="h-12 w-12 rounded-lg object-cover" src={dish.image} alt="" />}
        <div>
          <div className="font-semibold leading-tight">{dish.title}</div>
          <div className="text-xs text-ink/50">{dish.meta}</div>
        </div>
      </li>
    );
  }

  return (
    <div className="page flex flex-col gap-4">
      <h1 className="title">{props.name}'s stats</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">{props.numbers.map(renderNumberCB)}</div>

      {!props.hasGames ? (
        <p className="panel text-center text-ink/60">Finish your first game to see charts here.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <section className="panel">
            <h2 className="caps">Daily scores</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={props.scoreChart}>
                <XAxis dataKey="day" tickLine={false} />
                <YAxis tickFormatter={dollarsCB} width={44} tickLine={false} />
                <Tooltip formatter={dollarsCB} />
                <Bar dataKey="score" name="Money left" fill="#f2b134" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </section>
          <section className="panel">
            <h2 className="caps">Wins and losses</h2>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={props.resultChart} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80}>
                  {props.resultChart.map(renderSliceCB)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </section>
        </div>
      )}

      <section>
        <h2 className="caps mb-2">Solved dishes</h2>
        {props.solvedDishes.length === 0 ? (
          <p className="text-ink/50">None yet.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{props.solvedDishes.map(renderDishCB)}</ul>
        )}
      </section>
    </div>
  );
}
