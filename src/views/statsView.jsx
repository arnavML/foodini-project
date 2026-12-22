// statsView.jsx
// -----------------------------------------------------------------------------
// Your statistics. Uses the 3rd-party chart library RECHARTS for the score chart.
//   big numbers   -> played, win %, streak (with a best streak and averages)
//   calendar      -> the last 28 days, one square per day: solved / not / -
//   score chart   -> money left in the last daily games; click a bar to see
//                    that day's dish (Recharts' onClick event)
//   cards needed  -> how many cards your solved games took (Wordle style)
//   flags         -> one flag per country you solved a dish from; "?" for the rest
//   solved dishes -> photos of the dishes you guessed
// Props:
//   name          -> the player's first name
//   numbers       -> [{ label, value, big }] already formatted (e.g. "$46")
//   hasGames      -> false before the first finished game
//   calendar      -> [{ dateKey, day, state: "won" | "lost" | "none", today }]
//   scoreChart    -> [{ day: "8 Dec", score: 46 }] last daily games (dollars)
//   selectedBar   -> index of the clicked bar, or null
//   selectedDay   -> { day, title, result } of the clicked bar, or null
//   onSelectBar(index) -> a bar was clicked (Recharts' onClick event)
//   flips         -> [{ label: "0–2", count }]
//   flags         -> [{ code, name, flag, count }] yours first, or null while loading
//   flagsText     -> shown instead of the flags while there are none
//   solvedDishes  -> [{ key, title, image, meta }] newest first (maybe only the newest few)
//   solvedCount   -> how many dishes are solved in all
//   onShowAllDishes()
// -----------------------------------------------------------------------------
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from "recharts";

const INK = "#111111";
const DAY_LOOK = { won: "bg-hit text-white", lost: "bg-miss text-white", none: "bg-white text-ink/40" };

function dollarsCB(value) {
  return "$" + value;
}

