# Service Usage Dashboard

Compare traffic, errors, latency, and cost across services over 30 days. The dashboard lists services with the highest error rates first and flags sharp increases from the previous week.

Built with Node.js, Express, and plain HTML, CSS, and JavaScript. No build step or database required.

## Quick start

With **Node.js 22 or newer** installed, run these commands from the project folder.

```sh
npm ci
npm start
```

Open [the dashboard](http://localhost:3210) or inspect the [JSON API](http://localhost:3210/api/usage).

- **Start again** with `npm start`.
- **Use a different port** with `PORT=4000 npm start`.
- **Run both cleaning tests** with `node --test`.

## Sample results

The included [usage data](./service-usage.json) covers October 1–30, 2026.

| Total requests | Error rate | Total cost (USD) |
| ---: | ---: | ---: |
| 44,817,354 | 0.38% | $16,860.28 |

> [!WARNING]
> **The `search` error rate more than tripled.** It rose from **0.84%** on October 17–23 to **2.70%** on October 24–30.

## Reading the dashboard

Select a service to update the totals, charts, alert, and table. Choose **All** to return to the full view. Data notes always cover all services.

- **Reporting period** covers 30 UTC calendar days ending on the latest date in the file.
- **Error rate** divides total errors by total requests, giving busier days more weight.
- **Avg p95** averages the reported p95 latency values in milliseconds. Calculating a single p95 across all requests would require the underlying latency distribution.
- **Needs attention** appears when the last seven days' error rate is at least double the previous week's rate and rises by at least 0.5 percentage points. Both weeks must have traffic. The minimum increase prevents small changes near zero from triggering alerts.

## Data cleaning

Express reads `service-usage.json` at startup. Restart the server after replacing the file. The [cleaning logic](./usage.js) runs in memory and leaves the source file unchanged.

| Issue | How the dashboard handles it |
| --- | --- |
| Service names | Trims spaces and lowercases names so `Payments-API` and `payments-api` count as one service. |
| Duplicate rows | Removes a row only when the date, normalized name, region, and all four measurements match. This removes one October 12 duplicate and keeps both distinct October 19 payments records. |
| Missing latency | Skips two null p95 readings when averaging latency. Counting them as zero would lower the average. |
| Negative cost | Counts the October 9 `search` cost as $0 because the file does not identify credits. Keeps the traffic and sums costs in cents to avoid rounding errors. |
| Missing days | Leaves a gap for `web-gateway` on October 19. Totals and weekly comparisons use only reported data, so incomplete coverage can affect results. |

## Next improvement

Show how many days each weekly comparison includes so operators can spot gaps before acting on an alert.
