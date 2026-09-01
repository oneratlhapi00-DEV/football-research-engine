"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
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
import {
  ActivityWorkspace,
  type WorkspaceView,
} from "@/components/workspace/activity-panels";

type MarketRow = {
  id: string;
  market: string;
  selection: string;
  pModel: number;
  pLcb: number | null;
  odds: number;
  quote: "Verified BW" | "Pending recheck" | "Reference only";
  grade: "A" | "B" | "C";
};

type FixtureRecord = {
  id: string;
  home_team: string;
  away_team: string;
  competition: string | null;
  canonical_home_team?: string | null;
  canonical_away_team?: string | null;
  canonical_competition?: string | null;
  identity_status?: "unresolved" | "resolved" | "ambiguous" | "not_found";
  identity_confidence?: number | null;
};

type ResearchRunRecord = {
  id: string;
  fixture_id: string;
  research_status: string;
  data_quality: number | null;
  model_version: string | null;
  provider_response_id?: string | null;
  error_message?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  research_summary?: {
    evidence?: {
      strongest_supporting_factor?: string;
      strongest_counter_factor?: string;
      invalidation_condition?: string;
      missing_critical_evidence?: string[];
    };
    model?: { warning?: string | null };
  } | null;
  created_at: string;
};

type PredictionRecord = {
  id: string;
  market: string;
  selection: string;
  probability: number;
  fair_odds: number;
  confidence: number | null;
  model_version: string | null;
};

type SourceRecord = {
  id: string;
  source_name: string | null;
  source_url: string;
  source_type: string | null;
  reliability_score: number | null;
  retrieved_at: string;
};

type ClaimRecord = {
  id: string;
  claim_key: string;
  subject: string;
  claim_type: string;
  statement: string;
  value_text: string | null;
  value_number: number | null;
  value_unit: string | null;
  sample_definition: string | null;
  source_url: string | null;
  evidence_status: "supported" | "unsupported" | "conflicting";
  confidence: number | null;
};

type ResearchRunBundle = {
  research_run: ResearchRunRecord;
  predictions: PredictionRecord[];
  sources: SourceRecord[];
  claims: ClaimRecord[];
};

type DatabaseStatus = "checking" | "connected" | "unconfigured" | "error";

const initialMarkets: MarketRow[] = [];

const navItems = [
  ["research", LayoutDashboard, "Research desk"],
  ["value", Target, "Value scanner"],
  ["bets", WalletCards, "Bet tracker"],
  ["performance", BarChart3, "Performance"],
  ["audit", Archive, "Post-match audit"],
] as const;

function pct(value: number | null) {
  if (value === null) return "—";
  return `${value.toFixed(1)}%`;
}

function expectedValue(probability: number | null, odds: number) {
  if (probability === null) return null;
  return (probability / 100) * odds - 1;
}

function decision(row: MarketRow) {
  const ev = expectedValue(row.pLcb, row.odds);
  if (row.quote !== "Verified BW" || ev === null) return "RESEARCH ONLY" as const;
  if (ev <= 0) return "NO BET" as const;
  return "QUALIFIED" as const;
}

