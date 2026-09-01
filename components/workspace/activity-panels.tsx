"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Archive,
  BarChart3,
  CheckCircle2,
  CircleDollarSign,
  RefreshCw,
  ShieldCheck,
  WalletCards,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

export type WorkspaceView =
  | "research"
  | "value"
  | "bets"
  | "performance"
  | "audit";

export type PredictionLite = {
  id: string;
  market: string;
  selection: string;
  probability: number;
  fair_odds: number;
};

type ActivityProps = {
  view: Exclude<WorkspaceView, "research">;
  fixtureId: string | null;
  fixtureName: string;
  researchRunId: string | null;
  predictions: PredictionLite[];
};

type Quote = {
  id: string;
  bookmaker: string;
  jurisdiction: string | null;
  market: string;
  selection: string;
  odds: number;
  is_verified: boolean;
  recorded_at: string;
};

type ValueResult = {
  id: string;
  market: string;
  selection: string;
  probability: number;
  fair_odds: number | null;
  bookmaker_odds: number;
  expected_value: number;
  created_at: string;
};

type Bet = {
  id: string;
  fixture_id: string | null;
  market: string;
  selection: string;
  odds: number;
  stake: number;
  result: string | null;
  profit: number | null;
  placed_at: string;
  final_score: string | null;
  audit_notes: string | null;
  error_classification: string | null;
  settled_at: string | null;
};

async function fetchOdds(fixtureId: string) {
  const response = await fetch(`/api/odds?fixture_id=${encodeURIComponent(fixtureId)}`, { cache: "no-store" });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Prices could not be loaded.");
  return result as { quotes?: Quote[]; value_results?: ValueResult[] };
}

async function fetchBets(fixtureId: string | null) {
  const query = fixtureId ? `?fixture_id=${encodeURIComponent(fixtureId)}` : "";
  const response = await fetch(`/api/bets${query}`, { cache: "no-store" });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Bet records could not be loaded.");
  return (result.bets || []) as Bet[];
}

function ActivityIntro({
  icon: Icon,
  kicker,
  title,
  description,
  fixtureName,
}: {
  icon: typeof Activity;
  kicker: string;
  title: string;
  description: string;
  fixtureName?: string;
}) {
  return (
    <div className="activity-intro">
      <div className="activity-intro-icon"><Icon /></div>
      <div>
        <p className="section-kicker">{kicker}</p>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {fixtureName ? <Badge variant="outline" className="activity-fixture-badge">{fixtureName}</Badge> : null}
    </div>
  );
}

function EmptyState({ children }: { children: string }) {
  return <div className="activity-empty"><Activity /><p>{children}</p></div>;
}

