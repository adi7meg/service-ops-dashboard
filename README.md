# Service Ops

A small operations dashboard for reviewing 30 days of usage across eight services. It has a Node API and a responsive browser UI with service/date/search filters, request and error summaries, traffic trends, service health, and CSV export.

## Run it

Requires Node 18 or newer. From the project directory:

```sh
npm start
```

Then open [http://localhost:3000](http://localhost:3000). The API is available at `/api/dashboard`; for example, `/api/dashboard?service=search&from=2026-10-10&to=2026-10-20`.

Run the data tests with `npm test`.

## Data notes

The included dataset is the supplied `service-usage.json`. In the API layer I trim and lowercase service names, skip malformed rows, and keep the first row for a normalized service/date pair. This removes both an exact duplicate on Oct 12 and a second, differently cased payments-api row on Oct 19. I preserve missing p95 values as `null` and exclude them from latency averages instead of treating them as zero. Counts and costs still include those rows. The source has 241 rows; the API serves 239 normalized service-days across eight services and 30 dates. One service-day is missing for `web-gateway`.

The error rate is total errors divided by total requests. Average p95 is a simple average of the available daily p95 measurements, so it is a directional summary rather than a request-weighted latency percentile. The dashboard calls out the highest error rate and average p95 values above 250 ms; those are review signals, not incident declarations.

## One thing I would change

With more time, I would add a true comparison period and service-specific SLO targets. The current sample only covers one month, so the top cards avoid inventing a prior-period delta and the guidance thresholds are generic.