function marketsFromPredictions(predictions: PredictionRecord[]): MarketRow[] {
  return predictions.map((item) => ({
    id: item.id,
    market: item.market,
    selection: `${item.selection} · FT`,
    pModel: item.probability * 100,
    pLcb: null,
    odds: Math.max(item.fair_odds, 1.01),
    quote: "Reference only",
    grade:
      (item.confidence ?? 0) >= 0.8
        ? "A"
        : (item.confidence ?? 0) >= 0.6
          ? "B"
          : "C",
  }));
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
  const [workspaceView, setWorkspaceView] = useState<WorkspaceView>("research");
  const [activeFixture, setActiveFixture] = useState("No active fixture");
  const [fixtureMeta, setFixtureMeta] = useState("Create a dossier to begin");
  const [mobileNav, setMobileNav] = useState(false);
  const [homeTeam, setHomeTeam] = useState("");
  const [awayTeam, setAwayTeam] = useState("");
  const [competition, setCompetition] = useState("");
  const [researching, setResearching] = useState(false);
  const [activeFixtureId, setActiveFixtureId] = useState<string | null>(null);
  const [activeRun, setActiveRun] = useState<ResearchRunRecord | null>(null);
  const [livePredictions, setLivePredictions] = useState<PredictionRecord[]>([]);
  const [liveSources, setLiveSources] = useState<SourceRecord[]>([]);
  const [liveClaims, setLiveClaims] = useState<ClaimRecord[]>([]);
  const [databaseStatus, setDatabaseStatus] =
    useState<DatabaseStatus>("checking");

  const qualified = useMemo(() => markets.filter((row) => decision(row) === "QUALIFIED"), [markets]);
  const strongestMarket = useMemo(
    () =>
      livePredictions.reduce<PredictionRecord | null>(
        (best, item) => (!best || item.probability > best.probability ? item : best),
        null,
      ),
    [livePredictions],
  );
  const evidenceSummary = activeRun?.research_summary?.evidence;

  const applyRunBundle = useCallback((bundle: ResearchRunBundle) => {
    setActiveRun(bundle.research_run);
    setLiveSources(bundle.sources || []);
    setLiveClaims(bundle.claims || []);
    setLivePredictions(bundle.predictions || []);
    setMarkets(marketsFromPredictions(bundle.predictions || []));
  }, []);

  const requestRunStatus = useCallback(async (runId: string) => {
    const response = await fetch(`/api/research-runs/${runId}`, {
      cache: "no-store",
    });
    const result = (await response.json()) as ResearchRunBundle & {
      error?: string;
    };
    if (!response.ok || !result.research_run) {
      throw new Error(result.error || "Research status could not be refreshed.");
    }
    applyRunBundle(result);
    return result;
  }, [applyRunBundle]);

  const startProviderRun = useCallback(async (runId: string) => {
    const response = await fetch(`/api/research-runs/${runId}/process`, {
      method: "POST",
    });
    const result = (await response.json()) as {
      research_run?: ResearchRunRecord;
      error?: string;
      detail?: string;
    };
    if (!response.ok || !result.research_run) {
      throw new Error(result.detail || result.error || "Research worker could not start.");
    }
    setActiveRun((current) =>
      current ? { ...current, ...result.research_run } : result.research_run || null,
    );
  }, []);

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
            const resolvedHome = latest.canonical_home_team || latest.home_team;
            const resolvedAway = latest.canonical_away_team || latest.away_team;
            setActiveFixture(`${resolvedHome} vs ${resolvedAway}`);
            setFixtureMeta(
              `${latest.canonical_competition || latest.competition || "Competition not supplied"} · identity ${latest.identity_status || "unresolved"}`,
            );

            const runsResponse = await fetch(
              `/api/research-runs?fixture_id=${encodeURIComponent(latest.id)}`,
              { cache: "no-store" },
            );
            const runsResult = (await runsResponse.json()) as {
              research_runs?: ResearchRunRecord[];
            };
            if (active && runsResponse.ok) {
              const latestRun = runsResult.research_runs?.[0] ?? null;
              setActiveRun(latestRun);
              if (latestRun) {
                if (latestRun.research_status === "pending") {
                  await startProviderRun(latestRun.id);
                }
                await requestRunStatus(latestRun.id);
              }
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
  }, [requestRunStatus, startProviderRun]);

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
        const result = await requestRunStatus(activeRun.id);
        if (active && result.research_run.research_status === "completed") {
          toast.success("Deep research completed", {
            description: `${result.sources.length} attributable sources and ${result.predictions.length} model outputs were saved.`,
          });
        }
      } catch {
        // The connection badge handles persistent failures. Keep the last
        // confirmed run state visible during a transient polling error.
      }
    }, 10_000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [activeFixtureId, activeRun, requestRunStatus]);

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
      setLivePredictions([]);
      setLiveSources([]);
      setLiveClaims([]);
      setMarkets([]);
      await startProviderRun(runResult.research_run.id);
      setDatabaseStatus("connected");
      setHomeTeam("");
      setAwayTeam("");
      setCompetition("");
      toast.success(
        runResult.created === false
          ? "Research run resumed"
          : "Deep research started",
        {
        description:
          "The background worker is collecting evidence. This page will update automatically.",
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

  async function retryResearch() {
    if (!activeRun) return;
    setResearching(true);
    try {
      await startProviderRun(activeRun.id);
      await requestRunStatus(activeRun.id);
      toast.success("Research run restarted", {
        description: "The corrected background worker is collecting evidence now.",
      });
    } catch (error) {
      toast.error("Could not restart research", {
        description: error instanceof Error ? error.message : "Try again.",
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
          {navItems.map(([id, Icon, label]) => {
            const active = workspaceView === id;
            return (
            <button key={id} className={`nav-item ${active ? "nav-item-active" : ""}`} onClick={() => {
              setWorkspaceView(id);
              setMobileNav(false);
            }}>
              <Icon /><span>{label}</span>{active && <span className="nav-dot" />}
            </button>
          );})}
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
            <div><p className="eyebrow">Tuesday · 01 Sep 2026</p><h1>{navItems.find(([id]) => id === workspaceView)?.[2]}</h1></div>
          </div>
          <div className="topbar-actions">
            <div className="mode-chip"><span className="live-dot" />Early lineup mode</div>
            <Button variant="outline" className="hidden border-zinc-200 bg-white text-zinc-700 shadow-none sm:flex" onClick={() => toast.info("Backend secrets are managed in Site environment variables.")}><SlidersHorizontal /> Settings</Button>
          </div>
        </header>

        <section className="workspace">
          {workspaceView === "research" ? <>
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
            <Button type="submit" className="research-button" disabled={researching}>{researching ? <Activity className="animate-pulse" /> : <FileSearch />}{researching ? "Starting…" : "Deep research"}</Button>
          </form>

          <div className="fixture-strip">
            <div className="fixture-title-block"><div className="fixture-icon"><Activity /></div><div><p>Active dossier</p><h3>{activeFixture}</h3><span>{fixtureMeta}</span></div></div>
            <div className="fixture-teams" aria-label="Active fixture">
              <div><MiniMark label={activeFixture.split(" vs ")[0] || "Home"} /><span>HOME</span></div>
              <div className="fixture-scoreline"><strong>—</strong><small>PRE</small><strong>—</strong></div>
              <div><MiniMark label={activeFixture.split(" vs ")[1] || "Away"} /><span>AWAY</span></div>
            </div>
            <div className={`run-status run-status-${activeRun?.research_status || "idle"}`}>
              <span className="run-status-dot" aria-hidden="true" />
              <div>
                <p>Research run</p>
                <strong>{activeRun?.research_status || "Not queued"}</strong>
                <span>{activeRun ? `ID ${activeRun.id.slice(0, 8)} · ${activeRun.data_quality === null ? activeRun.model_version || "model pending" : `${Math.round(activeRun.data_quality * 100)}% evidence · ${liveSources.length} sources`}` : "Create a dossier to begin"}</span>
                {activeRun?.error_message && <span className="run-status-error">{activeRun.error_message}</span>}
                {activeRun?.research_status === "failed" && <button className="run-retry" disabled={researching} onClick={() => void retryResearch()}>{researching ? "Restarting…" : "Retry research"}</button>}
              </div>
            </div>
          </div>

          <Tabs defaultValue="overview" className="dashboard-tabs">
            <TabsList variant="line" className="tab-list">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="evidence">Evidence</TabsTrigger>
              <TabsTrigger value="markets">Market lab <span className="tab-count">{markets.length}</span></TabsTrigger>
              <TabsTrigger value="audit">Audit trail</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="tab-panel">
              <div className="metric-grid">
                <article className="metric-card metric-dark">
                  <div className="metric-heading"><span>Model agreement</span><Gauge /></div>
                  <strong>{activeRun?.research_status === "completed" ? "1" : "—"}<span>/1</span></strong><p>{activeRun?.research_status === "completed" ? "Evidence-conditioned Poisson baseline completed." : "Waiting for a completed evidence record."}</p>
                  <div className="model-dots"><i /><i /><i /><i /><i className="off" /></div>
                </article>
                <article className="metric-card">
                  <div className="metric-heading"><span>Qualified singles</span><CircleDollarSign /></div>
                  <strong>{qualified.length}</strong><p>Selections currently above the conservative EV floor.</p>
                  <button className="metric-link" onClick={recalculate}>Recheck gates <ArrowRight /></button>
                </article>
                <article className="metric-card">
                  <div className="metric-heading"><span>Strongest signal</span><TrendingUp /></div>
                  <strong className="signal-value">{strongestMarket?.selection || "—"}</strong><p>{strongestMarket ? "Highest point probability; research only until calibrated and priced." : "No completed model output yet."}</p>
                  <span className="metric-sub">{strongestMarket ? `p model ${(strongestMarket.probability * 100).toFixed(1)}% · fair ${strongestMarket.fair_odds.toFixed(2)}` : "p LCB unavailable"}</span>
                </article>
                <article className="metric-card metric-warning">
                  <div className="metric-heading"><span>Next checkpoint</span><Clock3 /></div>
                  <strong className="checkpoint-value">T−75</strong><p>Official squad and quote freshness recheck required.</p>
                  <span className="metric-sub">Execution remains unlocked only after recheck.</span>
                </article>
              </div>

              <div className="content-grid">
                <section className="panel-card model-panel">
                  <div className="panel-header"><div><p className="panel-kicker">Probability namespace</p><h3>Model output</h3></div><Badge variant="outline" className="font-mono text-[10px]">{livePredictions.length ? "LIVE RUN" : "AWAITING RUN"}</Badge></div>
                  <div className="model-table-head"><span>Signal</span><span>Probability</span><span>Read</span></div>
                  {livePredictions.length ? livePredictions.slice(0, 5).map((item, index) => (
                    <div className="model-row" key={item.id}>
                      <span><i className={`model-key key-${index}`} />{item.selection}</span>
                      <div className="bar-track"><div className={`bar-fill bar-${index}`} style={{ width: `${item.probability * 100}%` }} /></div>
                      <strong>{Math.round(item.probability * 100)}%</strong><small>{item.market}</small>
                    </div>
                  )) : <div className="panel-empty"><Activity /><p>Start a fixture dossier. Structured model outputs will appear after the research worker completes.</p></div>}
                  <div className="namespace-note"><HelpCircle /> These are uncalibrated, evidence-conditioned estimates. No selection qualifies until a conservative bound and a verified executable quote are available.</div>
                </section>

                <section className="panel-card thesis-panel">
                  <div className="panel-header"><div><p className="panel-kicker">Research synthesis</p><h3>Thesis & counter-case</h3></div><BookOpenCheck className="text-zinc-400" /></div>
                  <div className="thesis-block positive"><span><Plus /></span><div><strong>Strongest supporting factor</strong><p>{evidenceSummary?.strongest_supporting_factor || "Awaiting attributable evidence from a completed run."}</p></div></div>
                  <div className="thesis-block negative"><span><Minus /></span><div><strong>Counter-factor</strong><p>{evidenceSummary?.strongest_counter_factor || "The counter-case will appear when research completes."}</p></div></div>
                  <div className="invalidation-box"><TriangleAlert /><div><strong>Invalidate if</strong><p>{evidenceSummary?.invalidation_condition || "No invalidation condition has been saved yet."}</p></div></div>
                  {evidenceSummary?.missing_critical_evidence?.length ? <p className="missing-evidence"><TriangleAlert /> Missing: {evidenceSummary.missing_critical_evidence.join(" · ")}</p> : null}
                </section>
              </div>
            </TabsContent>

            <TabsContent value="evidence" className="tab-panel">
              <section className="panel-card evidence-panel">
                <div className="panel-header"><div><p className="panel-kicker">Attributable inputs</p><h3>Evidence register</h3></div><Badge className="bg-lime-100 text-lime-900">{liveClaims.length ? `${liveClaims.filter((claim) => claim.evidence_status === "supported").length} supported claims` : "Awaiting evidence"}</Badge></div>
                <div className="evidence-grid">
                  {liveSources.length ? liveSources.map((source) => (
                    <article key={source.id}>
                      <div className="evidence-card-top"><Database /><span>{source.source_type || "source"}</span></div>
                      <h4>{source.source_name || "Research source"}</h4>
                      <p><a className="evidence-source-link" href={source.source_url} target="_blank" rel="noreferrer">Open source <ArrowRight /></a></p>
                      <div className="evidence-score"><Progress value={(source.reliability_score ?? 0) * 100} /><strong>{source.reliability_score === null ? "—" : Math.round(source.reliability_score * 100)}</strong></div>
                    </article>
                  )) : <article className="evidence-empty"><Activity /><h4>No saved sources yet</h4><p>Create a dossier or wait for the active background run to complete.</p></article>}
                </div>
                <div className="panel-header claim-register-header"><div><p className="panel-kicker">Atomic provenance</p><h3>Claim register</h3></div><Badge variant="outline">{liveClaims.length} claims</Badge></div>
                <div className="evidence-grid">
                  {liveClaims.length ? liveClaims.slice(0, 18).map((claim) => (
                    <article key={claim.id}>
                      <div className="evidence-card-top"><ShieldCheck /><span>{claim.evidence_status}</span></div>
                      <h4>{claim.claim_key}</h4>
                      <p>{claim.statement}</p>
                      <p className="metric-sub">{claim.sample_definition || "Sample not supplied"}</p>
                      {claim.source_url ? <p><a className="evidence-source-link" href={claim.source_url} target="_blank" rel="noreferrer">Exact evidence <ArrowRight /></a></p> : null}
                    </article>
                  )) : <article className="evidence-empty"><Activity /><h4>No atomic claims yet</h4><p>A completed v4 research run will bind each material fact to its exact web page.</p></article>}
                </div>
                <p className="demo-disclaimer"><TriangleAlert /> {liveSources.length ? "Only ledger-verified URLs can support claims. Unsupported values remain null." : "No completed research evidence is available yet."}</p>
              </section>
            </TabsContent>

            <TabsContent value="markets" className="tab-panel">
              <section className="panel-card market-panel">
                <div className="panel-header market-header"><div><p className="panel-kicker">Conservative qualification</p><h3>Value gate</h3></div><Button onClick={recalculate} className="bg-zinc-950 text-white hover:bg-zinc-800"><Activity /> Recalculate</Button></div>
                <div className="market-table-wrap">
                  <table className="market-table">
                    <thead><tr><th>Market / selection</th><th>p model</th><th>p LCB</th><th>Manual odds</th><th>EV LCB</th><th>Quote</th><th>Decision</th></tr></thead>
                    <tbody>
                      {markets.map((row) => {
                        const expected = expectedValue(row.pLcb, row.odds);
                        const ev = expected === null ? null : expected * 100;
                        return (
                          <tr key={row.id}>
                            <td><span>{row.market}</span><strong>{row.selection}</strong></td>
                            <td>{pct(row.pModel)}</td><td className="font-semibold">{pct(row.pLcb)}</td>
                            <td><div className="odds-input"><span>@</span><input aria-label={`${row.selection} odds`} type="number" min="1.01" step="0.01" value={row.odds} onChange={(event) => updateOdds(row.id, Number(event.target.value))} /></div></td>
                            <td className={ev === null ? "" : ev > 0 ? "ev-positive" : "ev-negative"}>{ev === null ? "—" : `${ev > 0 ? "+" : ""}${ev.toFixed(1)}%`}</td>
                            <td><span className={`quote-state quote-${row.quote.toLowerCase().replaceAll(" ", "-")}`}>{row.quote}</span></td>
                            <td><StatusPill value={decision(row)} /></td>
                          </tr>
                        );
                      })}
                      {!markets.length && <tr><td className="market-empty" colSpan={7}>No completed model output. Start a fixture dossier to populate this table.</td></tr>}
                    </tbody>
                  </table>
                </div>
                <div className="market-footer"><p><ShieldCheck /> Positive midpoint EV is insufficient. Eligibility requires a conservative probability bound and a verified executable quote.</p><span>Model fair prices appear initially · not verified quotes</span></div>
              </section>
            </TabsContent>

            <TabsContent value="audit" className="tab-panel">
              <div className="audit-grid">
                <section className="panel-card">
                  <div className="panel-header"><div><p className="panel-kicker">Pre-bet freeze</p><h3>Decision checklist</h3></div><ShieldCheck /></div>
                  <div className="checklist">
                    {[
                      ["Fixture identity", true, "Canonical teams, competition and kickoff"],
                      ["Model inputs frozen", activeRun?.research_status === "completed", activeRun?.model_version || "Awaiting completed run"],
                      ["Attributable sources", liveSources.length > 0, `${liveSources.length} source${liveSources.length === 1 ? "" : "s"} saved`],
                      ["Official XI", false, "Required at T−75"],
                      ["Final quote freshness", false, "Required at T−10"],
                    ].map(([title, done, note]) => (
                      <div key={String(title)}><span className={done ? "done" : "pending"}>{done ? <Check /> : <Clock3 />}</span><div><strong>{title}</strong><p>{note}</p></div></div>
                    ))}
                  </div>
                </section>
                <section className="panel-card ledger-card">
                  <div className="panel-header"><div><p className="panel-kicker">Persisted history</p><h3>Run ledger</h3></div><span className="ledger-id">{activeRun ? activeRun.id.slice(0, 12) : "NO-RUN"}</span></div>
                  <div className="ledger-line"><span>Created</span><i /><p>{activeRun ? new Date(activeRun.created_at).toLocaleString() : "No research run has been created."}</p></div>
                  <div className="ledger-line"><span>Started</span><i /><p>{activeRun?.started_at ? new Date(activeRun.started_at).toLocaleString() : "Worker has not started."}</p></div>
                  <div className="ledger-line"><span>Output</span><i /><p>{activeRun?.completed_at ? `${new Date(activeRun.completed_at).toLocaleString()} · ${liveSources.length} sources · ${livePredictions.length} predictions` : "Waiting for a terminal result."}</p></div>
                  <div className="ledger-line muted"><span>Status</span><i /><p>{activeRun?.research_status || "Not queued"}{activeRun?.error_message ? ` · ${activeRun.error_message}` : ""}</p></div>
                </section>
              </div>
            </TabsContent>
          </Tabs>

          </> : <ActivityWorkspace view={workspaceView} fixtureId={activeFixtureId} fixtureName={activeFixture} researchRunId={activeRun?.id || null} predictions={livePredictions} />}

          <footer className="site-footer"><p><ShieldCheck /> No guaranteed hit rate. Singles by default. Never stake money you cannot afford to lose.</p><span>For adults 21+ · Botswana · personal research workspace</span></footer>
        </section>
      </main>
    </div>
  );
}
