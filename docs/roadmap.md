# Suggested academic milestones

| Weeks | Work after authorization | Evidence for review |
|---|---|---|
| 1–2 | Confirm course rubric, study area, hardware, data permissions and research question | Scope, architecture diagram, literature review and source register |
| 3–4 | Prepare geography, context and reproducible generator | Data dictionary, seed manifest, distribution plots and map |
| 5–6 | Build HDFS and Spark batch workflow | Validated counts, sparsity study and baseline scores |
| 7–8 | Train and compare regressors | Validation table, error plots and feature comparisons |
| 9–10 | Add Kafka replay, checkpoint recovery and database publishing | Batch parity, restart and load results |
| 11–12 | Build dashboard and run frozen test scenarios | Dashboard export, held-out metrics and limitations |
| 13–14 | Rehearse demo and finalize submission | Setup guide, dependency pins, test report, slides, final report and backup recording |

## Review decisions
Confirm whether the department requires a multi-node cluster, a minimum record count or a specific report format. Validate available memory before promising concurrent services. If resources are tight, reduce pilot geography and replay speed first.

## Demo sequence
Show a normal commute, introduce a simulated rain event, compare the next interval prediction with the weekly baseline, then reveal actual counts. Explain one failure case and show how a replay restart preserves totals.
