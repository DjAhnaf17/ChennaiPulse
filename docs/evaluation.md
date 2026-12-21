# Evaluation and acceptance criteria

## Forecast quality
1. Profile zero-count share, requests per cell, missing intervals and peaks by vehicle. Compare resolution 8 with coarser resolution 7 if sparse. Choose using validation data only.
2. For a 12-week pilot use weeks 1–8 for fitting, 9–10 for validation and 11–12 for untouched testing. Reserve warm-up history for weekly features. Rebuild features at each issue time using available records only.
3. Compare last interval and same interval last week against Spark MLlib Random Forest and Gradient-Boosted Tree regressors. Use the same eligible rows for every model. Include time of day, weekday, vehicle, area, prior counts, trailing hour, daily and weekly lags, known events and available weather. Encode categories without treating H3 IDs as ordered numbers.
4. Select by validation MAE. Report test MAE in requests per interval and RMSE for sensitivity to large misses. Break down by auto/cab, zone, peak hours and rainy periods with sample sizes. Include zero intervals. Report a baseline win if it occurs.
5. Remove weather and calendar features in turn to measure incremental value. Repeat with three seeds and a separate scenario with shifted peak times and weaker rain effects. Keep generator parameters and model settings with results.

## Engineering checks
| Test | Pass condition |
|---|---|
| Known fixture | Exact counts by cell and vehicle including zeroes and events on quarter-hour boundaries |
| Geography | Invalid or outside points quarantined, sample points plotted in expected areas |
| Leakage | Changing future events leaves earlier predictions unchanged |
| Replay | Finalized counts match batch under identical lateness rules |
| Recovery | Restart from checkpoint and resend duplicates without double counting or duplicate forecast keys |
| Load | Record throughput, peak memory, Kafka lag and p95 publication delay at normal and accelerated replay. Proposed target under 60 seconds at normal speed |
| Dashboard | Map, peak-hour chart and actual versus forecast series match database totals under date, zone and vehicle filters |

Show forecast issue time, data freshness and a synthetic-data label on every dashboard. Report measured hardware and run times. The experiment tests methodological feasibility. Real passenger waiting times, utilization gains and citywide accuracy remain unmeasured.
