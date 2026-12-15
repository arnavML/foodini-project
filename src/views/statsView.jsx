// statsView.jsx
// -----------------------------------------------------------------------------
// Your statistics. Uses the 3rd-party chart library RECHARTS for the charts.
// Props:
//   name          -> the player's first name
//   numbers       -> [{ label, value }] already formatted (e.g. "$46")
//   hasGames      -> false before the first finished game
//   scoreChart    -> [{ day: "8 Dec", score: 46 }] last daily games (dollars)
//   selectedBar   -> index of the clicked bar, or null
//   selectedDay   -> { day, title, result } of the clicked bar, or null
//   onSelectBar(index) -> a bar was clicked (Recharts' onClick event)
//   resultChart   -> [{ name: "Won", value: 3 }, { name: "Lost", value: 1 }]
//   solvedDishes  -> [{ key, title, meta }] newest first
// -----------------------------------------------------------------------------
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, Legend } from "recharts";

const INK = "#111111";
const PIE_COLORS = ["#2fa65a", "#e8432e"]; // won = hit, lost = miss

function dollarsCB(value) {
  return "$" + value;
}

export function StatsView(props) {
  function renderNumberCB(item) {
    return (
      <div key={item.label} className="border-3 border-ink bg-white p-2 text-center">
        <div className="text-2xl font-black">{item.value}</div>
        <div className="text-[10px] font-bold uppercase">{item.label}</div>
      </div>
    );
  }
  function renderSliceCB(entry, index) {
    return <Cell key={entry.name} fill={PIE_COLORS[index]} stroke={INK} strokeWidth={3} />;
  }
  // Recharts calls this with (the bar's data, its index) when a bar is clicked.
  function barClickedACB(bar, index) {
    props.onSelectBar(index);
  }
  function renderBarCB(point, index) {
    return <Cell key={index} fill={index === props.selectedBar ? "#8ab4ff" : "#ffcf33"} />;
  }
  function renderDishCB(dish) {
    return (
      <li key={dish.key} className="flex justify-between gap-2 border-b-2 border-ink py-2 last:border-b-0">
        <span className="font-bold">{dish.title}</span>
        <span className="shrink-0 text-ink/60">{dish.meta}</span>
      </li>
    );
  }

  return (
    <div className="page flex flex-col gap-5">
      <h1 className="title">{props.name}'s stats</h1>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{props.numbers.map(renderNumberCB)}</div>

      {!props.hasGames ? (
        <p className="panel">Finish a game to see charts here.</p>
      ) : (
        <>
          <section className="panel">
            <h2 className="caps">Daily scores</h2>
            <p className="text-xs text-ink/60">Click a bar to see that day's dish.</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={props.scoreChart}>
                <XAxis dataKey="day" tickLine={false} stroke={INK} />
                <YAxis tickFormatter={dollarsCB} width={44} tickLine={false} stroke={INK} />
                <Tooltip formatter={dollarsCB} />
                <Bar
                  dataKey="score"
                  name="Money left"
                  stroke={INK}
                  strokeWidth={3}
                  minPointSize={4}
                  cursor="pointer"
                  onClick={barClickedACB}
                >
                  {props.scoreChart.map(renderBarCB)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            {props.selectedDay && (
              <p className="mt-2 border-3 border-ink bg-sky px-3 py-2 text-sm">
                <b>{props.selectedDay.day}:</b> {props.selectedDay.title} · {props.selectedDay.result}
              </p>
            )}
          </section>
          <section className="panel">
            <h2 className="caps">Wins and losses</h2>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={props.resultChart} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80}>
                  {props.resultChart.map(renderSliceCB)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </section>
        </>
      )}

      <section className="panel">
        <h2 className="caps">Solved dishes</h2>
        {props.solvedDishes.length === 0 ? (
          <p className="mt-2 text-sm text-ink/60">None yet.</p>
        ) : (
          <ul className="mt-1 text-sm">{props.solvedDishes.map(renderDishCB)}</ul>
        )}
      </section>
    </div>
  );
}
