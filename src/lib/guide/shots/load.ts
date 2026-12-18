// Loads one built-in screenshot as base64 PNG (generated list; see meta.ts).
export async function builtinShotData(id: string): Promise<string | null> {
  switch (id) {
    case "b-lang-bar":
      return (await import("./data/b-lang-bar")).default;
    case "b-lang-list":
      return (await import("./data/b-lang-list")).default;
    case "b-views-bar":
      return (await import("./data/b-views-bar")).default;
    case "b-views-month":
      return (await import("./data/b-views-month")).default;
    case "b-views-week":
      return (await import("./data/b-views-week")).default;
    case "b-views-day":
      return (await import("./data/b-views-day")).default;
    case "b-vw-btn":
      return (await import("./data/b-vw-btn")).default;
    case "b-vw-dialog":
      return (await import("./data/b-vw-dialog")).default;
    case "b-projects-btn":
      return (await import("./data/b-projects-btn")).default;
    case "b-log-grid":
      return (await import("./data/b-log-grid")).default;
    case "b-summary-btn":
      return (await import("./data/b-summary-btn")).default;
    case "b-leads-btn":
      return (await import("./data/b-leads-btn")).default;
    case "b-mysummary":
      return (await import("./data/b-mysummary")).default;
    case "b-mysummary-nav":
      return (await import("./data/b-mysummary-nav")).default;
    case "b-schedule":
      return (await import("./data/b-schedule")).default;
    case "b-a-help":
      return (await import("./data/b-a-help")).default;
    case "b-a-ov":
      return (await import("./data/b-a-ov")).default;
    case "b-a-ov-hours":
      return (await import("./data/b-a-ov-hours")).default;
    case "b-a-ov-active":
      return (await import("./data/b-a-ov-active")).default;
    case "b-a-ov-pie":
      return (await import("./data/b-a-ov-pie")).default;
    case "b-a-ov-daily":
      return (await import("./data/b-a-ov-daily")).default;
    case "b-a-ag-find":
      return (await import("./data/b-a-ag-find")).default;
    case "b-a-ag-tz":
      return (await import("./data/b-a-ag-tz")).default;
    case "b-a-ag-role":
      return (await import("./data/b-a-ag-role")).default;
    case "b-a-ag-contact":
      return (await import("./data/b-a-ag-contact")).default;
    case "b-a-ag-lang":
      return (await import("./data/b-a-ag-lang")).default;
    case "b-a-ag-archive":
      return (await import("./data/b-a-ag-archive")).default;
    case "b-a-ag-archived":
      return (await import("./data/b-a-ag-archived")).default;
    case "b-a-pr-add":
      return (await import("./data/b-a-pr-add")).default;
    case "b-a-pr-assign":
      return (await import("./data/b-a-pr-assign")).default;
    case "b-a-pr-archive":
      return (await import("./data/b-a-pr-archive")).default;
    case "b-a-pr-groups":
      return (await import("./data/b-a-pr-groups")).default;
    case "b-a-groups":
      return (await import("./data/b-a-groups")).default;
    case "b-a-ah-list":
      return (await import("./data/b-a-ah-list")).default;
    case "b-a-ah-hours":
      return (await import("./data/b-a-ah-hours")).default;
    case "b-a-weeks":
      return (await import("./data/b-a-weeks")).default;
    case "b-a-lb":
      return (await import("./data/b-a-lb")).default;
    case "b-a-lb-n":
      return (await import("./data/b-a-lb-n")).default;
    case "b-a-res":
      return (await import("./data/b-a-res")).default;
    case "b-a-rep-filters":
      return (await import("./data/b-a-rep-filters")).default;
    case "b-a-rep-charts":
      return (await import("./data/b-a-rep-charts")).default;
    case "b-a-rep-table":
      return (await import("./data/b-a-rep-table")).default;
    case "b-a-rep-time":
      return (await import("./data/b-a-rep-time")).default;
    case "b-a-rt-fill":
      return (await import("./data/b-a-rt-fill")).default;
    case "b-a-inv-top":
      return (await import("./data/b-a-inv-top")).default;
    case "b-a-inv-hours":
      return (await import("./data/b-a-inv-hours")).default;
    case "b-a-inv-due":
      return (await import("./data/b-a-inv-due")).default;
    case "b-a-inv-export":
      return (await import("./data/b-a-inv-export")).default;
    case "b-a-audit":
      return (await import("./data/b-a-audit")).default;
    case "b-a-fb":
      return (await import("./data/b-a-fb")).default;
    case "b-a-wd":
      return (await import("./data/b-a-wd")).default;
    case "b-a-dv":
      return (await import("./data/b-a-dv")).default;
    case "b-a-lt":
      return (await import("./data/b-a-lt")).default;
    case "b-a-dom":
      return (await import("./data/b-a-dom")).default;
    case "b-a-adm":
      return (await import("./data/b-a-adm")).default;
    default:
      return null;
  }
}