function ValueScanner({
  fixtureId,
  fixtureName,
  researchRunId,
  predictions,
}: Omit<ActivityProps, "view">) {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [values, setValues] = useState<ValueResult[]>([]);
  const [predictionId, setPredictionId] = useState("");
  const [bookmaker, setBookmaker] = useState("Betway");
  const [odds, setOdds] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [verified, setVerified] = useState(false);
  const [saving, setSaving] = useState(false);
  const selected = predictions.find((item) => item.id === predictionId) || predictions[0];

  async function load() {
    if (!fixtureId) return;
    const result = await fetchOdds(fixtureId);
    setQuotes(result.quotes || []);
    setValues(result.value_results || []);
  }

  useEffect(() => {
    if (!fixtureId) return;
    let active = true;
    void fetchOdds(fixtureId)
      .then((result) => {
        if (!active) return;
        setQuotes(result.quotes || []);
        setValues(result.value_results || []);
      })
      .catch((error) => toast.error("Could not load saved prices", { description: error.message }));
    return () => { active = false; };
  }, [fixtureId]);

  async function saveQuote(event: FormEvent) {
    event.preventDefault();
    if (!fixtureId || !selected) return;
    setSaving(true);
    try {
      const response = await fetch("/api/odds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fixture_id: fixtureId,
          research_run_id: researchRunId,
          bookmaker,
          jurisdiction: "BW",
          market: selected.market,
          selection: selected.selection,
          line: null,
          odds: Number(odds),
          is_verified: verified,
          source_url: sourceUrl || null,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Price could not be saved.");
      setOdds("");
      await load();
      toast.success("Bookmaker price saved", {
        description: result.value_result
          ? "Point-estimate EV was calculated and persisted."
          : "The quote is saved; no matching model output exists yet.",
      });
    } catch (error) {
      toast.error("Could not save price", { description: error instanceof Error ? error.message : "Try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <ActivityIntro icon={CircleDollarSign} kicker="Persisted market comparison" title="Value scanner" description="Record a Botswana bookmaker price and compare it with the latest model point estimate. A positive point EV is research evidence—not automatic betting approval." fixtureName={fixtureId ? fixtureName : undefined} />
      <div className="activity-grid activity-grid-form">
        <form className="panel-card activity-card activity-form" onSubmit={saveQuote}>
          <div className="panel-header"><div><p className="panel-kicker">New quote</p><h3>Record bookmaker odds</h3></div><ShieldCheck /></div>
          {!fixtureId || !predictions.length ? <EmptyState>No completed prediction is available for the active fixture yet.</EmptyState> : <>
            <label><span>Model selection</span><Select value={selected?.id} onValueChange={setPredictionId}><SelectTrigger className="activity-select"><SelectValue /></SelectTrigger><SelectContent>{predictions.map((item) => <SelectItem key={item.id} value={item.id}>{item.market} · {item.selection}</SelectItem>)}</SelectContent></Select></label>
            <div className="activity-form-row"><label><span>Bookmaker</span><Input value={bookmaker} onChange={(event) => setBookmaker(event.target.value)} /></label><label><span>Decimal odds</span><Input required type="number" min="1.01" step="0.01" value={odds} onChange={(event) => setOdds(event.target.value)} placeholder="1.85" /></label></div>
            <label><span>Source URL <em>optional</em></span><Input type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://…" /></label>
            <label className="activity-checkbox"><Checkbox checked={verified} onCheckedChange={(value) => setVerified(value === true)} /><span>I personally verified this price and market line</span></label>
            <Button disabled={saving} type="submit" className="activity-primary">{saving ? <RefreshCw className="animate-spin" /> : <CircleDollarSign />}{saving ? "Saving…" : "Save and calculate"}</Button>
          </>}
        </form>
        <section className="panel-card activity-card">
          <div className="panel-header"><div><p className="panel-kicker">Latest outputs</p><h3>Value calculations</h3></div><Badge variant="outline">{values.length}</Badge></div>
          {!values.length ? <EmptyState>No saved model-to-price comparisons yet.</EmptyState> : <div className="activity-list">{values.slice(0, 12).map((value) => <article key={value.id}><div><strong>{value.selection}</strong><span>{value.market} · model {(Number(value.probability) * 100).toFixed(1)}% · @ {Number(value.bookmaker_odds).toFixed(2)}</span></div><Badge className={Number(value.expected_value) > 0 ? "activity-positive" : "activity-negative"}>{Number(value.expected_value) > 0 ? "+" : ""}{(Number(value.expected_value) * 100).toFixed(1)}% EV</Badge></article>)}</div>}
        </section>
      </div>
      <section className="panel-card activity-card activity-wide-card">
        <div className="panel-header"><div><p className="panel-kicker">Quote provenance</p><h3>Saved bookmaker prices</h3></div><Badge variant="outline">{quotes.length}</Badge></div>
        {!quotes.length ? <EmptyState>No prices recorded for this fixture.</EmptyState> : <div className="activity-table-wrap"><Table className="activity-table"><TableHeader><TableRow><TableHead>Recorded</TableHead><TableHead>Bookmaker</TableHead><TableHead>Selection</TableHead><TableHead>Odds</TableHead><TableHead>Verification</TableHead></TableRow></TableHeader><TableBody>{quotes.map((quote) => <TableRow key={quote.id}><TableCell>{new Date(quote.recorded_at).toLocaleString()}</TableCell><TableCell>{quote.bookmaker} {quote.jurisdiction ? `(${quote.jurisdiction})` : ""}</TableCell><TableCell>{quote.market} · {quote.selection}</TableCell><TableCell>{Number(quote.odds).toFixed(2)}</TableCell><TableCell><Badge variant="outline">{quote.is_verified ? "User verified" : "Unverified"}</Badge></TableCell></TableRow>)}</TableBody></Table></div>}
      </section>
    </>
  );
}

function BetTracker({ fixtureId, fixtureName, predictions }: Omit<ActivityProps, "view" | "researchRunId">) {
  const [bets, setBets] = useState<Bet[]>([]);
  const [predictionId, setPredictionId] = useState("");
  const [market, setMarket] = useState("");
  const [selection, setSelection] = useState("");
  const [odds, setOdds] = useState("");
  const [stake, setStake] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setBets(await fetchBets(fixtureId));
  }

  useEffect(() => {
    let active = true;
    void fetchBets(fixtureId)
      .then((result) => { if (active) setBets(result); })
      .catch((error) => toast.error("Could not load bet tracker", { description: error.message }));
    return () => { active = false; };
  }, [fixtureId]);

  async function logBet(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/bets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fixture_id: fixtureId, market, selection, odds: Number(odds), stake: Number(stake) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Bet could not be logged.");
      setStake("");
      await load();
      toast.success("Bet added to the ledger", { description: "This records your decision; it does not place a wager with a bookmaker." });
    } catch (error) {
      toast.error("Could not log bet", { description: error instanceof Error ? error.message : "Try again." });
    } finally {
      setSaving(false);
    }
  }

  return <>
    <ActivityIntro icon={WalletCards} kicker="Personal decision ledger" title="Bet tracker" description="Log singles you placed yourself. The Site never sends wagers to a bookmaker." fixtureName={fixtureId ? fixtureName : undefined} />
    <div className="activity-grid activity-grid-form">
      <form className="panel-card activity-card activity-form" onSubmit={logBet}>
        <div className="panel-header"><div><p className="panel-kicker">Manual ledger entry</p><h3>Log a bet</h3></div><WalletCards /></div>
        {predictions.length ? <label><span>Use model output <em>optional</em></span><Select value={predictionId || "manual"} onValueChange={(nextId) => { setPredictionId(nextId === "manual" ? "" : nextId); const next = predictions.find((item) => item.id === nextId); if (next) { setMarket(next.market); setSelection(next.selection); setOdds(next.fair_odds.toFixed(2)); } }}><SelectTrigger className="activity-select"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="manual">Enter manually</SelectItem>{predictions.map((item) => <SelectItem key={item.id} value={item.id}>{item.market} · {item.selection}</SelectItem>)}</SelectContent></Select></label> : null}
        <div className="activity-form-row"><label><span>Market</span><Input required value={market} onChange={(event) => setMarket(event.target.value)} placeholder="Total goals" /></label><label><span>Selection</span><Input required value={selection} onChange={(event) => setSelection(event.target.value)} placeholder="Over 1.5" /></label></div>
        <div className="activity-form-row"><label><span>Decimal odds</span><Input required type="number" min="1.01" step="0.01" value={odds} onChange={(event) => setOdds(event.target.value)} /></label><label><span>Stake (P)</span><Input required type="number" min="0.01" step="0.01" value={stake} onChange={(event) => setStake(event.target.value)} /></label></div>
        <Button disabled={saving} type="submit" className="activity-primary">{saving ? <RefreshCw className="animate-spin" /> : <WalletCards />}{saving ? "Saving…" : "Log bet"}</Button>
      </form>
      <section className="panel-card activity-card"><div className="panel-header"><div><p className="panel-kicker">Fixture ledger</p><h3>Recorded singles</h3></div><Badge variant="outline">{bets.length}</Badge></div>{!bets.length ? <EmptyState>No bets logged for this fixture.</EmptyState> : <div className="activity-list">{bets.map((bet) => <article key={bet.id}><div><strong>{bet.selection}</strong><span>{bet.market} · P{Number(bet.stake).toFixed(2)} @ {Number(bet.odds).toFixed(2)} · {new Date(bet.placed_at).toLocaleString()}</span></div><Badge variant="outline">{bet.result || "pending"}</Badge></article>)}</div>}</section>
    </div>
  </>;
}

type PerformanceResult = {
  summary: { total_bets: number; pending_bets: number; settled_bets: number; wins: number; losses: number; total_stake: number; profit: number; roi: number; win_rate: number };
  by_market: Array<{ market: string; bets: number; stake: number; profit: number; roi: number }>;
};

function Performance() {
  const [data, setData] = useState<PerformanceResult | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { void fetch("/api/performance", { cache: "no-store" }).then(async (response) => { const result = await response.json(); if (!response.ok) throw new Error(result.error); setData(result); }).catch((cause) => setError(cause.message)); }, []);
  const cards = data ? [
    ["Settled bets", data.summary.settled_bets.toString()],
    ["Win rate", `${(data.summary.win_rate * 100).toFixed(1)}%`],
    ["Net profit", `P${data.summary.profit.toFixed(2)}`],
    ["ROI", `${(data.summary.roi * 100).toFixed(1)}%`],
  ] : [];
  return <>
    <ActivityIntro icon={BarChart3} kicker="Settled-record analytics" title="Performance" description="Results are calculated only from persisted bet settlements—never from model confidence or demo data." />
    {error ? <section className="panel-card activity-card"><EmptyState>{error}</EmptyState></section> : !data ? <section className="panel-card activity-card"><EmptyState>Calculating the ledger…</EmptyState></section> : <>
      <div className="activity-metrics">{cards.map(([label, value]) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
      <section className="panel-card activity-card activity-wide-card"><div className="panel-header"><div><p className="panel-kicker">Market breakdown</p><h3>Recorded performance</h3></div><Badge variant="outline">{data.summary.pending_bets} pending</Badge></div>{!data.by_market.length ? <EmptyState>Settle a logged bet to create performance history.</EmptyState> : <div className="activity-table-wrap"><Table className="activity-table"><TableHeader><TableRow><TableHead>Market</TableHead><TableHead>Bets</TableHead><TableHead>Stake</TableHead><TableHead>Profit</TableHead><TableHead>ROI</TableHead></TableRow></TableHeader><TableBody>{data.by_market.map((row) => <TableRow key={row.market}><TableCell>{row.market}</TableCell><TableCell>{row.bets}</TableCell><TableCell>P{row.stake.toFixed(2)}</TableCell><TableCell className={row.profit >= 0 ? "ev-positive" : "ev-negative"}>P{row.profit.toFixed(2)}</TableCell><TableCell>{(row.roi * 100).toFixed(1)}%</TableCell></TableRow>)}</TableBody></Table></div>}</section>
    </>}
  </>;
}

function PostMatchAudit({ fixtureId, fixtureName }: Pick<ActivityProps, "fixtureId" | "fixtureName">) {
  const [bets, setBets] = useState<Bet[]>([]);
  const [betId, setBetId] = useState("");
  const [result, setResult] = useState("win");
  const [score, setScore] = useState("");
  const [classification, setClassification] = useState("variance");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const pending = useMemo(() => bets.filter((bet) => !bet.result || bet.result === "pending"), [bets]);
  const selectedBetId = betId || pending[0]?.id || "";

  async function load() {
    setBets(await fetchBets(fixtureId));
  }
  useEffect(() => {
    let active = true;
    void fetchBets(fixtureId)
      .then((result) => { if (active) setBets(result); })
      .catch((error) => toast.error("Could not load audit ledger", { description: error.message }));
    return () => { active = false; };
  }, [fixtureId]);

  async function settle(event: FormEvent) {
    event.preventDefault();
    if (!selectedBetId) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/bets/${selectedBetId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ result, final_score: score || null, error_classification: classification || null, audit_notes: notes || null }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Audit could not be saved.");
      setBetId(""); setScore(""); setNotes("");
      await load();
      toast.success("Post-match audit saved");
    } catch (error) {
      toast.error("Could not save audit", { description: error instanceof Error ? error.message : "Try again." });
    } finally { setSaving(false); }
  }

  return <>
    <ActivityIntro icon={Archive} kicker="Settlement and learning loop" title="Post-match audit" description="Settle logged bets and classify the main source of error without rewriting the original pre-match record." fixtureName={fixtureId ? fixtureName : undefined} />
    <div className="activity-grid activity-grid-form">
      <form className="panel-card activity-card activity-form" onSubmit={settle}><div className="panel-header"><div><p className="panel-kicker">Immutable decision follow-up</p><h3>Settle a bet</h3></div><Archive /></div>{!pending.length ? <EmptyState>No pending bets are available for this fixture.</EmptyState> : <>
        <label><span>Pending bet</span><Select value={selectedBetId} onValueChange={setBetId}><SelectTrigger className="activity-select"><SelectValue /></SelectTrigger><SelectContent>{pending.map((bet) => <SelectItem key={bet.id} value={bet.id}>{bet.market} · {bet.selection} · P{Number(bet.stake).toFixed(2)}</SelectItem>)}</SelectContent></Select></label>
        <div className="activity-form-row"><label><span>Result</span><Select value={result} onValueChange={setResult}><SelectTrigger className="activity-select"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="win">Win</SelectItem><SelectItem value="loss">Loss</SelectItem><SelectItem value="push">Push</SelectItem><SelectItem value="void">Void</SelectItem></SelectContent></Select></label><label><span>Final score</span><Input value={score} onChange={(event) => setScore(event.target.value)} placeholder="2–1" /></label></div>
        <label><span>Primary classification</span><Select value={classification} onValueChange={setClassification}><SelectTrigger className="activity-select"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="variance">Normal variance</SelectItem><SelectItem value="data">Data</SelectItem><SelectItem value="team_news">Team news</SelectItem><SelectItem value="model">Model</SelectItem><SelectItem value="tactics">Tactics</SelectItem><SelectItem value="execution">Execution</SelectItem><SelectItem value="correlation">Correlation</SelectItem></SelectContent></Select></label>
        <label><span>Audit notes</span><Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="What happened, and what should change next time?" /></label>
        <Button disabled={saving} type="submit" className="activity-primary">{saving ? <RefreshCw className="animate-spin" /> : <CheckCircle2 />}{saving ? "Saving…" : "Save settlement"}</Button>
      </>}</form>
      <section className="panel-card activity-card"><div className="panel-header"><div><p className="panel-kicker">Audit history</p><h3>Settled records</h3></div><Badge variant="outline">{bets.length - pending.length}</Badge></div>{bets.length === pending.length ? <EmptyState>No settled records for this fixture.</EmptyState> : <div className="activity-list">{bets.filter((bet) => bet.result && bet.result !== "pending").map((bet) => <article key={bet.id}><div><strong>{bet.selection}</strong><span>{bet.final_score || "No score"} · {bet.error_classification || "unclassified"} · {bet.audit_notes || "No notes"}</span></div><Badge className={bet.result === "win" ? "activity-positive" : bet.result === "loss" ? "activity-negative" : ""}>{bet.result}</Badge></article>)}</div>}</section>
    </div>
  </>;
}

export function ActivityWorkspace(props: ActivityProps) {
  if (props.view === "value") return <ValueScanner {...props} />;
  if (props.view === "bets") return <BetTracker fixtureId={props.fixtureId} fixtureName={props.fixtureName} predictions={props.predictions} />;
  if (props.view === "performance") return <Performance />;
  return <PostMatchAudit fixtureId={props.fixtureId} fixtureName={props.fixtureName} />;
}
