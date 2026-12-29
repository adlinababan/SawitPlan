import { useState } from "react";
import { Series, when, money } from "./ledger";
export function Grove() {
  return (
    <svg
      className="grove"
      viewBox="0 0 520 230"
      aria-hidden="true"
      preserveAspectRatio="xMaxYMax meet"
    >
      <defs>
        <linearGradient id="sky" x1="0" x2="1">
          <stop stopColor="#326649" stopOpacity="0" />
          <stop offset="1" stopColor="#abd180" />
        </linearGradient>
        <linearGradient id="fade">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".54" stopColor="white" />
        </linearGradient>
        <mask id="hill">
          <rect width="520" height="230" fill="url(#fade)" />
        </mask>
        <g id="palm">
          <path d="M-8 0Q0-65 -7-107Q6-80 6 0Z" fill="currentColor" />
          {[-1, 1].map((sign) => (
            <g
              key={sign}
              transform={"translate(-6 -100) scale(" + sign + " 1)"}
            >
              {[0, 1, 2, 3].map((n) => (
                <g
                  key={n}
                  transform={
                    "rotate(" +
                    (n * 32 - 54 + (sign === 1 ? 8 : 0)) +
                    ") scale(" +
                    (n === 0 ? 0.62 : n === 3 ? 0.76 : 1) +
                    ")"
                  }
                >
                  <path d="M0 0Q33 -37 77 4Q48 -14 0 1" fill="currentColor" />
                  {Array.from({ length: 16 }, (_, i) => {
                    const x = i * 4.5,
                      y = -15 * Math.sin((x / 74) * Math.PI);
                    return (
                      <path
                        key={i}
                        fill="currentColor"
                        d={
                          "M" +
                          x +
                          " " +
                          y +
                          "q9 2 " +
                          (9 + i * 0.25) +
                          " " +
                          (10 + Math.sin((x / 75) * Math.PI) * 8) +
                          "l-7 -8 -1 4 -8 -14Z"
                        }
                      />
                    );
                  })}
                </g>
              ))}
            </g>
          ))}
        </g>
      </defs>
      <g mask="url(#hill)">
        <rect width="520" height="230" fill="url(#sky)" />
        <circle cx="371" cy="89" r="44" fill="#ffe39a" />
        <path
          fill="#82ad6f"
          d="M0 132L145 61 189 94 244 72 335 132 432 91 520 110V230H0Z"
        />
        <path fill="#538d62" d="M0 127Q180 185 319 119T520 122V230H0Z" />
        <path fill="#357756" d="M0 173Q200 69 520 176V230H0Z" />
        {Array.from({ length: 17 }, (_, i) => (
          <use
            key={i}
            href="#palm"
            transform={
              "translate(" +
              (180 + i * 23) +
              " " +
              (147 + 13 * Math.sin(i * 0.36)) +
              ") scale(" +
              (0.19 + (i % 4) * 0.042) +
              ")"
            }
            color="#256347"
          />
        ))}
        <path fill="#1e6046" d="M0 180Q180 170 520 133V230H0Z" />
        <path
          fill="#98bd66"
          d="M52 230Q226 164 465 153Q228 189 159 230M214 230Q263 178 465 153Q284 189 281 230M319 230Q354 179 465 153Q385 186 399 230"
        />
        <use
          href="#palm"
          color="#174b39"
          transform="translate(298 179) scale(.59)"
        />
        <use
          href="#palm"
          color="#133f31"
          transform="translate(484 226) scale(1.29)"
        />
        <use
          href="#palm"
          color="#103e30"
          transform="translate(420 229) scale(.84)"
        />
        <path d="M199 230Q331 198 520 178V230" fill="#124631" />
      </g>
    </svg>
  );
}
const short = (n: number) =>
  n === 0
    ? "0"
    : (n / 1000000).toLocaleString("id-ID", { maximumFractionDigits: 3 }) +
      " jt";
export function Chart({ rows }: { rows: Series }) {
  const [index, pick] = useState<number | null>(null);
  const nums = rows.flatMap((r) => r.p),
    high = Math.max(1000, ...nums),
    low = Math.min(0, ...nums);
  const y = (n: number) => 18 + ((high - n) * 149) / (high - low),
    x = (i: number) => 63 + (i * 428) / Math.max(1, rows.length - 1);
  const selected = index === null ? null : rows[index];
  return (
    <div className="chart">
      <div className="line legend">
        <span>
          <i />
          Kebun
        </span>
        <span>
          <i />
          Keluarga
        </span>
      </div>
      <svg
        viewBox="0 0 520 207"
        role="img"
        aria-label="Proyeksi saldo akhir hari. Rincian angka tersedia di Rencana."
      >
        {low < 0 && (
          <rect
            x="62"
            width="432"
            y={y(0)}
            height={168 - y(0)}
            fill="#fff2ed"
          />
        )}
        {[
          high,
          (high * 2) / 3,
          high / 3,
          0,
          ...(low < 0 && y(0) < 148 ? [low] : []),
        ].map((n) => (
          <g key={n}>
            <path
              stroke={n ? "#e4e9e7" : "#b4c0b8"}
              strokeDasharray="4 4"
              d={"M62 " + y(n) + "H494"}
            />
            <text textAnchor="end" x={54} y={y(n) + 4}>
              {short(n)}
            </text>
          </g>
        ))}
        {rows.map(
          ({ date }, i) =>
            i % Math.ceil(rows.length / 7) === 0 && (
              <text key={i} textAnchor="middle" x={x(i)} y="197">
                {when(date)}
              </text>
            ),
        )}
        {["#15815a", "#5378c9"].map((color, k) => (
          <g
            key={color}
            stroke={color}
            strokeWidth="3.3"
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <polyline
              points={rows.map((r, i) => x(i) + "," + y(r.p[k])).join(" ")}
            />
            {rows.map(
              (r, i) =>
                (rows.length < 10 || i === index || r.events.length > 0) && (
                  <circle
                    key={i}
                    fill={r.p[k] < 0 ? "#d85f32" : "white"}
                    stroke={r.p[k] < 0 ? "#d85f32" : color}
                    strokeWidth="2.4"
                    r={index === i ? 6 : 4}
                    cx={x(i)}
                    cy={y(r.p[k])}
                  />
                ),
            )}
          </g>
        ))}
        {rows.map((r, i) => (
          <rect
            key={i}
            x={x(i) - 210 / (rows.length - 1)}
            width={428 / (rows.length - 1)}
            y="0"
            height="207"
            fill="transparent"
            onPointerEnter={() => pick(i)}
            onClick={() => pick(i)}
          />
        ))}
      </svg>
      {selected && (
        <p className="detail">
          {when(selected.date)} · Kebun {money(selected.p[0])} · Keluarga{" "}
          {money(selected.p[1])}
        </p>
      )}
    </div>
  );
}
