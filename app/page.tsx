"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Archive,
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Check,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Database,
  FileSearch,
  Gauge,
  HelpCircle,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  TriangleAlert,
  WalletCards,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Toaster } from "@/components/ui/sonner";

type MarketRow = {
  id: string;
  market: string;
  selection: string;
  pModel: number;
  pLcb: number;
  odds: number;
  quote: "Verified BW" | "Pending recheck" | "Reference only";
  grade: "A" | "B" | "C";
};

type FixtureRecord = {
  id: string;
  home_team: string;
  away_team: string;
  competition: string | null;
};

type ResearchRunRecord = {
  id: string;
  fixture_id: string;
  research_status: string;
  data_quality: number | null;
  model_version: string | null;
  created_at: string;
};

type DatabaseStatus = "checking" | "connected" | "unconfigured" | "error";

const initialMarkets: MarketRow[] = [
  { id: "o15", market: "Total goals", selection: "Over 1.5 · FT", pModel: 74.8, pLcb: 68.4, odds: 1.56, quote: "Verified BW", grade: "B" },
  { id: "dc", market: "Double chance", selection: "Home or draw · FT", pModel: 70.1, pLcb: 64.8, odds: 1.6, quote: "Verified BW", grade: "B" },
  { id: "u35", market: "Total goals", selection: "Under 3.5 · FT", pModel: 71.3, pLcb: 65.9, odds: 1.42, quote: "Pending recheck", grade: "C" },
  { id: "btts", market: "Both teams score", selection: "BTTS — Yes · FT", pModel: 61.8, pLcb: 55.2, odds: 1.83, quote: "Reference only", grade: "C" },
];

const navItems = [
  [LayoutDashboard, "Research desk", true],
  [Target, "Value scanner", false],
  [WalletCards, "Bet tracker", false],
  [BarChart3, "Performance", false],
  [Archive, "Post-match audit", false],
] as const;

function pct(value: number) {
  return `${value.toFixed(1)}%`;
}

function expectedValue(probability: number, odds: number) {
  return (probability / 100) * odds - 1;
}

function decision(row: MarketRow) {
  const ev = expectedValue(row.pLcb, row.odds);
  if (row.quote !== "Verified BW") return "RESEARCH ONLY" as const;
  if (ev <= 0) return "NO BET" as const;
  return "QUALIFIED" as const;
}

