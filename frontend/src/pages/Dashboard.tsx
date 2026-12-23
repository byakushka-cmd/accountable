import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../api";
import {
  barChartRows,
  funnelRows,
  lineChartRows,
  monthTick,
} from "../lib/dashboard";
import { dateTime, money } from "../lib/format";
import { useLoad } from "../lib/load";
import type { DashboardData } from "../lib/types";
import { EmptyState } from "../ui/EmptyState";
import { NoServer } from "../ui/NoServer";

// Recharts styles these parts inline, so the tokens go in as props.
const AXIS = { stroke: "var(--chart-axis)", tick: { fontSize: 11 } };
const TOOLTIP_STYLE = {
  contentStyle: {
    backgroundColor: "var(--chart-tooltip)",
    border: "1px solid var(--chart-tooltip-line)",
  },
  labelStyle: { color: "var(--chart-tooltip-label)" },
  labelFormatter: (value: unknown) => monthTick(String(value ?? "")),
};

function tooltipValue(seriesColor: string) {
  return { color: `var(--chart-tooltip-value, ${seriesColor})` };
}

const FUNNEL_COLORS = [
  "var(--sea)",
  "var(--marigold)",
  "var(--coral)",
  "var(--cerulean)",
];

export function Dashboard() {
  const { data, unreachable, reload } = useLoad(() =>
    api.get<DashboardData>("/api/dashboard"),
  );
  if (unreachable) {
    return <NoServer />;
  }
  if (!data) {
    return <p className="muted">Loading dashboard.</p>;
  }
  const maxFunnel = Math.max(...data.funnel.map((row) => row.value), 1);
  return (
    <div className="stack">
      <div className="hero">
        <div className="hero-copy">
          <h1>Sales this month</h1>
          <p>
            Won revenue over the last 12 months, the open pipeline, and the
            follow-ups that need a call.
          </p>
        </div>
        <div className="hero-figures">
          <div className="figure">
            <div className="label">Open pipeline</div>
            <div className="value">{money(data.open_pipeline)}</div>
          </div>
          <div className="figure">
            <div className="label">Expected revenue</div>
            <div className="value">{money(data.expected_revenue)}</div>
          </div>
          <div className="figure">
            <div className="label">Revenue won, 12 months</div>
            <div className="value">{money(data.revenue_won)}</div>
          </div>
          <div className="figure">
            <div className="label">Deals won, 12 months</div>
            <div className="value">{data.deals_won}</div>
          </div>
        </div>
      </div>
      <div className="panel">
        <h2>Revenue won by month</h2>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={lineChartRows(data)}>
            <CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis {...AXIS} dataKey="month" tickFormatter={monthTick} />
            <YAxis
              {...AXIS}
              tickFormatter={(value) => money(Number(value))}
              width={72}
            />
            <Tooltip
              {...TOOLTIP_STYLE}
              itemStyle={tooltipValue("var(--cerulean)")}
              cursor={{ stroke: "var(--chart-cursor)" }}
            />
            <Line
              type="monotone"
              dataKey="revenue"
              stroke="var(--cerulean)"
              strokeWidth={3}
              dot={false}
              activeDot={{ stroke: "var(--chart-active-dot)" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="split">
        <div className="panel">
          <h2>Deals won by month</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={barChartRows(data)}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis {...AXIS} dataKey="month" tickFormatter={monthTick} />
              <YAxis {...AXIS} allowDecimals={false} />
              <Tooltip
                {...TOOLTIP_STYLE}
                itemStyle={tooltipValue("var(--sea)")}
                cursor={{
                  fill: "var(--chart-cursor)",
                  stroke: "var(--chart-cursor)",
                }}
              />
              <Bar dataKey="deals" fill="var(--sea)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="panel">
          <h2>Pipeline by stage</h2>
          <div className="funnel">
            {funnelRows(data).map((row, index) => (
              <div className="step" key={row.stage}>
                <span>{row.label}</span>
                <div className="track">
                  <div
                    className="fill"
                    style={{
                      width: `${(row.value / maxFunnel) * 100}%`,
                      background: FUNNEL_COLORS[index],
                    }}
                  />
                </div>
                <span className="num">
                  {money(row.value)} · {row.count}{" "}
                  {row.count === 1 ? "deal" : "deals"} · exp.{" "}
                  {money(row.expected_revenue)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="split">
        <div className="panel">
          <h2>Recent activity</h2>
          {data.recent.length === 0 ? (
            <EmptyState message="No recent activity." />
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>What happened</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {data.recent.map((item) => (
                  <tr key={`${item.kind}-${item.id}`}>
                    <td>{item.text}</td>
                    <td className="num">{dateTime(item.at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="panel">
          <h2>Follow-ups</h2>
          {data.overdue.length + data.coming_up.length === 0 ? (
            <EmptyState message="No follow-ups due." />
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Due</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {[...data.overdue, ...data.coming_up].map((item) => (
                  <tr key={item.id}>
                    <td>{item.description}</td>
                    <td>
                      <span
                        className={
                          item.state === "overdue"
                            ? "tag tag-overdue"
                            : item.due_label === "Today"
                              ? "tag tag-today"
                              : "tag tag-soon"
                        }
                      >
                        {item.due_label}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn-done"
                        type="button"
                        onClick={() =>
                          void api
                            .patch(`/api/activities/${item.id}`, { done: true })
                            .then(() => reload())
                        }
                      >
                        Mark done
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
