# RESCO 2.0.0 — research record and reliability update (release candidate)

The Research Report workspace collects summaries of the current network run, project cash-flow analysis, separate energy and inventory studies, Risk Lab and the Data Hub register. The sections are deliberately not treated as a single integrated physical model. Network design, energy sizing and economic assumptions must be linked and checked by the researcher before drawing a joint conclusion.

1. Run the Facility Location Benchmark (objective 260, gap zero). Check the audit.
2. In Research Workbench, solve an energy case or calculate an environmental inventory. Edits invalidate the previous result. If changing coordinates or dates, retrieve matching weather data again before generating a case.
3. Run Economic Analysis or Risk Lab with explicit assumptions. Check completion and infeasible outcomes.
4. Open Research Report. Unavailable values are shown as missing, not zero. HTML provides a printable summary; JSON is a structured record with SHA-256. Include full inputs and data registry only when necessary. Exports may contain sensitive information; review before sharing. The hash verifies serialization consistency, not the scientific truth or authenticity of inputs.
5. Preserve JSON and any original source data separately for replication. No server receives report contents. Use module-specific exports for LP, Excel, detailed operating rows and graphs. JSON fields and HTML are in English; the workspace navigation and new explanatory text support Persian.

The new watchdog allows the declared risk-study time budget and solver time limit. The prior mathematical formulations, HiGHS engine and schema 2 remain unchanged. Versioned asset paths and a verified service-worker shell preserve release coherence. Browser storage remains subject to browser quota and eviction. Live API and real browser validation are outstanding; no public release or DOI has been made.

## فارسی
در بخش «گزارش پژوهشی» خلاصه مطالعات را ببینید. شبکه مواد، انرژی، موجودی زیست‌محیطی و ریسک مالی لزوماً یک مدل مشترک نیستند. ابتدا هر مطالعه را جداگانه اجرا کنید. پس از تغییر ورودی انرژی، جواب قبلی حذف می‌شود و باید دوباره حل کنید. در صورت تغییر مختصات یا تاریخ، داده هواشناسی منطبق را دوباره دریافت کنید. برای خروجی JSON کامل، گزینه درج ورودی‌ها و دفتر داده را فقط در صورت نیاز فعال کنید. HTML صرفاً خلاصه قابل چاپ است. داده‌های محرمانه را قبل از انتشار بررسی کنید. گزارش بدون ارسال اطلاعات به سرور ساخته می‌شود.