function StatusPill({ value }: { value: ReturnType<typeof decision> }) {
  const tones = {
    QUALIFIED: "border-lime-300 bg-lime-300 text-zinc-950",
    "RESEARCH ONLY": "border-amber-300/30 bg-amber-300/10 text-amber-200",
    "NO BET": "border-white/10 bg-white/5 text-zinc-400",
  };
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-[0.12em] ${tones[value]}`}>{value}</span>;
}

function MiniMark({ label }: { label: string }) {
  const initials = label.split(" ").slice(0, 2).map((word) => word[0]).join("");
  return <div className="team-mark" aria-hidden="true">{initials}</div>;
}

export default function Home() {
  const [markets, setMarkets] = useState(initialMarkets);
  const [activeFixture, setActiveFixture] = useState("Liverpool vs Arsenal");
  const [fixtureMeta, setFixtureMeta] = useState("Example workspace · pre-match");
  const [mobileNav, setMobileNav] = useState(false);
  const [homeTeam, setHomeTeam] = useState("");
  const [awayTeam, setAwayTeam] = useState("");
  const [competition, setCompetition] = useState("");
  const [researching, setResearching] = useState(false);
  const [activeFixtureId, setActiveFixtureId] = useState<string | null>(null);
  const [activeRun, setActiveRun] = useState<ResearchRunRecord | null>(null);
  const [databaseStatus, setDatabaseStatus] =
    useState<DatabaseStatus>("checking");

  const qualified = useMemo(() => markets.filter((row) => decision(row) === "QUALIFIED"), [markets]);

  function updateOdds(id: string, odds: number) {
    setMarkets((current) => current.map((row) => (row.id === id ? { ...row, odds } : row)));
  }

  useEffect(() => {
    let active = true;

    async function loadLatestFixture() {
      try {
        const response = await fetch("/api/fixtures?limit=1", {
          cache: "no-store",
        });
        const result = (await response.json()) as {
          fixtures?: FixtureRecord[];
          code?: string;
        };

        if (!active) return;
        if (response.ok) {
          setDatabaseStatus("connected");
          const latest = result.fixtures?.[0];
          if (latest) {
            setActiveFixtureId(latest.id);
            setActiveFixture(`${latest.home_team} vs ${latest.away_team}`);
            setFixtureMeta(
              `${latest.competition || "Competition not supplied"} · saved dossier`,
            );

            const runsResponse = await fetch(
              `/api/research-runs?fixture_id=${encodeURIComponent(latest.id)}`,
              { cache: "no-store" },
            );
            const runsResult = (await runsResponse.json()) as {
              research_runs?: ResearchRunRecord[];
            };
            if (active && runsResponse.ok) {
              setActiveRun(runsResult.research_runs?.[0] ?? null);
            }
          }
          return;
        }

        setDatabaseStatus(
          result.code === "SUPABASE_NOT_CONFIGURED"
            ? "unconfigured"
            : "error",
        );
      } catch {
        if (active) setDatabaseStatus("error");
      }
    }

    void loadLatestFixture();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (
      !activeFixtureId ||
      !activeRun ||
      !["pending", "running"].includes(activeRun.research_status)
    ) {
      return;
    }

    let active = true;
    const interval = window.setInterval(async () => {
      try {
        const response = await fetch(
          `/api/research-runs?fixture_id=${encodeURIComponent(activeFixtureId)}`,
          { cache: "no-store" },
        );
        const result = (await response.json()) as {
          research_runs?: ResearchRunRecord[];
        };
        const latest = result.research_runs?.[0];
        if (active && response.ok && latest) setActiveRun(latest);
      } catch {
        // The connection badge handles persistent failures. Keep the last
        // confirmed run state visible during a transient polling error.
      }
    }, 10_000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [activeFixtureId, activeRun]);

  async function startResearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!homeTeam.trim() || !awayTeam.trim()) {
      toast.error("Add both teams before starting research.");
      return;
    }

    setResearching(true);
    try {
      const response = await fetch("/api/fixtures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          home_team: homeTeam,
          away_team: awayTeam,
          competition: competition || null,
          kickoff: null,
        }),
      });
      const result = (await response.json()) as {
        fixture?: FixtureRecord;
        error?: string;
        code?: string;
      };

      if (!response.ok || !result.fixture) {
        if (result.code === "SUPABASE_NOT_CONFIGURED") {
          setDatabaseStatus("unconfigured");
        }
        throw new Error(result.error || "The fixture could not be saved.");
      }

      const runResponse = await fetch("/api/research-runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fixture_id: result.fixture.id }),
      });
      const runResult = (await runResponse.json()) as {
        research_run?: ResearchRunRecord;
        created?: boolean;
        error?: string;
        code?: string;
      };

      if (!runResponse.ok || !runResult.research_run) {
        if (runResult.code === "SUPABASE_NOT_CONFIGURED") {
          setDatabaseStatus("unconfigured");
        }
        throw new Error(
          runResult.error || "The fixture was saved, but its research run could not start.",
        );
      }

      setActiveFixture(
        `${result.fixture.home_team} vs ${result.fixture.away_team}`,
      );
      setActiveFixtureId(result.fixture.id);
      setFixtureMeta(
        `${result.fixture.competition || "Competition not supplied"} · run ${runResult.research_run.id.slice(0, 8)}`,
      );
      setActiveRun(runResult.research_run);
      setDatabaseStatus("connected");
      setHomeTeam("");
      setAwayTeam("");
      setCompetition("");
      toast.success(
        runResult.created === false
          ? "Research run already queued"
          : "Research run queued",
        {
        description:
          "The dossier and pending run are now tracked in Supabase.",
        },
      );
    } catch (error) {
      toast.error("Could not start deep research", {
        description:
          error instanceof Error ? error.message : "Check the Site connection.",
      });
    } finally {
      setResearching(false);
    }
  }

  function recalculate() {
    toast.success("Value gate recalculated", {
      description: `${qualified.length} selection${qualified.length === 1 ? "" : "s"} currently survive the conservative EV gate.`,
    });
  }

  return (
    <div className="app-shell">
      <Toaster position="top-right" richColors />
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <div className="brand-symbol"><span /><span /><span /></div>
          <div><p className="brand-name">EDGE<span>LAB</span></p><p className="brand-caption">Football intelligence</p></div>
          <Button variant="ghost" size="icon-sm" className="ml-auto text-zinc-400 lg:hidden" onClick={() => setMobileNav(false)} aria-label="Close menu"><X /></Button>
        </div>

        <nav className="nav-stack" aria-label="Main navigation">
          <p className="nav-label">Workspace</p>
          {navItems.map(([Icon, label, active]) => (
            <button key={label} className={`nav-item ${active ? "nav-item-active" : ""}`} onClick={() => {
              if (!active) toast.info(`${label} is mapped for the next build.`);
              setMobileNav(false);
            }}>
              <Icon /><span>{label}</span>{active && <span className="nav-dot" />}
            </button>
          ))}
        </nav>

        <div className="protocol-card">
          <div className="protocol-card-head"><ShieldCheck /><Badge className="border-white/10 bg-white/5 text-zinc-300" variant="outline">v6.0</Badge></div>
          <p>Protocol controls active</p>
          <span>EV LCB gate · BW jurisdiction · singles default</span>
          <Progress value={78} className="mt-4 h-1 bg-white/10 [&_[data-slot=progress-indicator]]:bg-lime-300" />
        </div>

        <div className="profile-row">
          <div className="profile-avatar">OR</div>
          <div><p>One Ratlhapi</p><span>Personal workspace</span></div>
          <ChevronDown className="ml-auto size-4 text-zinc-500" />
        </div>
      </aside>

      {mobileNav && <button className="scrim" aria-label="Close menu" onClick={() => setMobileNav(false)} />}

      <main className="main-panel">
        <header className="topbar">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" className="border-zinc-200 bg-white lg:hidden" onClick={() => setMobileNav(true)} aria-label="Open menu"><Menu /></Button>
            <div><p className="eyebrow">Tuesday · 01 Sep 2026</p><h1>Research desk</h1></div>
          </div>
          <div className="topbar-actions">
            <div className="mode-chip"><span className="live-dot" />Early lineup mode</div>
            <Button variant="outline" className="hidden border-zinc-200 bg-white text-zinc-700 shadow-none sm:flex" onClick={() => toast.info("Settings stay local until your backend is connected.")}><SlidersHorizontal /> Settings</Button>
          </div>
        </header>

        <section className="workspace">
          <div className="intro-row">
            <div>
              <p className="section-kicker"><Sparkles /> Evidence before action</p>
              <h2>Morning, One. Find the price—not the pick.</h2>
              <p>Research facts, model uncertainty, then let conservative EV decide.</p>
            </div>
            <div className="integrity-stamp">
              <LockKeyhole />
              <div>
                <strong>Database status</strong>
                <span>
                  {databaseStatus === "checking" && "Checking secure connection…"}
                  {databaseStatus === "connected" && "Supabase connected · server-side"}
                  {databaseStatus === "unconfigured" && "Supabase environment values required"}
                  {databaseStatus === "error" && "Database check needs attention"}
                </span>
              </div>
            </div>
          </div>

          <form className="research-form" onSubmit={startResearch}>
            <div className="form-lead"><div className="form-icon"><Search /></div><div><strong>Start a fixture dossier</strong><span>Names are enough. Add context when you have it.</span></div></div>
            <label><span>Home team</span><Input value={homeTeam} onChange={(event) => setHomeTeam(event.target.value)} placeholder="e.g. Liverpool" /></label>
            <div className="versus">VS</div>
            <label><span>Away team</span><Input value={awayTeam} onChange={(event) => setAwayTeam(event.target.value)} placeholder="e.g. Arsenal" /></label>
            <label className="competition-field"><span>Competition <em>optional</em></span><Input value={competition} onChange={(event) => setCompetition(event.target.value)} placeholder="Premier League" /></label>
            <Button type="submit" className="research-button" disabled={researching}>{researching ? <Activity className="animate-pulse" /> : <FileSearch />}{researching ? "Queuing…" : "Deep research"}</Button>
          </form>

          <div className="fixture-strip">
            <div className="fixture-title-block"><div className="fixture-icon"><Activity /></div><div><p>Active dossier</p><h3>{activeFixture}</h3><span>{fixtureMeta}</span></div></div>
            <div className="fixture-teams" aria-label="Example fixture">
              <div><MiniMark label={activeFixture.split(" vs ")[0] || "Home"} /><span>HOME</span></div>
              <div className="fixture-scoreline"><strong>—</strong><small>PRE</small><strong>—</strong></div>
              <div><MiniMark label={activeFixture.split(" vs ")[1] || "Away"} /><span>AWAY</span></div>
            </div>
            <div className={`run-status run-status-${activeRun?.research_status || "idle"}`}>
              <span className="run-status-dot" aria-hidden="true" />
              <div>
                <p>Research run</p>
                <strong>{activeRun?.research_status || "Not queued"}</strong>
                <span>{activeRun ? `ID ${activeRun.id.slice(0, 8)} · ${activeRun.model_version || "model pending"}` : "Create a dossier to begin"}</span>
              </div>
            </div>
          </div>

          <Tabs defaultValue="overview" className="dashboard-tabs">
            <TabsList variant="line" className="tab-list">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="evidence">Evidence</TabsTrigger>
              <TabsTrigger value="markets">Market lab <span className="tab-count">4</span></TabsTrigger>
              <TabsTrigger value="audit">Audit trail</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="tab-panel">
              <div className="metric-grid">
                <article className="metric-card metric-dark">
                  <div className="metric-heading"><span>Model agreement</span><Gauge /></div>
                  <strong>4<span>/5</span></strong><p>Core goal models point in the same direction.</p>
                  <div className="model-dots"><i /><i /><i /><i /><i className="off" /></div>
                </article>
                <article className="metric-card">
                  <div className="metric-heading"><span>Qualified singles</span><CircleDollarSign /></div>
                  <strong>{qualified.length}</strong><p>Selections currently above the conservative EV floor.</p>
                  <button className="metric-link" onClick={recalculate}>Recheck gates <ArrowRight /></button>
                </article>
                <article className="metric-card">
                  <div className="metric-heading"><span>Strongest signal</span><TrendingUp /></div>
                  <strong className="signal-value">O1.5</strong><p>Example only · goal-volume thesis with the widest buffer.</p>
                  <span className="metric-sub">p<sub>LCB</sub> 68.4% · target 1.47+</span>
                </article>
                <article className="metric-card metric-warning">
                  <div className="metric-heading"><span>Next checkpoint</span><Clock3 /></div>
                  <strong className="checkpoint-value">T−75</strong><p>Official squad and quote freshness recheck required.</p>
                  <span className="metric-sub">Execution remains unlocked only after recheck.</span>
                </article>
              </div>

              <div className="content-grid">
                <section className="panel-card model-panel">
                  <div className="panel-header"><div><p className="panel-kicker">Probability namespace</p><h3>Model consensus</h3></div><Badge variant="outline" className="font-mono text-[10px]">DEMO OUTPUT</Badge></div>
                  <div className="model-table-head"><span>Signal</span><span>Probability</span><span>Read</span></div>
                  {[
                    ["Poisson", 76, "Goal volume"],
                    ["Dixon–Coles", 73, "Low-score corrected"],
                    ["xG blend", 79, "Chance quality"],
                    ["Market prior", 69, "De-vigged quote"],
                    ["Conservative LCB", 68, "Decision input"],
                  ].map(([name, value, read], index) => (
                    <div className="model-row" key={String(name)}>
                      <span><i className={`model-key key-${index}`} />{name}</span>
                      <div className="bar-track"><div className={`bar-fill bar-${index}`} style={{ width: `${value}%` }} /></div>
                      <strong>{value}%</strong><small>{read}</small>
                    </div>
                  ))}
                  <div className="namespace-note"><HelpCircle /> Only <strong>p<sub>LCB</sub></strong> enters the eligibility gate. Narrative confidence never becomes probability.</div>
                </section>

                <section className="panel-card thesis-panel">
                  <div className="panel-header"><div><p className="panel-kicker">Research synthesis</p><h3>Thesis & counter-case</h3></div><BookOpenCheck className="text-zinc-400" /></div>
                  <div className="thesis-block positive"><span><Plus /></span><div><strong>Strongest supporting factor</strong><p>Both attack profiles generate repeatable box entries; the longer-window baseline supports at least two total goals.</p></div></div>
                  <div className="thesis-block negative"><span><Minus /></span><div><strong>Counter-factor</strong><p>A slower first phase and conservative away block could compress shot volume.</p></div></div>
                  <div className="invalidation-box"><TriangleAlert /><div><strong>Invalidate if</strong><p>Either primary striker misses the XI, or the verified quote moves below 1.47.</p></div></div>
                </section>
              </div>
            </TabsContent>

            <TabsContent value="evidence" className="tab-panel">
              <section className="panel-card evidence-panel">
                <div className="panel-header"><div><p className="panel-kicker">Attributable inputs</p><h3>Evidence register</h3></div><Badge className="bg-lime-100 text-lime-900">14 example sources</Badge></div>
                <div className="evidence-grid">
                  {[
                    ["Comparable form", "Observed fact", "Last 5 / 10 · home-away split", 92],
                    ["Chance quality", "Derived statistic", "Compatible xG definition", 86],
                    ["Team availability", "Conflicted", "One status needs recheck", 61],
                    ["Tactical continuity", "Analyst inference", "Manager + core XI context", 75],
                    ["H2H ledger", "Observed fact", "Audit aid · zero model weight", 88],
                    ["Quote provenance", "Policy control", "Betway BW · freshness gate", 70],
                  ].map(([title, state, detail, score]) => (
                    <article key={String(title)}>
                      <div className="evidence-card-top"><Database /><span>{state}</span></div>
                      <h4>{title}</h4><p>{detail}</p>
                      <div className="evidence-score"><Progress value={Number(score)} /><strong>{score}</strong></div>
                    </article>
                  ))}
                </div>
                <p className="demo-disclaimer"><TriangleAlert /> Values on this preview are fictional interface data. Connect your research API before using any market decision.</p>
              </section>
            </TabsContent>

            <TabsContent value="markets" className="tab-panel">
              <section className="panel-card market-panel">
                <div className="panel-header market-header"><div><p className="panel-kicker">Conservative qualification</p><h3>Value gate</h3></div><Button onClick={recalculate} className="bg-zinc-950 text-white hover:bg-zinc-800"><Activity /> Recalculate</Button></div>
                <div className="market-table-wrap">
                  <table className="market-table">
                    <thead><tr><th>Market / selection</th><th>p model</th><th>p LCB</th><th>Executable odds</th><th>EV LCB</th><th>Quote</th><th>Decision</th></tr></thead>
                    <tbody>
                      {markets.map((row) => {
                        const ev = expectedValue(row.pLcb, row.odds) * 100;
                        return (
                          <tr key={row.id}>
                            <td><span>{row.market}</span><strong>{row.selection}</strong></td>
                            <td>{pct(row.pModel)}</td><td className="font-semibold">{pct(row.pLcb)}</td>
                            <td><div className="odds-input"><span>@</span><input aria-label={`${row.selection} odds`} type="number" min="1.01" step="0.01" value={row.odds} onChange={(event) => updateOdds(row.id, Number(event.target.value))} /></div></td>
                            <td className={ev > 0 ? "ev-positive" : "ev-negative"}>{ev > 0 ? "+" : ""}{ev.toFixed(1)}%</td>
                            <td><span className={`quote-state quote-${row.quote.toLowerCase().replaceAll(" ", "-")}`}>{row.quote}</span></td>
                            <td><StatusPill value={decision(row)} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="market-footer"><p><ShieldCheck /> Positive midpoint EV is insufficient. Eligibility is controlled by EV at the conservative probability bound.</p><span>Example prices · not live</span></div>
              </section>
            </TabsContent>

            <TabsContent value="audit" className="tab-panel">
              <div className="audit-grid">
                <section className="panel-card">
                  <div className="panel-header"><div><p className="panel-kicker">Pre-bet freeze</p><h3>Decision checklist</h3></div><ShieldCheck /></div>
                  <div className="checklist">
                    {[
                      ["Fixture identity", true, "Canonical teams, competition and kickoff"],
                      ["Model inputs frozen", true, "Version v0.1-demo · cutoff retained"],
                      ["Same-line benchmark", true, "De-vig range recorded"],
                      ["Official XI", false, "Required at T−75"],
                      ["Final quote freshness", false, "Required at T−10"],
                    ].map(([title, done, note]) => (
                      <div key={String(title)}><span className={done ? "done" : "pending"}>{done ? <Check /> : <Clock3 />}</span><div><strong>{title}</strong><p>{note}</p></div></div>
                    ))}
                  </div>
                </section>
                <section className="panel-card ledger-card">
                  <div className="panel-header"><div><p className="panel-kicker">Immutable history</p><h3>Decision ledger</h3></div><span className="ledger-id">AN-0901-001</span></div>
                  <div className="ledger-line"><span>08:41</span><i /><p>Candidate universe frozen: goals, 1X2, double chance, BTTS.</p></div>
                  <div className="ledger-line"><span>08:44</span><i /><p>H2H weight locked at zero; context retained for audit.</p></div>
                  <div className="ledger-line"><span>08:47</span><i /><p>Four example markets evaluated; two pass current gates.</p></div>
                  <div className="ledger-line muted"><span>Next</span><i /><p>Official XI and quote-freshness checkpoint.</p></div>
                </section>
              </div>
            </TabsContent>
          </Tabs>

          <footer className="site-footer"><p><ShieldCheck /> No guaranteed hit rate. Singles by default. Never stake money you cannot afford to lose.</p><span>For adults 21+ · Botswana · demo workspace</span></footer>
        </section>
      </main>
    </div>
  );
}
