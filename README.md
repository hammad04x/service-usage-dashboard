# service-usage-dashboard

Use Node.js 22 or newer. Run `npm ci` once on a fresh checkout, then `npm start`.
Open [the dashboard](http://localhost:3210). To change the port, run
`PORT=4000 npm start`. Run both cleaning tests with `node --test`.

Express reads `service-usage.json` on startup and serves the results at
[`GET /api/usage`](http://localhost:3210/api/usage). Restart after replacing the file.
The page uses plain HTML, CSS and JavaScript. There is no build step.

## How to read the numbers

The window covers 30 UTC calendar days ending on the latest date in the file
(October 1–30, 2026). The service filter updates the totals, daily charts, alert and table.
Data notes always describe the full window.

Error rate is total errors divided by total requests, so busy days carry more weight.
A service needs attention when its rate over the last seven days is at least twice
the previous seven days' rate and rises by at least 0.5 percentage points.
The second condition avoids alerts for tiny changes near zero. Both weeks need
traffic. For this file, search rose from 0.84% (Oct 17–23) to 2.70% (Oct 24–30).

## Cleaning decisions

- Trim and lowercase service names so Payments-API and payments-api appear together.
- Remove rows matching on date, normalized name, region and all four measurements.
  This drops one repeated Oct 12 row. The two Oct 19 payments rows have different
  measurements, so both count. The file gives no evidence for discarding either one.
- Skip the two null p95 values only when averaging latency. A missing reading
  would bias the average downward if counted as zero. Avg p95 is the arithmetic
  mean of reported row percentiles. Computing a combined percentile would require
  the underlying latency distribution.
- Treat the negative search cost on Oct 9 as invalid because the file does not
  identify credits. It contributes zero dollars while its traffic still counts.
  Sum costs in cents to avoid rounding drift.
- Leave missing days unfilled. The web-gateway series has a gap on Oct 19.
  Totals and weekly comparisons use available records within fixed calendar
  windows, so incomplete coverage can affect results.

## With more time

I'd add a coverage indicator beside each weekly comparison so a reader can see
how many days contributed to each rate.
