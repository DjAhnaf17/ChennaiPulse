# Data and forecasting contract

## Scope
Pilot around Chennai Central, T. Nagar, Guindy, Velachery, Koyambedu and Chennai Airport. Define documented study polygons before generation. Use a permitted Chennai boundary or clearly label illustrative zones. Record provider, URL, access date, license, attribution, coverage and transformations for every external file. Simulated weather and illustrative festival flags suffice for the pilot. Verify dates before presenting a calendar as historical.

Start with 12 weeks and 100,000 requests for pipeline testing. Increase toward one million and multiple seasons for experiments if resources permit. A short pilot cannot establish annual festival effects.

## Request event
| Field | Type and rule |
|---|---|
| request_id | Unique string, retained across retries |
| event_time | UTC timestamp of request |
| available_at | UTC timestamp when observed on the simulation clock |
| pickup_lat, pickup_lon | WGS84 decimal degrees inside study area |
| vehicle_type | auto or cab |
| scenario_id | Links to generator version, parameters and seed |

Count requests including unfulfilled ones. Completed rides alone would undercount demand. No rider identity, fare or destination is needed. Quarantine malformed records with reasons. Retain raw events for audit.

## Generator
Sample a time-varying request rate by zone and vehicle, then draw noisy counts and pickup points inside valid polygons. Include weekday commuting peaks, weekend shifts, occasional heavy rain, festival surges and random shocks. Vary effects by area. Record assumptions as synthetic. Keep hidden rates and future shock indicators out of model inputs.

## Analytical tables
- Cell dimension holds H3 string, zone, centroid and WGS84 polygon. Start at resolution 8, averaging roughly 0.74 square kilometres globally according to [H3 statistics](https://h3geo.org/docs/core-library/restable/). Check coordinate order when converting H3 latitude/longitude to GeoJSON longitude/latitude.
- Context holds zone, valid time, availability time, temperature, rainfall in mm per interval, holiday and festival flags. Use Asia/Kolkata for calendar features.
- Actuals use scenario, cell, vehicle and interval start as key, plus count and completeness status. Generate zeroes for active cells only during verified coverage. Mark outages missing.
- Forecasts add issue time, target start, model version and nonnegative predicted count. Keep original forecasts when final actuals arrive.

At 09:00 IST predict requests from 09:00 inclusive to 09:15 exclusive. Use only information available by 09:00. Save the provisional snapshot used for scoring. Finalize actuals separately after a proposed five-minute lateness allowance. Log later arrivals for reconciliation. Use the same availability rule in training and replay.