export function StatsView(props) {
  function renderNumberCB(item) {
    return (
      <div key={item.label} className={"border-3 border-ink p-2 text-center " + (item.big ? "bg-white shadow-[3px_3px_0_var(--color-ink)]" : "bg-paper")}>
        <div className={(item.big ? "text-4xl" : "text-xl") + " font-black leading-tight"}>{item.value}</div>
        <div className="text-[10px] font-bold uppercase tracking-wider text-ink/70">{item.label}</div>
      </div>
    );
  }
  function renderDayCB(day) {
    return (
      <div
        key={day.dateKey}
        className={"flex aspect-square items-center justify-center border-2 border-ink text-[11px] font-bold " + DAY_LOOK[day.state] + (day.today ? " outline-3 outline-offset-1 outline-ink" : "")}
        title={day.dateKey + (day.state === "won" ? ": solved" : day.state === "lost" ? ": not solved" : ": not played")}
      >
        {day.day}
      </div>
    );
  }
  // Recharts calls this with (the bar's data, its index) when a bar is clicked.
  function barClickedACB(bar, index) {
    props.onSelectBar(index);
  }
  function renderBarCB(point, index) {
    return <Cell key={index} fill={index === props.selectedBar ? "#8ab4ff" : point.won ? "#ffcf33" : "#e8432e"} />;
  }
  const mostFlips = Math.max(1, ...props.flips.map(countCB));
  function countCB(row) {
    return row.count;
  }
  function renderFlipRowCB(row) {
    return (
      <div key={row.label} className="flex items-center gap-2 text-sm">
        <span className="w-10 shrink-0 font-bold">{row.label}</span>
        <div className="flex-1">
          <div
            className="flex h-6 items-center justify-end border-3 border-ink bg-ink px-1.5 text-xs font-black text-paper"
            style={{ width: Math.max(12, (row.count / mostFlips) * 100) + "%" }}
          >
            {row.count}
          </div>
        </div>
      </div>
    );
  }
  function hasFlagCB(flag) {
    return flag.count > 0;
  }
  function renderFlagCB(flag) {
    if (!flag.count) {
      return (
        <li key={flag.code} className="flex aspect-[3/2] items-center justify-center border-2 border-ink/30 text-sm font-black text-ink/30" title="Not collected yet">
          ?
        </li>
      );
    }
    return (
      <li key={flag.code} className="relative aspect-[3/2] border-2 border-ink" title={flag.name + ": " + flag.count + " solved"}>
        <img className="h-full w-full object-cover" src={flag.flag} alt={flag.name} />
        {flag.count > 1 && <span className="absolute -right-1.5 -bottom-1.5 border-2 border-ink bg-mustard px-1 text-[9px] font-black">{flag.count}</span>}
      </li>
    );
  }
  function showAllClickedACB() {
    props.onShowAllDishes();
  }
  function renderDishCB(dish) {
    return (
      <li key={dish.key} className="flex flex-col border-3 border-ink bg-white shadow-[3px_3px_0_var(--color-ink)]">
        {dish.image ? (
          <img src={dish.image} alt="" className="aspect-[4/3] w-full border-b-3 border-ink object-cover" loading="lazy" />
        ) : (
          <div className="aspect-[4/3] w-full border-b-3 border-ink bg-paper" />
        )}
        <div className="p-2">
          <p className="line-clamp-2 text-xs font-bold leading-tight">{dish.title}</p>
          <p className="mt-1 text-[10px] text-ink/60">{dish.meta}</p>
        </div>
      </li>
    );
  }

  return (
    <div className="page flex flex-col gap-5">
      <h1 className="title">{props.name}'s stats</h1>
      <div className="grid grid-cols-3 gap-2">{props.numbers.map(renderNumberCB)}</div>

      {!props.hasGames ? (
        <p className="panel">Finish a game to see your calendar and charts here.</p>
      ) : (
        <>
          <section className="panel flex flex-col gap-2">
            <div className="flex items-end justify-between">
              <h2 className="caps">Last 4 weeks</h2>
              <span className="flex gap-2 text-[10px] font-bold uppercase">
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 border-2 border-ink bg-hit" />
                  Solved
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 border-2 border-ink bg-miss" />
                  Not solved
                </span>
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1">{props.calendar.map(renderDayCB)}</div>
          </section>

          <section className="panel">
            <h2 className="caps">Daily scores</h2>
            <p className="text-xs text-ink/60">Money left each day. Click a bar to see that day's dish.</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={props.scoreChart} margin={{ top: 12, right: 4, left: 0, bottom: 0 }}>
                <XAxis dataKey="day" tickLine={false} stroke={INK} tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={dollarsCB} width={40} tickLine={false} stroke={INK} tick={{ fontSize: 11 }} />
                <Tooltip formatter={dollarsCB} cursor={{ fill: "rgba(17,17,17,0.06)" }} />
                <Bar dataKey="score" name="Money left" stroke={INK} strokeWidth={3} minPointSize={4} cursor="pointer" onClick={barClickedACB}>
                  {props.scoreChart.map(renderBarCB)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            {props.selectedDay && (
              <p className="mt-2 border-3 border-ink bg-sky px-3 py-2 text-sm animate-pop">
                <b>{props.selectedDay.day}:</b> {props.selectedDay.title} · {props.selectedDay.result}
              </p>
            )}
          </section>

          <section className="panel flex flex-col gap-2">
            <h2 className="caps">Cards flipped to solve</h2>
            {props.flips.map(renderFlipRowCB)}
          </section>
        </>
      )}

      <section className="panel flex flex-col gap-2">
        <h2 className="caps">Flag collection{props.flags && " · " + props.flags.filter(hasFlagCB).length + " of " + props.flags.length}</h2>
        <p className="text-xs text-ink/60">Solve a dish to get the flag of the country it comes from.</p>
        {props.flags ? <ul className="mt-1 grid grid-cols-6 gap-2">{props.flags.map(renderFlagCB)}</ul> : <p className="text-sm">{props.flagsText}</p>}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="caps">Solved dishes · {props.solvedCount}</h2>
        {props.solvedDishes.length === 0 ? (
          <p className="panel text-sm text-ink/60">None yet. Your solved dishes will collect here.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{props.solvedDishes.map(renderDishCB)}</ul>
        )}
        {props.solvedDishes.length < props.solvedCount && (
          <button className="btn-plain w-full" onClick={showAllClickedACB}>
            Show all {props.solvedCount}
          </button>
        )}
      </section>
    </div>
  );
}
