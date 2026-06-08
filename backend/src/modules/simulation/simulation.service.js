const AppError = require('../../shared/errors/AppError');
const repo     = require('./simulation.repository');

// ─── Erlang-C Formula ─────────────────────────────────────────────────────────
// Returns P(wait > 0) — probability that an arriving call must wait
// N: number of agents, A: traffic intensity in Erlangs (= lambda / mu)
function erlangC(N, A) {
  if (A <= 0 || N <= 0) return 0;
  if (N <= A)           return 1;  // overloaded — every call waits

  // Iterative computation for numerical stability (avoids factorial overflow)
  let term    = 1;   // A^0 / 0!
  let sumPrev = 1;   // Σ A^k/k! for k=0..N-1
  for (let k = 1; k <= N - 1; k++) {
    term    = term * A / k;
    sumPrev += term;
  }
  const aN_Nfact = term * A / N;          // A^N / N!
  const numer    = aN_Nfact * N / (N - A); // A^N/N! * N/(N-A)
  return numer / (sumPrev + numer);
}

// ─── Round helper ─────────────────────────────────────────────────────────────
const r = (v, dec = 1) => Number(v.toFixed(dec));

// ─── Core simulation engine ───────────────────────────────────────────────────
function compute({ agentsAvailable, volumePerHour, ahtSeconds, slaThresholdSeconds, slaTargetPercent }) {
  const N      = agentsAvailable;
  const lambda = volumePerHour / 3600;   // calls/sec
  const mu     = 1 / ahtSeconds;         // service rate per agent per sec
  const A      = lambda / mu;            // traffic intensity (Erlangs) = volumePerHour * ahtSeconds / 3600

  const minStable = Math.ceil(A) + 1;

  if (N <= A) {
    return {
      isStable: false,
      trafficIntensityErlangs: r(A, 2),
      utilizationPct: null,
      minStableAgents: minStable,
      message: `Sistema inestable: con ${r(A, 1)} Erlangs se necesitan al menos ${minStable} agentes para estabilizar la cola.`,
    };
  }

  const mu_net = N * mu - lambda;                                           // net drain rate (1/s)
  const C      = erlangC(N, A);
  const pWait  = r(C * 100, 2);                                             // P(wait) %
  const avgWaitGiven = C > 0 ? C / mu_net : 0;                             // E[W|wait] sec
  const avgWaitAll   = C / mu_net;                                          // E[W] sec (all callers)
  const slaRaw       = (1 - C * Math.exp(-mu_net * slaThresholdSeconds)) * 100;
  const slaAchieved  = r(Math.min(100, Math.max(0, slaRaw)), 1);

  const slaStatus = slaAchieved >= slaTargetPercent       ? 'OK'
    : slaAchieved >= slaTargetPercent * 0.9               ? 'WARNING'
    : 'CRITICAL';

  // Minimum agents to reach target SLA
  let requiredAgents = minStable;
  for (let n = minStable; n <= minStable + 200; n++) {
    const mu_t   = n * mu - lambda;
    const sla_t  = (1 - erlangC(n, A) * Math.exp(-mu_t * slaThresholdSeconds)) * 100;
    if (sla_t >= slaTargetPercent) { requiredAgents = n; break; }
    requiredAgents = n;
  }

  // Sensitivity table: from max(minStable, N-4) to N+6
  const sensitivityTable = [];
  const rangeStart = Math.max(minStable, N - 4);
  const rangeEnd   = N + 6;
  for (let n = rangeStart; n <= rangeEnd; n++) {
    const cN    = erlangC(n, A);
    const mu_n  = n * mu - lambda;
    const sla_n = r(Math.min(100, Math.max(0, (1 - cN * Math.exp(-mu_n * slaThresholdSeconds)) * 100)), 1);
    const wait_n = r(cN / mu_n, 1);
    sensitivityTable.push({
      agents:       n,
      utilization:  r(A / n * 100, 1),
      pWait:        r(cN * 100, 2),
      avgWait:      wait_n,
      sla:          sla_n,
      meetsTarget:  sla_n >= slaTargetPercent,
      isCurrent:    n === N,
    });
  }

  return {
    isStable:               true,
    trafficIntensityErlangs: r(A, 2),
    utilizationPct:         r(A / N * 100, 1),
    minStableAgents:        minStable,
    erlangCValue:           pWait,
    avgWaitGivenWaitSeconds: r(avgWaitGiven, 1),
    avgWaitAllSeconds:      r(avgWaitAll, 1),
    slaAchievedPct:         slaAchieved,
    slaTargetPct:           slaTargetPercent,
    slaStatus,
    requiredAgents,
    agentSurplus:           N - requiredAgents,
    sensitivityTable,
  };
}

// ─── Service methods ──────────────────────────────────────────────────────────
const getScenarios = async () => repo.findAllScenarios();

const getScenarioById = async (id) => {
  const s = await repo.findScenarioById(id);
  if (!s) throw new AppError('Scenario not found', 404, 'NOT_FOUND');
  return s;
};

const updateStatus = async (id, status) => {
  const s = await repo.updateScenarioStatus(id, status);
  if (!s) throw new AppError('Scenario not found', 404, 'NOT_FOUND');
  return s;
};

const runSimulation = async (params) => {
  const result = compute(params);
  return { input: params, result };
};

module.exports = { getScenarios, getScenarioById, updateStatus, runSimulation };
